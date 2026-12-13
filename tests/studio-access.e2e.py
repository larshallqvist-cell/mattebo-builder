"""Mattebo Studio access rules for a non-teacher session. Run with stage "pending" or "approved"; writes nothing that succeeds."""
import asyncio, sys
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15_000)
B = "http://localhost:8080"; STAGE = sys.argv[1]
ROW = {"grade": 9, "chapter": 5, "section": 12, "lesson_number": 3, "title": "RLS-test", "deck_data": {"version": 1, "slides": []}}

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width": 1280, "height": 1800})
        page = await ctx.new_page()
        api = {}
        def cap(r):
            if "/rest/v1/" in r.url and "authorization" in r.headers:
                s = urlsplit(r.url); api.update(origin=f"{s.scheme}://{s.netloc}", headers={k: v for k, v in r.headers.items() if k in ("apikey", "authorization")})
        page.on("request", cap)
        try:
            await page.goto(B + "/studio?grade=6&chapter=2&section=2&lesson=1", wait_until="domcontentloaded")
            if STAGE == "pending":
                await expect(page.get_by_test_id("studio-viewer")).to_have_count(0)
                await expect(page.get_by_text("godkän", exact=False).first).to_be_visible()
            else:
                await page.wait_for_url(B + "/")
                await page.goto(B + "/ak6", wait_until="domcontentloaded")
                await expect(page.get_by_text("Åk", exact=False).first).to_be_visible()
                await expect(page.get_by_role("button", name="Mattebo Studio för Åk 6")).to_have_count(0)
            print(STAGE, "UI ok: Studio is not shown")
            u = api["origin"] + "/rest/v1/"; h = api["headers"]; rep = {**h, "Prefer": "return=representation"}
            r = await ctx.request.get(u + "studio_presentations?select=id", headers=h); assert r.ok and await r.json() == [], await r.text()
            r = await ctx.request.post(u + "studio_presentations", headers=rep, data=ROW); assert r.status in (401, 403), r.status
            r = await ctx.request.patch(u + "studio_presentations?grade=eq.6", headers=rep, data={"title": "hackad"}); assert not r.ok or await r.json() == [], await r.text()
            r = await ctx.request.delete(u + "studio_presentations?grade=eq.6", headers=rep); assert not r.ok or await r.json() == [], await r.text()
            r = await ctx.request.post(u + "rpc/is_approved_teacher", headers=h, data={}); assert r.ok and await r.json() is False
            print(STAGE, "API ok: read empty, insert/update/delete refused, is_approved_teacher=false")
        except Exception:
            print("FAILED at", page.url); print(await page.locator("body").aria_snapshot()); raise
        await browser.close()
asyncio.run(main())
