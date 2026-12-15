"""Student training in Uppgiftsfabriken (/uppgifter): choose area and level, answer right and wrong, self-checked
reasoning task, finish a round, and the class-page button. Nothing is saved, so the run leaves no data behind."""
import asyncio, re
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

SHOTS = Path("/tmp/browser/uppgifter/screenshots"); SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
B = "http://localhost:8080"

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width": 1280, "height": 1800})
        page = await ctx.new_page()
        writes = []
        page.on("request", lambda r: r.method in ("POST", "PATCH", "PUT", "DELETE") and "/rest/v1/" in r.url and writes.append(r.url))
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.on("console", lambda m: m.type == "error" and print("CONSOLE ERROR:", m.text))
        try:
            await page.goto(B + "/uppgifter", wait_until="domcontentloaded")
            await page.evaluate("localStorage.removeItem('mattebo_uppgifter_val')")
            await page.reload(wait_until="domcontentloaded")
            await expect(page.get_by_role("heading", name="Vad vill du träna på?")).to_be_visible()
            await page.get_by_role("button", name="Procent", exact=True).click()
            await page.get_by_role("button", name="Beräkna delen").click()
            await expect(page.get_by_role("button", name=re.compile("^Grund"))).to_have_attribute("aria-pressed", "true")
            await page.locator("main .exercise-card").first.screenshot(path=str(SHOTS / "1_choose.png"))
            await page.get_by_role("button", name="Starta").click()
            prog = page.get_by_test_id("uppg-progress"); streak = page.get_by_test_id("uppg-streak")
            await expect(prog).to_contain_text("Uppgift 1 av 10 · Procent")
            print("1 ok: eleven väljer område, delmoment och nivå och startar")

            box = page.get_by_label("Ditt svar")
            await box.fill("hej"); await page.get_by_role("button", name="Svara").click()
            await expect(page.get_by_text("Skriv svaret som ett tal")).to_be_visible()
            await box.fill("999999"); await page.get_by_role("button", name="Svara").click()
            await expect(page.get_by_text("Inte riktigt än")).to_be_visible()
            facit = page.get_by_test_id("uppg-facit")
            await expect(facit).to_contain_text("Facit:")
            await expect(streak).to_have_text("I rad: 0")
            await page.locator("main .exercise-card").first.screenshot(path=str(SHOTS / "2_wrong.png"))
            print("2 ok: text ger en vänlig uppmaning, fel svar visar facit och lösning")

            # The right answers are computed from the task text (p % av x).
            first_text = await page.get_by_test_id("uppg-text").inner_text()
            await page.get_by_role("button", name="Nästa uppgift").click()
            await expect(prog).to_contain_text("Uppgift 2 av 10")
            await expect(page.get_by_test_id("uppg-text")).not_to_have_text(first_text)
            right = 0
            for i in range(2, 11):
                await expect(prog).to_contain_text(f"Uppgift {i} av 10")
                text = (await page.get_by_test_id("uppg-text").inner_text()).replace("\u00a0", " ")
                m = re.search(r"(\d+(?:,\d+)?) % av (\d[\d ]*(?:,\d+)?)", text)
                if m:
                    p = float(m.group(1).replace(",", ".")); whole = float(m.group(2).replace(" ", "").replace(",", "."))
                    ans = f"{p * whole / 100:.4f}".rstrip("0").rstrip(".").replace(".", ",")
                    await box.fill(ans); await page.get_by_role("button", name="Svara").click()
                    await expect(page.get_by_text("Rätt!")).to_be_visible()
                    right += 1
                    await expect(streak).to_have_text(f"I rad: {right}")
                else:
                    await box.fill("999999"); await page.get_by_role("button", name="Svara").click()
                    await expect(page.get_by_text("Inte riktigt än")).to_be_visible()
                    right = 0
                await page.get_by_role("button", name="Se resultatet" if i == 10 else "Nästa uppgift").click()
            await expect(page.get_by_role("heading", name="Rundan är klar!")).to_be_visible()
            result = await page.get_by_test_id("uppg-result").inner_text()
            assert right > 0, "ingen uppgift kunde räknas ut av testet"
            print("3 ok: rätt svar ger Rätt! och ökar sviten; rundan avslutas:", result)

            await page.get_by_role("button", name="Byt område eller nivå").click()
            await page.get_by_role("button", name="Bråk", exact=True).click()
            await page.get_by_role("button", name=re.compile("^Utmaning")).click()
            await page.get_by_role("button", name="Starta").click()
            await expect(page.get_by_test_id("uppg-text")).to_be_visible()
            await page.get_by_role("button", name="Visa facit").click()
            await expect(facit).to_contain_text("Facit:")
            await page.locator("main .exercise-card").first.screenshot(path=str(SHOTS / "3_self.png"))
            await page.get_by_role("button", name="Jag hade rätt").click()
            await expect(streak).to_have_text("I rad: 1")
            await page.get_by_role("button", name="Nästa uppgift").click()
            await expect(prog).to_contain_text("Uppgift 2 av 10 · Bråk · Blandat · Utmaning")
            print("4 ok: resonemangsuppgift – eleven jämför med facit och bedömer själv")

            await page.reload(wait_until="domcontentloaded")
            await expect(page.get_by_role("button", name="Bråk", exact=True)).to_have_attribute("aria-pressed", "true")
            await expect(page.get_by_role("button", name=re.compile("^Utmaning"))).to_have_attribute("aria-pressed", "true")
            print("5 ok: senaste valet finns kvar efter omladdning")

            await page.set_viewport_size({"width": 390, "height": 800})
            await page.get_by_role("button", name="Starta").click()
            await expect(page.get_by_test_id("uppg-text")).to_be_visible()
            assert await page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "sidan är bredare än mobilskärmen"
            await page.screenshot(path=str(SHOTS / "4_mobile.png"))
            print("6 ok: ryms på mobil")

            await page.set_viewport_size({"width": 1280, "height": 1800})
            await page.emulate_media(reduced_motion="reduce")  # the game buttons float; a still page gives a stable click target
            await page.goto(B + "/ak8", wait_until="domcontentloaded")
            link = page.get_by_role("link", name="Uppgifter", exact=True)
            await expect(link).to_be_visible()
            await link.click()
            await expect(page.get_by_role("heading", name="Vad vill du träna på?")).to_be_visible()
            print("7 ok: knappen Uppgifter på klassidan öppnar träningen")
            assert writes == [], writes
            print("8 ok: inget skrevs till databasen")
        except Exception:
            print("URL:", page.url); print(await page.locator("body").aria_snapshot())
            await page.screenshot(path="/tmp/browser/uppgifter/failure.png"); raise
        finally:
            await browser.close()

asyncio.run(main())
