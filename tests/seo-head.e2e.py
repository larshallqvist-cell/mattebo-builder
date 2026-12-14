import asyncio
from playwright.async_api import async_playwright, expect
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=True)
        page = await b.new_page(viewport={"width": 1280, "height": 1800})
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        try:
            await page.goto("http://localhost:8080/", wait_until="domcontentloaded")
            await expect(page).to_have_title("Mattebo – Leteboskolans mattesida för årskurs 6–9")
            await expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://mattebo.com/")
            await expect(page.locator('link[rel="canonical"]')).to_have_count(1)
            await expect(page.locator('meta[name="description"]')).to_have_count(1)
            await expect(page.get_by_role("link", name="Årskurs 6", exact=True)).to_be_visible()
            await expect(page.get_by_role("heading", name="Leteboskolans mattesida – matematik för årskurs 6–9")).to_be_visible()
            await page.get_by_role("link", name="Om sidan", exact=True).click()
            await expect(page.locator("#about")).to_be_in_viewport()
            await expect(page.get_by_role("link", name="Kontakta oss")).to_have_count(0)
            await page.locator("main").screenshot(path="/tmp/browser/seo/home.png")
            await page.goto("http://localhost:8080/ak7", wait_until="domcontentloaded")
            await expect(page).to_have_title("Årskurs 7 – Mattebo")
            await expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://mattebo.com/ak7")
            await expect(page.locator('meta[property="og:title"]')).to_have_attribute("content", "Årskurs 7 – Mattebo")
            await expect(page.locator('meta[property="og:title"]')).to_have_count(1)
            r = await page.request.get("http://localhost:8080/sitemap.xml"); assert r.ok and "https://mattebo.com/" in await r.text()
            r = await page.request.get("http://localhost:8080/og-image.png"); assert r.ok
            print("ok", errs)
        except Exception:
            print(page.url); print((await page.locator("body").aria_snapshot())[:2000]); raise
        await b.close()
asyncio.run(main())
