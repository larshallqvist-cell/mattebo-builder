import asyncio
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True); ctx=await signed_in_context(browser,viewport={'width':1280,'height':1800}); page=await ctx.new_page()
  await ctx.add_init_script('''const tools=new Map(); Object.defineProperty(document,'modelContext',{configurable:true,value:{registerTool(tool,options){tools.set(tool.name,tool);options?.signal?.addEventListener('abort',()=>tools.delete(tool.name))},unregisterTool(name){tools.delete(name)},getTools(){return [...tools.values()]}}});''')
  try:
   await page.goto('http://localhost:8080/admin',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Elevkort',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Elevkort',exact=True).click()
   await expect(page.get_by_role('combobox',name='Välj elev',exact=True)).to_be_visible()
   await expect(page.get_by_role('button',name='Uppdatera elevkort',exact=True)).to_be_enabled()
   await page.wait_for_function("()=>document.modelContext.getTools().some(t=>t.name==='read_visible_tabelltest_results')")
   result=await page.evaluate('''async()=>{const t=document.modelContext.getTools().find(t=>t.name==='read_visible_tabelltest_results');const value=await t.execute({}, {signal:new AbortController().signal}); return {name:t.name,hasEmail:JSON.stringify(value).includes('@'),hasContent:JSON.stringify(value).length>0}}''')
   assert result['name']=='read_visible_tabelltest_results' and not result['hasEmail'] and result['hasContent']
   print('Synligt elevkort, browserverktyg utan e-post: OK')
   await page.get_by_role('button',name='Elevkort',exact=True).click()
   await page.wait_for_function("()=>document.modelContext.getTools().length===0")
   print('Browserverktyg avregistreras när elevkortet stängs: OK')
  except Exception:
   print(await page.locator('body').aria_snapshot());raise
  finally: await browser.close()
asyncio.run(main())
