import asyncio, re
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
APP = "http://localhost:8080"
STATE = "/tmp/browser/talspel/state_%s.json"
CH1 = ["999", "8991", "8082", "8532", "6174", "6174", "6174"]
CH2 = ["4086", "8172", "7443", "3996", "6264", "4176", "6174"]
n = 0
def ok(t):
    global n; n += 1; print(f"check {n} ok: {t}")

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        pages = {}
        for who, vp in (("teacher", {"width": 1280, "height": 1800}), ("elev1", {"width": 885, "height": 683}), ("elev2", {"width": 390, "height": 800})):
            ctx = await browser.new_context(viewport=vp, storage_state=STATE % who, reduced_motion="reduce" if who != "teacher" else "no-preference")
            p = await ctx.new_page()
            p.on("pageerror", lambda e, w=who: print("PAGEERROR", w, e))
            p.on("console", lambda m, w=who: m.type == "error" and print("CONSOLE ERROR", w, m.text))
            p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            pages[who] = p
        T, E1, E2 = pages["teacher"], pages["elev1"], pages["elev2"]
        cur = T
        try:
            await T.goto(APP + "/admin", wait_until="domcontentloaded")
            lab = T.get_by_role("button", name=re.compile("Matematiklaboratoriet"))
            await expect(lab).to_be_visible(); await lab.click()
            await T.get_by_role("link", name="Öppna Det hemliga talet", exact=True).click()
            await expect(T).to_have_url(APP + "/labbet/hemliga-talet")
            await expect(T.get_by_role("heading", name="Det hemliga talet")).to_be_visible()
            await expect(T.get_by_role("link", name="Till lärarpanelen")).to_be_visible()
            ok("lärarpanelen har Matematiklaboratoriet och öppnar aktiviteten")
            await T.get_by_role("button", name="Skapa rum", exact=True).click()
            code_el = T.locator("nav strong"); await expect(code_el).to_have_text(re.compile(r"^Rum [0-9A-F]{8}$"))
            code = (await code_el.inner_text()).split()[1]
            await expect(T.get_by_text("Visa rumskoden för eleverna")).to_be_visible()
            ok("läraren skapar rum och får en rumskod")

            cur = E1
            await E1.goto(APP + "/ak6", wait_until="domcontentloaded")
            sec = E1.locator("section#lab")
            await expect(sec.get_by_role("heading", name="Matematiklaboratoriet")).to_be_visible()
            await sec.screenshot(path=str(SHOTS / "1_klassida_lab.png"))
            await sec.get_by_role("link", name="Det hemliga talet").click()
            await expect(E1).to_have_url(APP + "/labbet/hemliga-talet")
            await expect(E1.get_by_role("heading", name="Anslut till klassen")).to_be_visible()
            await expect(E1.get_by_role("button", name="Skapa rum")).to_have_count(0)
            await expect(E1.get_by_text(re.compile("6174|Kaprekar"))).to_have_count(0)
            ok("eleven hittar aktiviteten under Matematiklaboratoriet, utan Skapa rum och utan avslöjande")
            await E1.get_by_label("Rumskod").fill(code.lower())
            await E1.get_by_label("Förnamn", exact=True).fill("Lo")
            await E1.get_by_label("Kompisens förnamn (valfritt)").fill("Kim")
            await E1.get_by_label(re.compile("Starttal")).fill("2111")
            await E1.screenshot(path=str(SHOTS / "2_elev_anslut.png"))
            await E1.get_by_role("button", name="Anslut och skicka starttal").click()
            await expect(E1.get_by_role("heading", name="Lo & Kim")).to_be_visible()
            cur = E2
            await E2.goto(APP + "/labbet/hemliga-talet", wait_until="domcontentloaded")
            await E2.get_by_label("Rumskod").fill(code)
            await E2.get_by_label("Förnamn", exact=True).fill("Alva")
            await E2.get_by_label(re.compile("Starttal")).fill("1004")
            await E2.get_by_role("button", name="Anslut och skicka starttal").click()
            await expect(E2.get_by_role("heading", name="Alva")).to_be_visible()
            await expect(E2.get_by_text("2111")).to_have_count(0)
            ok("två elevkonton ansluter som två lag; lag 2 ser inte lag 1:s starttal")

            cur = T
            await expect(T.get_by_text("2 av 2 lag klara")).to_be_visible()
            await expect(T.get_by_text("2111")).to_have_count(0)
            await T.get_by_role("button", name="Visa starttalen och lås rummet").click()
            await expect(T.locator("td.reveal")).to_have_count(2)
            await expect(T.locator("td", has_text="2111")).to_be_visible(); await expect(T.locator("td", has_text="1004")).to_be_visible()
            await expect(E2.locator("td", has_text="2111")).to_be_visible()
            ok("tavlan visar antal klara lag, döljer talen och visar dem med animationen för alla")

            for rnd in range(1, 8):
                cur = T
                await T.get_by_role("button", name=f"Starta varv {rnd}", exact=True).click()
                await expect(T.get_by_text(f"Varv {rnd} av 7")).to_be_visible()
                cur = E1
                box = E1.get_by_label("Nytt tal"); await expect(box).to_be_visible()
                if rnd == 1:
                    await box.fill("123"); await E1.get_by_role("button", name="Skicka in").click()
                    await expect(E1.get_by_role("alert")).to_contain_text("Kontrollera sifferordningen")
                    ok("fel svar ger en vänlig uppmaning att försöka igen")
                    box = E1.get_by_label("Nytt tal")
                await box.fill(CH1[rnd - 1]); await E1.get_by_role("button", name="Skicka in").click()
                await expect(E1.get_by_text("Inskickat!")).to_be_visible()
                if rnd == 1:
                    await expect(E1.locator("strong.number")).to_have_text("0999")
                    await E1.reload(wait_until="domcontentloaded")
                    await expect(E1.locator("strong.number")).to_have_text("0999")
                    await expect(E1.get_by_text("Inskickat!")).to_be_visible()
                    ok("2111 → 0999 godtas och laget är kvar i rummet efter omladdning")
                    await expect(T.get_by_text("1 av 2 lag klara")).to_be_visible()
                    await expect(T.get_by_role("button", name="Visa allas svar")).to_have_count(0)
                cur = E2
                box = E2.get_by_label("Nytt tal"); await expect(box).to_be_visible()
                await box.fill(CH2[rnd - 1]); await E2.get_by_role("button", name="Skicka in").dblclick()
                await expect(E2.get_by_text("Inskickat!")).to_be_visible()
                if rnd == 1:
                    await expect(E1.get_by_text("2 av 2 lag klara")).to_be_visible()
                    await expect(E1.get_by_text("4086")).to_have_count(0)
                    ok("dubbelklick på Skicka in fungerar; andra lagets svar syns inte för lag 1 före visning")
                cur = T
                await T.get_by_role("button", name="Visa allas svar", exact=True).click()
                await expect(T.locator("td", has_text=CH2[rnd - 1])).to_have_count(1 if rnd < 7 else 4)
                if rnd == 1:
                    await expect(E1.locator("td", has_text="4086")).to_be_visible()
                    await expect(E1.get_by_text("Jämför talen på tavlan")).to_be_visible()
                    await E1.screenshot(path=str(SHOTS / "3_elev_varv1.png"))
                    ok("läraren visar allas svar och eleverna ser dem")
                if rnd == 5:
                    await expect(T.locator("td.first")).to_have_count(1)
                    await expect(T.get_by_role("button", name="Avslöja hemligheten")).to_have_count(0)
                    await T.locator("table").screenshot(path=str(SHOTS / "4_tavla_varv5.png"))
                    ok("första träffen markeras; avslöjandet erbjuds inte förrän alla nått samma tal")
            await expect(T.get_by_role("button", name="Starta varv 8")).to_have_count(0)
            await expect(T.get_by_text("Kaprekar")).to_have_count(0)
            await T.get_by_role("button", name="Avslöja hemligheten", exact=True).click()
            await expect(T.get_by_role("heading", name="Kaprekars konstant")).to_be_visible()
            await expect(T.locator("td.hit")).to_have_count(4)
            await expect(T.locator(".bars b")).to_have_text(["0", "0", "0", "0", "0", "1", "0", "1"])
            await T.screenshot(path=str(SHOTS / "5_avslojat.png"))
            await expect(E1.get_by_role("heading", name="Kaprekars konstant")).to_be_visible()
            await E1.screenshot(path=str(SHOTS / "6_elev_avslojat.png"))
            ok("sju varv genomförda; hemligheten avslöjas för lärare och elever med diagrammet 1 lag i varv 5 och 1 i varv 7")
            await T.get_by_role("button", name="Avsluta och radera rummet").click()
            await expect(T.get_by_role("button", name="Skapa rum", exact=True)).to_be_visible()
            cur = E2
            await E2.reload(wait_until="domcontentloaded")
            await expect(E2.get_by_role("alert")).to_contain_text("Rummet kan ha stängts")
            await expect(E2.get_by_role("heading", name="Anslut till klassen")).to_be_visible()
            ok("avsluta och radera: rummet är borta och eleven hamnar på anslutningssidan")
        except Exception:
            print("FAILED at", cur.url); print(await cur.locator("body").aria_snapshot())
            await cur.screenshot(path=str(SHOTS / "failure.png")); raise
        await browser.close()
asyncio.run(main())
