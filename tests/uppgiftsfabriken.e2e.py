"""Uppgiftsfabriken teacher flow: settings, real A4 page breaks, print/PDF output, facit and saved templates.
Needs a signed-in approved teacher session (lovable auth-session). Creates and deletes only its own template."""
import asyncio, io, re, time
from pathlib import Path
from playwright.async_api import async_playwright, expect
from pypdf import PdfReader
from lovable_playwright_defaults import signed_in_context

SHOTS = Path("/tmp/browser/uppgiftsfabriken/screenshots"); SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
B = "http://localhost:8080"
TEMPLATE = f"E2E-testmall {int(time.time())}"
OVERFLOW = """() => [...document.querySelectorAll('.uf-pages .uf-page')].flatMap((p, i) => {
  const body = p.querySelector('.uf-body').getBoundingClientRect();
  const bad = [...p.querySelectorAll('.uf-task, .uf-facit')].filter(t => { const r = t.getBoundingClientRect(); return r.bottom > body.bottom + 1 || r.right > body.right + 1; });
  return bad.length ? [`sida ${i + 1}: ${bad.length} block utanför`] : [];
})"""

async def pdf_pages(page):
    data = await page.pdf(prefer_css_page_size=True, print_background=True)
    return PdfReader(io.BytesIO(data))

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width": 1280, "height": 1800})
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.on("console", lambda m: m.type == "error" and print("CONSOLE ERROR:", m.text))
        try:
            await page.goto(B + "/uppgiftsfabriken", wait_until="domcontentloaded")
            await page.evaluate("localStorage.removeItem('mattebo_uppgiftsfabriken')")
            await page.reload(wait_until="domcontentloaded")
            await expect(page.get_by_role("heading", name="Uppgiftsfabriken", exact=True)).to_be_visible()
            pages = page.locator(".uf-pages"); tasks = pages.get_by_test_id("uf-task"); summary = page.get_by_test_id("uf-summary")
            await expect(tasks).to_have_count(20)
            await expect(summary).to_contain_text("20 uppgifter")
            await expect(page.get_by_test_id("uf-share-E")).to_have_text("50 % · 10 st")
            await expect(pages.locator(".uf-frac").first).to_be_visible()
            assert await page.evaluate(OVERFLOW) == [], await page.evaluate(OVERFLOW)
            await pages.get_by_test_id("uf-page").first.screenshot(path=str(SHOTS / "1_default.png"))
            print("1 ok: standardbladet har 20 uppgifter, bråkstreck och inget utanför sidan:", await summary.inner_text())

            first = await tasks.first.text_content()
            await page.get_by_role("button", name="Nya uppgifter").click()
            await expect(tasks.first).not_to_have_text(first)
            await page.get_by_label("Bladnummer").fill("123456")
            await expect(tasks.first).to_have_text(first)
            print("2 ok: nytt bladnummer ger nya uppgifter, samma nummer ger samma blad")

            for area in ["Bråk", "Procent", "Algebra och ekvationer", "Taluppfattning och aritmetik"]:
                box = page.get_by_role("checkbox", name=area, exact=True)
                if await box.get_attribute("aria-checked") != "true": await box.click()
                await expect(box).to_have_attribute("aria-checked", "true")
            await page.get_by_label("Antal uppgifter (1–200)").fill("200")
            await page.get_by_role("button", name="Fördjupning", exact=True).click()
            await expect(tasks).to_have_count(200)
            await expect(summary).to_contain_text("200 uppgifter")
            assert await page.evaluate(OVERFLOW) == [], await page.evaluate(OVERFLOW)
            n_tasks = await pages.get_by_test_id("uf-page").count(); n_facit = await pages.get_by_test_id("uf-page-facit").count()
            assert n_tasks >= 8 and n_facit >= 1, (n_tasks, n_facit)
            print(f"3 ok: 200 uppgifter i alla områden på {n_tasks} sidor + {n_facit} facitsidor, inget utanför sidan")

            await page.get_by_role("group", name="Spalter").get_by_role("button", name="3", exact=True).click()
            await page.get_by_role("button", name="Plats för uträkning", exact=True).click()
            await page.get_by_role("button", name="Stort", exact=True).click()
            await page.get_by_role("button", name="Med lösningsförslag", exact=True).click()
            await expect(pages.locator(".uf-step").first).to_be_visible()
            await expect(pages.locator(".uf-page[data-cols='3']").first).to_be_visible()
            assert await page.evaluate(OVERFLOW) == [], await page.evaluate(OVERFLOW)
            await page.get_by_role("group", name="Spalter").get_by_role("button", name="1", exact=True).click()
            await page.get_by_role("button", name="Slumpmässig", exact=True).click()
            await expect(pages.locator(".uf-page[data-cols='1']").first).to_be_visible()
            assert await page.evaluate(OVERFLOW) == [], await page.evaluate(OVERFLOW)
            await pages.get_by_test_id("uf-page-facit").first.screenshot(path=str(SHOTS / "2_facit_losningar.png"))
            print("4 ok: 3 spalter med stort räkneutrymme, 1 spalt och facit med lösningsförslag håller sig inom sidorna")

            await page.get_by_label("Antal uppgifter (1–200)").fill("24")
            await page.get_by_role("group", name="Spalter").get_by_role("button", name="2", exact=True).click()
            await page.get_by_role("button", name="Svarsruta", exact=True).click()
            await page.get_by_role("button", name="Bara svar", exact=True).click()
            await page.get_by_role("button", name="Stigande svårighet", exact=True).click()
            await expect(tasks).to_have_count(24)
            n_tasks = await pages.get_by_test_id("uf-page").count(); n_facit = await pages.get_by_test_id("uf-page-facit").count()
            await pages.get_by_test_id("uf-page").first.screenshot(path=str(SHOTS / "3_blandat.png"))
            await pages.get_by_test_id("uf-page").nth(n_tasks - 1).screenshot(path=str(SHOTS / "4_sista_sidan.png"))
            await page.evaluate("window.print = () => { window.__printed = document.querySelector('.uf-root').dataset.print }")
            for button, mode, want in [("Skriv ut allt", "all", n_tasks + n_facit), ("Skriv ut uppgifter", "tasks", n_tasks), ("Skriv ut facit", "facit", n_facit)]:
                await page.emulate_media(media="screen")
                await page.get_by_role("button", name=button, exact=True).click()
                assert await page.evaluate("window.__printed") == mode
                await page.emulate_media(media="print")
                pdf = await pdf_pages(page)
                assert len(pdf.pages) == want, f"{button}: {len(pdf.pages)} PDF-sidor, väntade {want}"
                box = pdf.pages[0].mediabox
                assert abs(float(box.width) - 595.3) < 2 and abs(float(box.height) - 841.9) < 2, (box.width, box.height)
                text = pdf.pages[0].extract_text()
                assert ("Facit" in text) == (mode == "facit"), text[:200]
                assert "Lärarpanelen" not in text and "Spara mall" not in text, "kontrollpanelen kom med i utskriften"
                if mode == "tasks":
                    assert "Namn" in text and "Sida 1 av" in text and "Mattebo" in text
                    (SHOTS / "utskrift.pdf").write_bytes(await page.pdf(prefer_css_page_size=True, print_background=True))
            await page.emulate_media(media="screen")
            print(f"5 ok: utskriften är A4 och matchar förhandsvisningen ({n_tasks} uppgiftssidor, {n_facit} facitsidor), var för sig och tillsammans")

            await page.get_by_label("Mallens namn").fill(TEMPLATE)
            await page.get_by_role("button", name="Spara mall").click()
            row = page.get_by_role("listitem").filter(has_text=TEMPLATE)
            await expect(row).to_be_visible()
            await page.get_by_label("Antal uppgifter (1–200)").fill("5")
            await expect(tasks).to_have_count(5)
            await page.reload(wait_until="domcontentloaded")
            await expect(tasks).to_have_count(5)
            await row.get_by_role("button", name="Använd").click()
            await expect(tasks).to_have_count(24)
            await page.get_by_role("button", name=f"Ta bort mallen {TEMPLATE}", exact=True).click()
            await expect(row).to_have_count(0)
            print("6 ok: mallen sparas, finns kvar efter omladdning, återställer inställningarna och går att ta bort")

            await page.set_viewport_size({"width": 610, "height": 683})
            await expect(page.get_by_role("heading", name="Uppgiftsfabriken", exact=True)).to_be_visible()
            fits = await page.evaluate("() => { const r = document.querySelector('.uf-pages .uf-page').getBoundingClientRect(); return r.right <= window.innerWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1 }")
            assert fits, "sidan får inte plats på smal skärm"
            await pages.get_by_test_id("uf-page").first.screenshot(path=str(SHOTS / "5_smal.png"))
            print("7 ok: bladet krymper så att hela sidan syns på en smal skärm")

            await page.goto(B + "/admin", wait_until="domcontentloaded")
            await page.get_by_role("button", name=re.compile("Uppgiftsfabriken")).click()
            await page.get_by_role("link", name="Öppna Uppgiftsfabriken").click()
            await expect(page.get_by_role("heading", name="Uppgiftsfabriken", exact=True)).to_be_visible()
            print("8 ok: länken i lärarpanelen öppnar Uppgiftsfabriken")
        except Exception:
            print("FAILED at", page.url); print((await page.locator("body").aria_snapshot())[:3000]); await page.screenshot(path=str(SHOTS / "failure.png")); raise
        out = await browser.new_context(viewport={"width": 1280, "height": 1800})
        p2 = await out.new_page()
        await p2.goto(B + "/uppgiftsfabriken", wait_until="domcontentloaded")
        await expect(p2.get_by_role("button", name=re.compile("Logga in"))).to_be_visible()
        await expect(p2.get_by_test_id("uf-task")).to_have_count(0)
        print("9 ok: utloggad besökare ser bara inloggningen")
        await browser.close()
asyncio.run(main())
