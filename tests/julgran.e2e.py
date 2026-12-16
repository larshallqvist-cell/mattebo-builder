import asyncio, re
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

SHOTS = Path("/tmp/browser/julgran/screenshots"); SHOTS.mkdir(parents=True, exist_ok=True)
BASE = "http://localhost:8080"
SHADOW = """() => {
  let out = '';
  document.querySelectorAll('*').forEach(el => {
    if (el.shadowRoot) out += el.shadowRoot.textContent + ' ';
  });
  return out;
}"""
ok = fail = 0
def check(name, cond, extra=""):
    global ok, fail
    print(("check OK  " if cond else "check FAIL") + " " + name + (" :: " + str(extra) if extra else ""))
    ok, fail = (ok+1, fail) if cond else (ok, fail+1)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        ctx = await signed_in_context(b)
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)

        await pg.goto(BASE + "/ak6", wait_until="domcontentloaded")
        await pg.wait_for_selector("a.julgran", timeout=20000)
        tree = pg.locator("a.julgran")
        box = await tree.bounding_box()
        check("granen syns i headern", box is not None, box)
        check("granen är pyttepytteliten (<48 px)", box and box["width"] < 48 and box["height"] < 48, box)
        check("granen har ett tillgängligt namn",
              (await tree.get_attribute("aria-label")) == "Det hemliga talet")
        check("granen pekar på aktiviteten",
              (await tree.get_attribute("href")) == "/labbet/hemliga-talet")
        await pg.screenshot(path=str(SHOTS / "1_ak6_header.png"))

        body = await pg.inner_text("body")
        check("6174 syns inte på klassidan", "6174" not in body)
        check("Kaprekar syns inte på klassidan", "aprekar" not in body)

        await tree.click()
        await pg.wait_for_url("**/labbet/hemliga-talet", timeout=20000)
        await pg.wait_for_timeout(2500)
        check("klick på granen öppnar aktiviteten", "/labbet/hemliga-talet" in pg.url, pg.url)
        await pg.screenshot(path=str(SHOTS / "2_aktivitet.png"))
        shadow = await pg.evaluate(SHADOW)
        check("aktiviteten har en anslutningssida",
              bool(re.search(r"Anslut|rumskod|Skapa rum", shadow, re.I)), shadow[:120].replace("\n", " | "))

        await pg.go_back()
        await pg.wait_for_url("**/ak6", timeout=20000)
        check("tillbaka till klassidan fungerar", "/ak6" in pg.url)

        await pg.set_viewport_size({"width": 390, "height": 740})
        await pg.wait_for_timeout(800)
        mbox = await pg.locator("a.julgran").bounding_box()
        check("granen syns på mobilbredd", mbox is not None, mbox)
        await pg.screenshot(path=str(SHOTS / "3_mobil.png"))

        real = [e for e in errs if "favicon" not in e.lower() and "400" not in e]
        check("inga fel i konsolen", not real, real[:3])
        await b.close()
    print(f"RESULT ok={ok} fail={fail}")
    return fail

raise SystemExit(asyncio.run(main()))
