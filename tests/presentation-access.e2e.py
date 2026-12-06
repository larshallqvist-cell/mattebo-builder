"""Real RLS and UI regression for individual read-only presentation access.

Prepare two temporary accounts: one approved teacher and one approved Åk 6
student named Test Genomgångar. Save the teacher's browser storage state to
TEACHER_STATE, then mint the student's auth-session. Run with Python 3.
The test grants and revokes permission only for the temporary student.
"""
import asyncio
import os
from pathlib import Path
from urllib.parse import quote, urlsplit

from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

SHOTS = Path('/tmp/browser/presentation-access')
SHOTS.mkdir(parents=True, exist_ok=True)


def capture_api(page):
    config = {}

    def capture(request):
        if '/rest/v1/' in request.url:
            parsed = urlsplit(request.url)
            config.update(origin=f'{parsed.scheme}://{parsed.netloc}', headers={
                key: value for key, value in request.headers.items()
                if key in ('apikey', 'authorization')
            })
    page.on('request', capture)
    return config


async def get_json(context, api, path):
    response = await context.request.get(api['origin'] + '/rest/v1/' + path, headers=api['headers'])
    assert response.ok, f'Read failed with status {response.status}'
    return await response.json()


async def permission(context, api, grade):
    response = await context.request.post(api['origin'] + '/rest/v1/rpc/can_read_presentations',
        headers=api['headers'], data={'p_grade': grade})
    assert response.ok
    return await response.json()


async def file_response(context, api, path):
    return await context.request.get(api['origin'] + '/storage/v1/object/authenticated/class-presentations/' + quote(path, safe='/'), headers=api['headers'])


async def select_student(page):
    await page.goto('http://localhost:8080/admin')
    await page.get_by_text('Elevkort', exact=True).click()
    await page.get_by_role('combobox', name='Välj elev').click()
    await page.get_by_role('option', name='Test Genomgångar', exact=True).click()
    toggle = page.get_by_role('switch', name='Tillgång till genomgångar')
    await expect(toggle).to_be_enabled()
    return toggle


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        teacher = await browser.new_context(storage_state=os.environ['TEACHER_STATE'])
        teacher_page = await teacher.new_page()
        teacher_api = capture_api(teacher_page)
        toggle = await select_student(teacher_page)
        await expect(toggle).not_to_be_checked()
        own_files = await get_json(teacher, teacher_api, 'section_presentations?select=chapter,section,file_path,file_name&grade=eq.6&order=chapter,section')
        other_files = await get_json(teacher, teacher_api, 'section_presentations?select=file_path&grade=eq.7&limit=1')
        assert own_files and other_files, 'Test needs uploaded Åk 6 and Åk 7 slides'
        own_path = own_files[0]['file_path']

        student = await signed_in_context(browser)
        student_page = await student.new_page()
        student_api = capture_api(student_page)
        async with student_page.expect_request('**/rest/v1/**'):
            await student_page.goto('http://localhost:8080/ak6')
        await expect(student_page.get_by_role('button', name='Genomgångar', exact=True)).to_have_count(0)

        # Permission is off by default, including direct metadata and file reads.
        assert await permission(student, student_api, 6) is False
        assert await get_json(student, student_api, 'section_presentations?select=section&grade=eq.6') == []
        assert not (await file_response(student, student_api, own_path)).ok
        print('PASS: default-off denies metadata and private files')

        # The teacher's switch persists and grants every chapter in the assigned grade.
        await toggle.click()
        await expect(toggle).to_be_checked()
        toggle = await select_student(teacher_page)
        await expect(toggle).to_be_checked()
        await toggle.screenshot(path=str(SHOTS / 'teacher-toggle.png'))
        await student_page.reload()
        button = student_page.get_by_role('button', name='Genomgångar', exact=True)
        await expect(button).to_be_visible()
        assert await permission(student, student_api, 6) is True
        student_files = await get_json(student, student_api, 'section_presentations?select=chapter,section,file_path,file_name&grade=eq.6&order=chapter,section')
        assert student_files == own_files
        print('PASS: teacher grant persists and includes all Åk 6 chapters')

        # Permission never opens another school grade, even via a direct file URL.
        assert await permission(student, student_api, 7) is False
        assert await get_json(student, student_api, 'section_presentations?select=section&grade=eq.7') == []
        assert not (await file_response(student, student_api, other_files[0]['file_path'])).ok
        await student_page.goto('http://localhost:8080/ak7')
        await expect(student_page.get_by_role('button', name='Genomgångar', exact=True)).to_have_count(0)
        print('PASS: another grade is denied in UI, metadata and storage')

        # Student cannot change their own permission or presentation metadata.
        own_access = await get_json(student, student_api, 'presentation_access?select=user_id,enabled')
        assert len(own_access) == 1 and own_access[0]['enabled'] is True
        response = await student.request.patch(student_api['origin'] + '/rest/v1/presentation_access?user_id=eq.' + own_access[0]['user_id'],
            headers={**student_api['headers'], 'Prefer': 'return=representation'}, data={'enabled': False})
        assert not response.ok or await response.json() == []
        assert await permission(student, student_api, 6) is True
        response = await student.request.patch(student_api['origin'] + '/rest/v1/section_presentations?grade=eq.6&chapter=eq.' + str(own_files[0]['chapter']) + '&section=eq.' + str(own_files[0]['section']),
            headers={**student_api['headers'], 'Prefer': 'return=representation'}, data={'file_name': own_files[0]['file_name']})
        assert not response.ok or await response.json() == []
        upload_path = 'ak6/permission-test-' + own_access[0]['user_id'] + '.html'
        response = await student.request.post(student_api['origin'] + '/storage/v1/object/class-presentations/' + upload_path,
            headers={**student_api['headers'], 'Content-Type': 'text/html'}, data='<p>Permission test</p>')
        assert not response.ok
        print('PASS: student cannot alter access, edit metadata or upload files')

        # The real uploaded deck opens with student-only controls, on desktop and phone.
        await student_page.goto('http://localhost:8080/ak6')
        await student_page.get_by_role('button', name='Genomgångar', exact=True).click()
        dialog = student_page.get_by_role('dialog')
        await expect(dialog.get_by_text('Kapitel 3', exact=True)).to_be_visible()
        await dialog.screenshot(path=str(SHOTS / 'student-list.png'))
        async with student_page.expect_popup() as opened:
            await dialog.get_by_role('button').first.click()
        deck = await opened.value
        frame = deck.frame_locator('iframe')
        await expect(frame.locator('body')).not_to_be_empty()
        await expect(deck.locator('#mattebo-picker-host')).to_be_empty()
        await deck.screenshot(path=str(SHOTS / 'student-deck.png'))
        await deck.close()
        await student_page.set_viewport_size({'width': 390, 'height': 844})
        await dialog.screenshot(path=str(SHOTS / 'student-list-mobile.png'))
        assert await dialog.evaluate('(el) => el.scrollWidth <= el.clientWidth')
        print('PASS: real deck opens without teacher tools; phone list fits')

        # Revocation denies even cached/direct paths on the next request.
        await toggle.click()
        await expect(toggle).not_to_be_checked()
        assert await permission(student, student_api, 6) is False
        assert await get_json(student, student_api, 'section_presentations?select=section&grade=eq.6') == []
        assert not (await file_response(student, student_api, own_path)).ok
        await student_page.reload()
        await expect(student_page.get_by_role('button', name='Genomgångar', exact=True)).to_have_count(0)
        print('PASS: teacher revocation removes UI and denies subsequent reads')
        await browser.close()


asyncio.run(main())