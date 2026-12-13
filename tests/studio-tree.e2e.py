import asyncio
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
D=Path('/tmp/browser/tree'); D.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':1920,'height':1080})
  await ctx.route('**/rest/v1/profiles?*',lambda r: r.fulfill(json=[]) if 'class_grade=eq.' in r.request.url else r.continue_())
  await ctx.route('**/rest/v1/rpc/admin_student_directory',lambda r:r.fulfill(json=[]))
  page=await ctx.new_page()
  page.on('pageerror',lambda e:print('PAGEERROR',e))
  page.on('console',lambda m: m.type=='error' and print('CONSOLE ERROR',m.text))
  try:
   await page.goto('http://localhost:8080/studio?grade=6&chapter=3&section=2&lesson=1',wait_until='domcontentloaded')
   async def shot(path):
    await page.wait_for_function("getComputedStyle(document.querySelector('.studio-card')).opacity==='1'")
    await page.screenshot(path=str(path))
   num=page.locator('.studio-number'); tree=page.get_by_test_id('studio-tree'); card=page.locator('.studio-card')
   async def fits(tag):
    o=await card.evaluate('e=>[e.scrollHeight,e.clientHeight]'); b=await tree.bounding_box(); cb=await card.bounding_box()
    print(tag,'card scroll/client',o,'tree',{k:round(v) for k,v in b.items()},'card w',round(cb['width']))
   await expect(num).to_have_text('1 av 6 · Begrepp')
   await expect(tree).to_have_count(0)
   await page.keyboard.press('s'); await expect(tree).to_have_attribute('data-levels','1')
   await page.keyboard.press('s'); await expect(tree).to_have_attribute('data-levels','2')
   await expect(page.get_by_test_id('studio-step')).to_have_count(0)
   await page.keyboard.press('s'); await expect(page.get_by_test_id('studio-step')).to_have_count(1)
   await fits('slide1'); await shot(D/'s1.png')
   await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
   await expect(num).to_have_text('3 av 6 · Typexempel 2')
   await page.keyboard.press('s'); await page.keyboard.press('s'); await expect(tree).to_have_attribute('data-levels','2')
   await fits('slide3'); await shot(D/'s3.png')
   for _ in range(3): await page.keyboard.press('ArrowRight')
   await expect(num).to_have_text('6 av 6 · Träd med undantag')
   await expect(tree).to_have_count(0)
   await shot(D/'s6q.png')
   for i in (1,2,3):
    await page.keyboard.press('s'); await expect(tree).to_have_attribute('data-levels',str(i))
   await expect(tree.locator('[data-blocked]')).to_have_count(3)
   await fits('slide6 tree'); await shot(D/'s6tree.png')
   for _ in range(4): await page.keyboard.press('s')
   await expect(page.get_by_test_id('studio-step')).to_have_count(3)
   await expect(page.get_by_test_id('studio-answer')).to_have_text('Svar: 8 klädval')
   await fits('slide6 all'); await shot(D/'s6all.png')
   await page.goto('http://localhost:8080/studio?grade=6&chapter=3&section=2&lesson=3',wait_until='domcontentloaded')
   await expect(num).to_have_text('1 av 5 · Repetition')
   await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
   await expect(num).to_have_text('3 av 5 · Fördjupning 2')
   await page.keyboard.press('s'); await page.keyboard.press('s')
   await expect(tree.locator('[data-blocked]')).to_have_count(3)
   await fits('l3'); await shot(D/'l3.png')
   async def icons(route):
    r=await route.fetch(); data=await r.json()
    for row in data:
     if row.get('section')==2 and row.get('lesson_number')==1 and len(row['deck_data']['slides'])==6:
      ic=lambda i,c:{'type':'icon','icon':i,'color':c}
      row['deck_data']['slides'][5]['question']=['Mössa ',ic('hat','green'),ic('hat','red'),'  Tröja ',ic('shirt','green'),ic('shirt','blue'),ic('shirt','yellow'),'  Byxor ',ic('pants','green'),ic('pants','black'),'. Med grön mössa får inget annat vara grönt. Hur många klädval?']
    await route.fulfill(response=r,json=data)
   await ctx.route('**/rest/v1/studio_presentations?*',icons)
   await page.goto('http://localhost:8080/studio?grade=6&chapter=3&section=2&lesson=1',wait_until='domcontentloaded')
   await expect(num).to_have_text('1 av 6 · Begrepp')
   for _ in range(5): await page.keyboard.press('ArrowRight')
   await expect(page.get_by_test_id('studio-question').get_by_role('img')).to_have_count(7)
   for _ in range(3): await page.keyboard.press('s')
   await fits('icons'); await shot(D/'icons.png')
   print('ALL OK')
  except Exception:
   print(page.url); print(await page.locator('body').aria_snapshot()); await shot(D/'failure.png'); raise
  finally: await browser.close()
asyncio.run(main())
