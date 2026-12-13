import asyncio
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':1920,'height':1080})
  page=await ctx.new_page()
  page.on('pageerror',lambda e:print('PAGEERROR',e))
  for lesson,n in ((1,6),(3,5)):
   await page.goto(f'http://localhost:8080/studio?grade=6&chapter=3&section=2&lesson={lesson}',wait_until='domcontentloaded')
   num=page.locator('.studio-number')
   for i in range(1,n+1):
    await expect(num).to_contain_text(f'{i} av {n}')
    tree=page.get_by_test_id('studio-tree')
    ans=page.get_by_test_id('studio-answer')
    for _ in range(12):
     if await ans.count(): break
     await page.keyboard.press('s')
    await expect(ans).to_be_visible()
    await expect(tree).to_have_count(1)
    o=await page.locator('.studio-card').evaluate('e=>[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]')
    print(o, await ans.inner_text())
    info=await tree.evaluate('''e=>{const r=e.getBoundingClientRect();const c=e.closest(".studio-card").getBoundingClientRect();const s=e.querySelector("svg")||e;const sr=s.getBoundingClientRect();return {levels:e.dataset.levels,blocked:e.dataset.blocked,inside:sr.left>=c.left&&sr.right<=c.right+1&&sr.bottom<=c.bottom+1&&sr.top>=c.top,w:Math.round(sr.width),h:Math.round(sr.height),texts:e.querySelectorAll("text").length}}''')
    print(lesson,i,await num.inner_text(),info)
    await page.wait_for_function('()=>document.querySelector(".studio-card").getAnimations().every(a=>a.playState==="finished")')
    await page.screenshot(path=f'l{lesson}s{i}.png')
    if i<n: await page.keyboard.press('ArrowRight')
  await browser.close()
asyncio.run(main())
