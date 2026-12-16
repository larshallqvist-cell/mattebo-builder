import asyncio,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
D=Path(__file__).parent
expect.set_options(timeout=15000)
ROSTER=[{'id':f'picker-check-{i}','full_name':name} for i,name in enumerate(['Anna Test','Bo Test','Cecilia Test','David Test'])]
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':1280,'height':1800})
  async def profiles(r):
   if 'class_grade=eq.' in r.request.url: await r.fulfill(json=ROSTER)
   else: await r.continue_()
  await ctx.route('**/rest/v1/profiles?*',profiles)
  await ctx.route('**/rest/v1/rpc/admin_student_directory',lambda r:r.fulfill(json=[{'user_id':s['id']} for s in ROSTER]))
  page=await ctx.new_page(); errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:m.type=='error' and print('CONSOLE ERROR:',m.text))
  try:
   await page.goto('http://localhost:8080/studio?grade=6&chapter=2&section=3&lesson=1',wait_until='domcontentloaded')
   toggle=page.get_by_role('button',name='Glasspinne-snurr',exact=True)
   picker=page.get_by_role('region',name='Glasspinneburken',exact=True)
   await expect(toggle).to_be_visible()
   if await toggle.get_attribute('aria-pressed')=='false': await toggle.click()
   await expect(page.get_by_test_id('studio-drawn-name')).to_have_text('Vems tur?')
   draw=picker.get_by_role('button',name='Slumpa elev (E)',exact=True)
   await draw.click()
   await expect(picker.get_by_role('button',name='Drar en glasspinne…',exact=True)).to_be_disabled()
   await expect(draw).to_be_enabled()
   winner=await page.get_by_test_id('studio-drawn-name').inner_text()
   await page.get_by_role('button',name='Nästa →',exact=True).click()
   await expect(page.locator('.studio-number')).to_contain_text('2 av')
   await expect(page.get_by_test_id('studio-drawn-name')).to_have_text(winner)
   await page.keyboard.press('e')
   await expect(picker.get_by_role('button',name='Drar en glasspinne…',exact=True)).to_be_disabled()
   await expect(draw).to_be_enabled()
   await expect(picker.get_by_role('status')).to_have_text('4 närvarande · 2 kvar i burken')
   print('PASS: drag med knapp och E, samma burk efter bildbyte')
   await toggle.click();await expect(picker).to_have_count(0)
   await page.get_by_role('button',name='Nästa →',exact=True).click()
   await toggle.click();await expect(picker).to_be_visible()
   await page.screenshot(path=str(D/'studio.png'))
   print('PASS: snurr går att visa igen direkt på nästa bild')
   n=0
   for section in range(3,8):
    for lesson in [1,3]:
     await page.goto(f'http://localhost:8080/studio?grade=6&chapter=2&section={section}&lesson={lesson}',wait_until='domcontentloaded')
     await expect(toggle).to_be_visible();await expect(picker).to_be_visible()
     number=page.locator('.studio-number')
     await expect(number).to_contain_text('1 av')
     total=int(re.search(r'av (\d+)',await number.inner_text(),re.I).group(1))
     for i in range(1,total+1):
      await expect(number).to_contain_text(f'{i} av {total}')
      await expect(toggle).to_be_visible();await expect(draw).to_be_enabled()
      n+=1
      if i<total: await page.get_by_role('button',name='Nästa →',exact=True).click()
   print(f'PASS: glasspinne-snurr synlig på alla {n} bilder i 2.3–2.7')
   await page.set_viewport_size({'width':885,'height':683})
   await expect(toggle).to_be_visible();await expect(draw).to_be_visible()
   await page.screenshot(path=str(D/'small.png'))
   print('PASS: synlig i din skärmstorlek')
   await ctx.route('**/rest/v1/class_presentations?*',lambda r:r.fulfill(json={'url':'','file_path':'picker-check.html','file_name':'Testgenomgang.html'}))
   await ctx.route('**/rest/v1/section_presentations?*',lambda r:r.fulfill(json=[]))
   html='''<!doctype html><html><body><h1>Testbild 1</h1><script>let n=1;document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')document.querySelector('h1').textContent='Testbild '+(++n)})</script></body></html>'''
   await ctx.route('**/storage/v1/object/**/class-presentations/picker-check.html',lambda r:r.fulfill(body=html,content_type='text/html'))
   await page.goto('http://localhost:8080/ak6',wait_until='domcontentloaded')
   button=page.get_by_role('button',name='Matte Åk',exact=True)
   await expect(button).to_be_visible()
   async with page.expect_popup() as opened: await button.click()
   popup=await opened.value
   frame=popup.frame_locator('iframe')
   await expect(frame.get_by_role('heading',name='Testbild 1',exact=True)).to_be_visible()
   oldtoggle=popup.get_by_role('button',name='Glasspinne-snurr',exact=True)
   await expect(oldtoggle).to_be_visible()
   await frame.get_by_role('button',name='Nästa bild',exact=True).click()
   await expect(frame.get_by_role('heading',name='Testbild 2',exact=True)).to_be_visible()
   await oldtoggle.click()
   dialog=popup.get_by_role('dialog',name='Glasspinneburken · Åk 6',exact=True)
   await expect(dialog).to_be_visible()
   await expect(dialog.get_by_role('button',name='Slumpa elev',exact=True)).to_be_enabled()
   await dialog.get_by_role('button',name='Slumpa elev',exact=True).click()
   await expect(dialog.get_by_role('button',name='Drar en glasspinne…',exact=True)).to_be_disabled()
   await expect(dialog.get_by_role('button',name='Slumpa elev',exact=True)).to_be_enabled()
   await popup.screenshot(path=str(D/'older.png'))
   print('PASS: äldre genomgång har snurr på nästa bild och kan lotta')
   assert not errors,errors
  except Exception:
   print(await page.locator('body').aria_snapshot())
   if 'popup' in locals(): print(await popup.locator('body').aria_snapshot())
   await page.screenshot(path=str(D/'failure.png'));raise
  await browser.close()
asyncio.run(main())
