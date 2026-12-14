import asyncio, re, sys
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
import openpyxl
D = Path(__file__).parent
expect.set_options(timeout=60000)
writes = []
def inspect(path, names):
    wb = openpyxl.load_workbook(path)
    assert wb.sheetnames == ["Elever", "Spel", "Resultat", "Kunskapsområden", "Uppgifter", "Om exporten"], wb.sheetnames
    text = " ".join(str(c) for ws in wb for row in ws.iter_rows(values_only=True) for c in row if c is not None)
    assert not re.search(r"[\w.+-]+@[\w-]+\.\w+", text), "e-postadress i filen"
    assert not re.search(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", text), "konto-id i filen"
    el = wb["Elever"]; head = [c.value for c in el[1]]
    assert ("Namn" in head) == names, head
    rows = list(el.iter_rows(min_row=2, values_only=True))
    ids = [r[0] for r in rows]; assert len(set(ids)) == len(ids) and all(re.fullmatch(r"E-[0-9A-F]{8,}", i) for i in ids)
    without = sum(1 for r in rows if r[head.index("Har resultat")] == "Nej")
    grades = sorted({r[head.index("Årskurs")] for r in rows})
    res = wb["Resultat"]; rh = [c.value for c in res[1]]
    rr = list(res.iter_rows(min_row=2, values_only=True))
    for r in rr:
        a, c, f = r[rh.index("Antal försök")], r[rh.index("Antal rätt")], r[rh.index("Antal fel")]
        if a is not None and c is not None: assert a == c + f and 0 <= c <= a, r[3:]
    games = sorted({r[rh.index("Spel")] for r in rr})
    starts = [r[rh.index("Slut")] for r in rr if r[rh.index("Slut")]]
    return dict(students=len(rows), without=without, grades=grades, results=len(rr), games=len(games), tasks=wb["Uppgifter"].max_row - 1, areas=wb["Kunskapsområden"].max_row - 1, first=min(starts)[:10] if starts else None, last=max(starts)[:10] if starts else None)
async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width": 1280, "height": 1800}, accept_downloads=True)
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR", e))
        page.on("request", lambda r: writes.append((r.method, r.url.split("?")[0])) if "/rest/v1/" in r.url and r.method != "GET" and not r.url.split("?")[0].endswith("/rpc/admin_student_directory") and "/rpc/has_role" not in r.url and "record_student_visit" not in r.url else None)
        try:
            await page.goto("http://localhost:8080/admin", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Exportera elevresultat för analys").click()
            box = page.get_by_test_id("result-export")
            before = len(writes)
            async def make(tag, names):
                await box.get_by_role("button", name=re.compile("Skapa")).click()
                await expect(page.get_by_test_id("result-export-summary")).to_be_visible()
                async with page.expect_download() as dl:
                    await box.get_by_role("button", name="Ladda ner Excel-fil", exact=True).click()
                d = await dl.value
                p = D / f"{tag}.xlsx"; await d.save_as(p)
                info = inspect(p, names)
                print(tag, d.suggested_filename, info, "|", await page.get_by_test_id("result-export-summary").inner_text())
                return info
            allinfo = await make("alla", True)
            assert allinfo["grades"] and set(allinfo["grades"]) <= {6, 7, 8, 9}
            await box.screenshot(path=str(D / "ready.png"))
            await box.get_by_label("Årskurs").select_option("6")
            await expect(page.get_by_test_id("result-export-summary")).to_have_count(0)
            await box.get_by_label("Period").select_option("range")
            await box.get_by_role("button", name=re.compile("Skapa")).click()
            await expect(box.get_by_role("alert")).to_contain_text("Välj minst ett datum")
            await box.get_by_label("Från och med").fill("2026-12-01")
            await box.get_by_label("Till och med").fill("2026-12-10")
            await box.get_by_role("checkbox").uncheck()
            six = await make("ak6", False)
            assert six["grades"] == [6] and six["students"] < allinfo["students"] and six["results"] < allinfo["results"]
            assert six["first"] is None or (six["first"] >= "2026-12-01" and six["last"] <= "2026-12-10"), six
            assert writes[before:] == [], writes
            print("inga skrivningar till databasen:", writes)
        except Exception:
            print(page.url); print((await page.locator("body").aria_snapshot())[:2500]); await page.screenshot(path=str(D / "failure.png")); raise
        await browser.close()
asyncio.run(main())
