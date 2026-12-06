"""Regression using a temporary auth-session account with seeded test records.

Run phases unassigned, student, revoked, teacher after preparing the account's
approval, class and role through privileged test-fixture setup. Never use a real
student account. No credentials are printed or saved in this test.
"""
import argparse
import asyncio
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

TABLES = ['procent_attempts', 'student_visits', 'algebra_attempts',
          'geometrigymmet_progress', 'brak_attempts', 'survey_responses', 'sannolikhet_progress']


async def main(phase):
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        config = {}

        def capture(request):
            if '/rest/v1/' in request.url:
                parsed = urlsplit(request.url)
                config.update(origin=f'{parsed.scheme}://{parsed.netloc}', headers={k: v for k, v in request.headers.items() if k in ('apikey', 'authorization')})

        page.on('request', capture)
        async with page.expect_request('**/rest/v1/**'):
            await page.goto('http://localhost:8080/ak7')
        assert 'authorization' in config['headers'], 'Requires a signed-in test account'
        base = config['origin'] + '/rest/v1/'

        async def read(path):
            response = await context.request.get(base + path, headers=config['headers'])
            assert response.ok, (path, response.status)
            return await response.json()

        profile = await read('profiles?select=id,class_grade&full_name=eq.Test%20S%C3%A4kerhet')
        assert len(profile) == 1, 'Only a seeded temporary test account may run this test'
        user_id = profile[0]['id']
        if phase in ('unassigned', 'teacher'):
            assert profile[0]['class_grade'] is None, 'Approval must not infer class from activity'
        for table in TABLES:
            rows = await read(table + '?select=user_id&user_id=eq.' + user_id)
            if phase == 'revoked':
                assert rows == [], table + ' must deny withdrawn users'
            else:
                assert rows and all(row['user_id'] == user_id for row in rows), table + ' must remain readable by approved owner or teacher'
        print('PASS:', phase, 'all seven selected tables')

        # No anonymous role probing; signed-in non-admins cannot probe others.
        response = await context.request.post(base + 'rpc/has_role',
            headers={'apikey': config['headers']['apikey']}, data={'_user_id': user_id, '_role': 'admin'})
        assert response.status in (401, 403), 'Anonymous role lookup must be denied'
        response = await context.request.post(base + 'rpc/has_role', headers=config['headers'],
            data={'_user_id': '00000000-0000-0000-0000-000000000000', '_role': 'admin'})
        assert response.ok and await response.json() is False
        print('PASS: anonymous and cross-account role probing denied')

        if phase == 'teacher':
            response = await context.request.post(base + 'rpc/fill_missing_classes', headers=config['headers'], data={})
            assert response.ok and await response.json() == 0
            assert (await read('profiles?select=class_grade&id=eq.' + user_id))[0]['class_grade'] is None
            await page.goto('http://localhost:8080/admin')
            await page.get_by_text('Elever och klasser', exact=True).click()
            await expect(page.get_by_role('textbox', name='Sök elev i klasslistan')).to_be_visible()
            print('PASS: legacy fill cannot assign student-controlled classes; teacher page opens')

        if phase in ('student', 'revoked', 'teacher'):
            for game in ['kistan', 'geometrigymmet', 'sannolikhet']:
                payload = {'game': game, 'action': 'issue', 'sessionId': '3355bf64-6d62-4a29-a3fd-5e14e8c8b6d2', 'levelId': '1-1'}
                if game == 'kistan':
                    payload = {'game': game, 'action': 'solve', 'levelId': '1-1', 'moves': []}
                response = await context.request.post(config['origin'] + '/functions/v1/exercise-task', headers=config['headers'], data=payload)
                body = await response.json()
                if phase == 'revoked':
                    assert response.status == 403 and body.get('error') == 'Access not approved', game
                elif phase == 'student' and game == 'sannolikhet':
                    # Current teacher matrix disables every Åk 7 probability chapter.
                    assert response.status == 403 and body.get('error') == 'Game not available for your class'
                    await page.goto('http://localhost:8080/sannolikhet')
                    await expect(page.get_by_role('heading', name='Sannolikhetslabbet är inte öppet för din klass just nu')).to_be_visible()
                elif game != 'kistan':
                    assert response.status == 200 and body.get('id'), (game, response.status)
                else:
                    assert body.get('error') != 'Game not available for your class'
            print('PASS:', phase, 'live exercise endpoint access')
        shots = Path('/tmp/browser/selected-security')
        shots.mkdir(parents=True, exist_ok=True)
        await page.screenshot(path=str(shots / (phase + '.png')))
        await browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('phase', choices=['unassigned', 'student', 'revoked', 'teacher'])
    asyncio.run(main(parser.parse_args().phase))