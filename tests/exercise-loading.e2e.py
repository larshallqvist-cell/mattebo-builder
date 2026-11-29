"""Signed-in regression: server-issued Algebra/Bråkträning tasks stay blocked until ready.

Run after lovable auth-session: python3 tests/exercise-loading.e2e.py
Uses real exercises and records one correct answer per game for the signed-in account.
"""
import asyncio
import json
from pathlib import Path

from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context


async def main():
    screenshots = Path('/tmp/browser/monitoring')
    screenshots.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        issued = asyncio.Queue()
        answered = asyncio.Queue()

        async def intercept(route):
            body = route.request.post_data_json
            response = await route.fetch()
            data = await response.json()
            assert response.ok, (body['game'], body['action'], response.status)
            if body['action'] == 'issue':
                release = asyncio.Event()
                await issued.put((body, data, release))
                await release.wait()
            elif body['action'] == 'answer':
                await answered.put(data)
            await route.fulfill(response=response)

        await page.route('**/functions/v1/exercise-task', intercept)
        await page.goto('http://localhost:8080/algebra')
        field = page.get_by_label('Förenklat uttryck', exact=True)
        await field.wait_for()
        request, data, release = await asyncio.wait_for(issued.get(), 30)
        await expect(field).to_be_disabled()
        await expect(page.get_by_role('button', name='Kontrollera svar')).to_be_disabled()
        await page.screenshot(path=str(screenshots / 'algebra-loading.png'))
        release.set()
        await expect(field).to_be_enabled()
        ex = data['task']
        await expect(page.get_by_text(ex['expr'], exact=True)).to_be_visible()
        coefficient = ex['simplified']['v']['x']
        assert coefficient['d'] == 1
        await field.fill(f"{coefficient['n']}x")
        await page.wait_for_timeout(400)
        await expect(field).to_have_value(f"{coefficient['n']}x")
        await expect(page.get_by_text(ex['expr'], exact=True)).to_be_visible()
        await page.get_by_role('button', name='Kontrollera svar').click()
        assert (await asyncio.wait_for(answered.get(), 30))['correct'] is True
        await expect(page.get_by_role('button', name='Nästa uppgift')).to_be_visible()
        await page.screenshot(path=str(screenshots / 'algebra-correct.png'))
        await page.get_by_role('button', name='Nästa uppgift').click()
        _, _, release = await asyncio.wait_for(issued.get(), 30)
        await expect(field).to_be_disabled()
        await expect(field).to_have_value('')
        release.set()
        await expect(field).to_be_enabled()
        await expect(field).to_have_value('')
        await verify_saved(page, 'algebra_attempts', request['sessionId'])

        await page.evaluate("sessionStorage.setItem('brak-focus', 'mgn')")
        await page.goto('http://localhost:8080/braklabbet')
        intro = page.get_by_role('button', name='Kör!', exact=True)
        if await intro.count():
            await intro.click()
        field = page.get_by_role('textbox', name='Svar', exact=True)
        await field.wait_for()
        request, data, release = await asyncio.wait_for(issued.get(), 30)
        await expect(field).to_be_disabled()
        await expect(page.get_by_role('button', name='Svara', exact=True)).to_be_disabled()
        await page.screenshot(path=str(screenshots / 'brak-loading.png'))
        release.set()
        await expect(field).to_be_enabled()
        answer = data['task']['answer']
        assert answer['d'] == 1
        await field.fill(str(answer['n']))
        await page.get_by_role('button', name='Svara', exact=True).click()
        assert (await asyncio.wait_for(answered.get(), 30))['correct'] is True
        await expect(page.get_by_text('RÄTT!', exact=True)).to_be_visible()
        await page.screenshot(path=str(screenshots / 'brak-correct.png'))
        _, _, release = await asyncio.wait_for(issued.get(), 30)
        await expect(field).to_be_disabled()
        await expect(field).to_have_value('')
        release.set()
        await expect(field).to_be_enabled()
        await verify_saved(page, 'brak_attempts', request['sessionId'])
        await browser.close()
        print('PASS: both games block pending tasks, clear answers, grade and save real answers.')


async def verify_saved(page, table, session_id):
    result = await page.evaluate('''async ({table, sessionId}) => {
        const {supabase} = await import('/src/integrations/supabase/client.ts');
        const {data, error} = await supabase.from(table).select('is_correct')
            .eq('session_id', sessionId);
        return {correct: data?.some(row => row.is_correct), error: error?.message};
    }''', {'table': table, 'sessionId': session_id})
    assert result['correct'] and not result.get('error'), json.dumps(result)


asyncio.run(main())