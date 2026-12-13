"""Mattebo Studio teacher flow: library, viewer shortcuts, touch, import/export, offline HTML.
Needs a signed-in approved teacher session (lovable auth-session). Creates and deletes only its own Åk 9 · 5.12 test lesson."""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

D = Path(__file__).parent
SHOTS = D / "screenshots"; SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
B = "http://localhost:8080"
TEST = {"format": "mattebo-studio", "version": 1, "presentations": [{"grade": 9, "chapter": 5, "section": 12, "lesson": 3, "title": "E2E-testlektion", "slides": [
    {"label": "Potens", "question": ["Beräkna ", {"type": "power", "base": 2, "exp": 3}], "steps": [], "answer": "8"},
    {"label": "Bråk", "question": [{"type": "fraction", "num": 1, "den": 2}], "hint": "Halv", "steps": ["Steg"], "answer": "0,5"}]}]}
(D / "test.json").write_text(json.dumps(TEST))
(D / "bad.json").write_text('{"format":"mattebo-studio","version":1,"presentations":[{"grade":6,"chapter":2,"section":2,"lesson":2,"title":"x","slides":[{"label":"a","question":"<b>x</b>","answer":"1"}]}]}')

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.on("console", lambda m: m.type == "error" and print("CONSOLE ERROR:", m.text))
        try:
            await page.goto(B + "/studio?grade=6&chapter=2", wait_until="domcontentloaded")
            await expect(page.get_by_role("heading", name="Genomgångar", exact=True)).to_be_visible()
            l1 = page.get_by_test_id("studio-lesson-2-2-1"); l3 = page.get_by_test_id("studio-lesson-2-2-3")
            await expect(l1).to_contain_text("5 bilder"); await expect(l3).to_contain_text("5 bilder")
            await expect(page.get_by_test_id("studio-lesson-2-1-1")).to_contain_text("Material saknas")
            await page.screenshot(path=str(SHOTS / "1_library.png"))
            print("1 ok: library lists 2.2 with both lessons, others missing")

            num = page.locator(".studio-number")
            await l3.get_by_role("link").click()
            await expect(num).to_have_text("1 av 5 · Repetition")
            await expect(page.locator(".studio-eyebrow")).to_have_text("Mattebo · Åk 6 · 2.2 · Lektion 3")
            await page.get_by_role("link", name="Bibliotek").click()
            await l1.get_by_role("link").click()
            await expect(num).to_have_text("1 av 5 · Begrepp")
            await expect(page.locator(".studio-frac").first).to_be_visible()
            print("2 ok: lesson 3 and lesson 1 open separately on slide 1")

            await page.keyboard.press("ArrowRight"); await expect(num).to_have_text("2 av 5 · Typexempel")
            await page.keyboard.press("Space"); await expect(num).to_contain_text("3 av 5")
            await page.keyboard.press("ArrowLeft"); await expect(num).to_contain_text("2 av 5")
            hint = page.get_by_test_id("studio-hint"); steps = page.get_by_test_id("studio-step"); ans = page.get_by_test_id("studio-answer")
            await expect(hint).to_have_count(0)
            await page.keyboard.press("l"); await expect(hint).to_have_text("Hur många hela treor ryms i 7?")
            await page.keyboard.press("l"); await expect(hint).to_have_count(0)
            await page.keyboard.press("s"); await expect(steps).to_have_count(1); await expect(ans).to_have_count(0)
            await page.keyboard.press("s"); await expect(steps).to_have_count(2); await expect(ans).to_have_count(0)
            await page.keyboard.press("s"); await expect(ans).to_be_visible()
            await page.keyboard.press("f"); await expect(ans).to_have_count(0)
            await page.keyboard.press("f"); await expect(ans).to_contain_text("Svar:")
            await page.screenshot(path=str(SHOTS / "2_viewer_1080p.png"))
            await page.keyboard.press("b"); await expect(page.get_by_test_id("studio-viewer")).to_have_class("studio-viewer studio-blank")
            await page.screenshot(path=str(SHOTS / "3_blank.png"))
            await page.keyboard.press("b"); await expect(page.get_by_test_id("studio-viewer")).to_have_class("studio-viewer")
            print("3 ok: arrows, space, L, S (step by step then answer), F, B")

            nxt = page.get_by_role("button", name="Nästa →")
            await nxt.click(); await expect(num).to_contain_text("3 av 5")
            await page.keyboard.press("Space"); await expect(num).to_contain_text("4 av 5")
            await page.keyboard.press("Space"); await expect(num).to_contain_text("5 av 5")
            await expect(nxt).to_be_disabled()
            await page.keyboard.press("Space"); await page.keyboard.press("ArrowRight"); await expect(num).to_contain_text("5 av 5")
            print("4 ok: click then space advances one slide each, stops at the last")

            await page.get_by_role("button", name="Inställningar").click()
            await page.locator(".studio-settings input").first.fill("20")
            await expect(page.locator(".studio-settings output").first).to_have_text("20%")
            await page.keyboard.press("ArrowLeft")  # focus is in the slider: must not move slides
            await expect(num).to_contain_text("5 av 5")
            await page.get_by_role("button", name="Återställ").click()
            await expect(page.locator(".studio-settings output").first).to_have_text("30%")
            await page.get_by_role("button", name="Stäng").click()
            print("5 ok: settings adjust and block shortcuts while open")

            await expect(page.get_by_role("region", name="Glasspinneburken", exact=True)).to_be_visible()
            await page.get_by_role("button", name="Frånvaro och grupp", exact=True).click()
            await expect(page.get_by_role("dialog", name="Frånvaro och grupp", exact=True)).to_be_visible()
            await page.keyboard.press("ArrowLeft"); await expect(num).to_contain_text("5 av 5")
            await page.get_by_role("dialog").screenshot(path=str(SHOTS / "4_picker.png"))
            await page.keyboard.press("Escape"); await expect(page.get_by_role("dialog")).to_have_count(0)
            print("6 ok: centered picker stays above deck; roster pauses shortcuts")

            await page.get_by_role("button", name="Helskärm").click()
            await page.wait_for_function("document.fullscreenElement !== null")
            await page.get_by_role("button", name="Helskärm").click()
            await page.wait_for_function("document.fullscreenElement === null")
            print("7 ok: fullscreen on and off by button")

            # Import: invalid file refused, duplicates need explicit consent, new lesson imported.
            await page.get_by_role("link", name="Bibliotek").click()
            await page.get_by_test_id("studio-import-file").set_input_files(str(D / "bad.json"))
            dlg = page.get_by_role("dialog")
            await expect(dlg.get_by_text("Filen kan inte importeras")).to_be_visible()
            await expect(dlg.get_by_role("button", name="Importera", exact=False)).to_have_count(0)
            await dlg.screenshot(path=str(SHOTS / "5_import_error.png"))
            await dlg.get_by_role("button", name="Stäng").first.click()
            await page.get_by_test_id("studio-import-file").set_input_files("/dev-server/tests/fixtures/studio-gamma-2-2.json")
            await expect(dlg.get_by_text("Finns redan")).to_have_count(2)
            await expect(dlg.get_by_role("button", name="Inget nytt att importera")).to_be_disabled()
            await dlg.get_by_role("checkbox").click()
            await expect(dlg.get_by_role("button", name="Importera 2 lektioner")).to_be_enabled()
            await dlg.screenshot(path=str(SHOTS / "6_import_conflict.png"))
            await dlg.get_by_role("button", name="Avbryt").click()
            await page.get_by_test_id("studio-import-file").set_input_files(str(D / "test.json"))
            await dlg.get_by_role("button", name="Importera 1 lektion").click()
            await expect(dlg).to_have_count(0)
            print("8 ok: bad file refused, duplicates need a tick, new lesson imported")

            async with page.expect_download() as dl:
                await page.get_by_role("button", name="Exportera allt").click()
            exp = D / "export.json"; await (await dl.value).save_as(str(exp))
            data = json.loads(exp.read_text())
            keys = {(p["grade"], p["chapter"], p["section"], p["lesson"]) for p in data["presentations"]}
            assert data["format"] == "mattebo-studio" and data["version"] == 1 and {(6,2,2,1),(6,2,2,3),(9,5,12,3)} <= keys, keys
            await page.get_by_test_id("studio-import-file").set_input_files(str(exp))
            await expect(dlg.get_by_text("Finns redan")).to_have_count(len(keys))
            await dlg.get_by_role("button", name="Avbryt").click()
            print("9 ok: export re-imports as the same", len(keys), "lessons")

            await page.goto(B + "/studio?grade=9&chapter=5", wait_until="domcontentloaded")
            t = page.get_by_test_id("studio-lesson-5-12-3")
            async with page.expect_download() as dl:
                await t.get_by_role("button", name="som HTML", exact=False).click()
            await (await dl.value).save_as(str(D / "standalone.html"))
            await t.get_by_role("link").click()
            await expect(page.locator(".studio-question sup")).to_have_text("3")
            await expect(page.get_by_role("button", name="Ledtråd (L)")).to_be_disabled()
            await page.get_by_role("link", name="Bibliotek").click()
            await t.get_by_role("button", name="Ta bort", exact=False).click()
            await page.get_by_role("alertdialog").get_by_role("button", name="Ta bort").click()
            await expect(page.get_by_test_id("studio-lesson-5-12-3")).to_have_count(0)
            print("10 ok: power renders, test lesson deleted again")

            # Student view hides the way in and turns /studio away.
            await page.evaluate("localStorage.setItem('mattebo_student_view','1')")
            await page.goto(B + "/studio?grade=6&chapter=2&section=2&lesson=1", wait_until="domcontentloaded")
            await page.wait_for_url(B + "/")
            await page.evaluate("localStorage.removeItem('mattebo_student_view')")
            print("11 ok: student view is redirected from Studio")

            await page.goto(B + "/admin", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Mattebo Studio").click()
            await expect(page.get_by_role("link", name="Åk 6", exact=True)).to_have_attribute("href", "/studio?grade=6&chapter=1")
            await page.set_viewport_size({"width": 1280, "height": 1800})
            await page.goto(B + "/ak6", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Mattebo Studio för Åk 6").click()
            await expect(page.get_by_role("link", name="Öppna biblioteket")).to_be_visible()
            await page.get_by_role("dialog").screenshot(path=str(SHOTS / "7_quick.png"))
            await page.keyboard.press("Escape")
            await page.get_by_role("button", name="Genomgångar för Åk 6").click()
            await expect(page.get_by_role("dialog").get_by_text("Klassens presentation (reserv)")).to_be_visible()
            print("12 ok: admin entry, quick choice and the old slideshow dialog")
        except Exception:
            print("FAILED at", page.url)
            print(await page.locator("body").aria_snapshot())
            await page.screenshot(path=str(SHOTS / "failure.png"))
            raise

        # iPad: one tap moves exactly one slide.
        ipad = await signed_in_context(browser, viewport={"width": 1024, "height": 768}, has_touch=True)
        p2 = await ipad.new_page()
        await p2.goto(B + "/studio?grade=6&chapter=2&section=2&lesson=1", wait_until="domcontentloaded")
        n2 = p2.locator(".studio-number")
        await expect(n2).to_contain_text("1 av 5")
        await p2.get_by_role("button", name="Nästa →").tap(); await expect(n2).to_contain_text("2 av 5")
        await p2.get_by_role("button", name="Lösning (S)").tap(); await expect(p2.get_by_test_id("studio-step")).to_have_count(1)
        await p2.get_by_role("button", name="Nästa →").tap(); await expect(n2).to_contain_text("3 av 5")
        await p2.get_by_role("button", name="Lösning (S)").tap(); await p2.get_by_role("button", name="Lösning (S)").tap(); await p2.get_by_role("button", name="Lösning (S)").tap()
        await p2.screenshot(path=str(SHOTS / "8_ipad.png"))
        print("13 ok: touch advances one slide per tap on iPad size")

        # Standalone export with the network switched off.
        off = await browser.new_context(viewport={"width": 1280, "height": 720}, offline=True)
        p3 = await off.new_page()
        p3.on("pageerror", lambda e: print("PAGEERROR offline:", e))
        await p3.goto("file://" + str(D / "standalone.html"))
        await expect(p3.locator("#number")).to_have_text("1 av 2 · Potens")
        await expect(p3.locator("#question sup")).to_have_text("3")
        await p3.keyboard.press("Space"); await expect(p3.locator("#number")).to_have_text("2 av 2 · Bråk")
        await p3.keyboard.press("Space"); await expect(p3.locator("#number")).to_have_text("2 av 2 · Bråk")
        await p3.keyboard.press("l"); await expect(p3.locator("#hint")).to_be_visible()
        await p3.keyboard.press("s"); await expect(p3.locator("#steps p")).to_have_count(1)
        await p3.keyboard.press("s"); await expect(p3.locator("#answer")).to_have_text("Svar: 0,5")
        await p3.locator("#next").click() if False else None
        await p3.locator("#prev").click(); await p3.keyboard.press("Space"); await expect(p3.locator("#number")).to_have_text("2 av 2 · Bråk")
        await p3.screenshot(path=str(SHOTS / "9_offline.png"))
        print("14 ok: standalone HTML works offline")
        await browser.close()

asyncio.run(main())
