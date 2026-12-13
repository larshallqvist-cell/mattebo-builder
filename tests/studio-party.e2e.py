import asyncio
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
D=Path(__file__).parent
expect.set_options(timeout=15000)
ROSTER=[{'id':f'fake-{i}','full_name':name} for i,name in enumerate(['Test Anna','Test Bo','Test Cecilia','Test David'])]
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':1920,'height':1080})
  async def profiles(route):
   if 'class_grade=eq.' in route.request.url: await route.fulfill(json=ROSTER)
   else: await route.continue_()
  await ctx.route('**/rest/v1/profiles?*',profiles)
  await ctx.route('**/rest/v1/rpc/admin_student_directory',lambda r:r.fulfill(json=[{'user_id':s['id']} for s in ROSTER]))
  page=await ctx.new_page()
  page.on('pageerror',lambda e:print('PAGEERROR',e))
  await page.goto('http://localhost:8080/studio?grade=6&chapter=2&section=2&lesson=1',wait_until='domcontentloaded')
  await page.wait_for_load_state('load')
  import sys
  try: await expect(page.get_by_test_id('studio-drawn-name')).to_be_visible()
  except Exception: print(page.url); print((await page.locator('body').aria_snapshot())[:1500]); await page.screenshot(path='fail.png'); sys.exit(1)
  picker=page.get_by_role('region',name='Glasspinneburken',exact=True)
  name=page.get_by_test_id('studio-drawn-name')
  await expect(name).to_have_text('Vems tur?')
  await expect(page.get_by_test_id('studio-confetti')).to_have_count(0)
  draw=picker.get_by_role('button',name='Slumpa elev (E)',exact=True)
  await draw.click()
  await expect(picker.get_by_role('button',name='Drar en glasspinne…',exact=True)).to_be_disabled()
  cols=set()
  for _ in range(6):
   cols.add(await name.locator('span').evaluate('e=>getComputedStyle(e).color'))
   await page.wait_for_function('c=>getComputedStyle(document.querySelector("[data-testid=studio-drawn-name] span")).color!==c || !document.querySelector(".studio-draw-button").disabled', list(cols)[-1])
  print('spin colours',cols)
  conf=page.get_by_test_id('studio-confetti')
  await expect(conf).to_have_count(1)
  await page.wait_for_function('()=>{const i=document.querySelector(".studio-confetti i");const m=new DOMMatrix(getComputedStyle(i).transform);return Math.abs(m.e)+Math.abs(m.f)>60}')
  await page.screenshot(path=str(D/'burst.png'))
  print('pieces',await conf.locator('i').count(), 'win colour', await name.locator('span').evaluate('e=>getComputedStyle(e).color'), 'border', await picker.evaluate('e=>getComputedStyle(e).borderColor'))
  await page.wait_for_function('()=>[...document.querySelectorAll(".studio-confetti i")].every(i=>getComputedStyle(i).opacity==="0")')
  await page.keyboard.press('ArrowRight'); await expect(page.locator('.studio-number')).to_contain_text('2 av')
  await page.keyboard.press('e'); await expect(conf).to_have_count(0)
  await expect(draw).to_be_enabled(); await expect(conf).to_have_count(1)
  print('second burst ok')
  await browser.close()
asyncio.run(main())
