import asyncio,json
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
BASE='http://localhost:8080'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':1280,'height':1800}); page=await ctx.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',e))
  requests=[]; fail=False; immediate=False
  async def auth_mock(route):
   req=route.request
   if req.method=='GET':
    if immediate: data={'redirect_url':BASE+'/?oauth_check=already'}
    else: data={'authorization_id':'check','client':{'name':'ChatGPT (provkoppling)','client_id':'test-client'},'scope':'openid email profile','redirect_uri':BASE+'/?oauth_check=returned'}
    await route.fulfill(status=200,json=data)
   else:
    requests.append(req.url.split('/auth/v1/')[-1])
    if fail: await route.fulfill(status=400,json={'message':'fixture decision failure'})
    else: await route.fulfill(status=200,json={'redirect_url':BASE+'/?oauth_check=returned'})
  await page.route('**/auth/v1/oauth/authorizations/**',auth_mock)
  try:
   await page.goto(BASE+'/.lovable/oauth/consent?authorization_id=check',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Godkänn anslutning',exact=True)).to_be_visible()
   await expect(page.get_by_text('Inga elev-e-postadresser, fritextsvar eller läraranteckningar delas.',exact=False)).to_be_visible()
   await page.screenshot(path='/tmp/browser/chatgpt-results/consent.png')
   fail=True
   await page.get_by_role('button',name='Godkänn anslutning',exact=True).click()
   await expect(page.get_by_role('alert')).to_contain_text('Beslutet kunde inte skickas')
   await expect(page.get_by_role('button',name='Godkänn anslutning',exact=True)).to_be_enabled()
   fail=False
   await page.get_by_role('button',name='Godkänn anslutning',exact=True).click()
   await expect(page).to_have_url(BASE+'/?oauth_check=returned')
   print('Godkännande och misslyckat beslut: OK')
   await page.goto(BASE+'/.lovable/oauth/consent?authorization_id=check-deny',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Avböj anslutning',exact=True)).to_be_visible()
   fail=True
   await page.get_by_role('button',name='Avböj anslutning',exact=True).click()
   await expect(page.get_by_role('alert')).to_contain_text('Beslutet kunde inte skickas')
   fail=False
   await page.get_by_role('button',name='Avböj anslutning',exact=True).click()
   await expect(page).to_have_url(BASE+'/?oauth_check=returned')
   print('Avböjande och misslyckat beslut: OK',requests)
   immediate=True
   await page.goto(BASE+'/.lovable/oauth/consent?authorization_id=already',wait_until='domcontentloaded')
   await expect(page).to_have_url(BASE+'/?oauth_check=already')
   print('Redan godkänd klient: OK')
   await page.unroute('**/auth/v1/oauth/authorizations/**')
   async def student_roles(route): await route.fulfill(status=200,json=[])
   await page.route('**/rest/v1/user_roles?**',student_roles)
   await page.goto(BASE+'/.lovable/oauth/consent?authorization_id=student',wait_until='domcontentloaded')
   await expect(page.get_by_role('alert')).to_contain_text('bara tillgänglig för godkända lärare')
   await expect(page.get_by_role('button',name='Godkänn anslutning',exact=True)).to_have_count(0)
   print('Elevgräns (simulerad roll): OK')
   await page.unroute('**/rest/v1/user_roles?**')
   await page.goto(BASE+'/admin',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='ChatGPT – spelresultat',exact=False)).to_be_visible()
   await page.get_by_role('button',name='ChatGPT – spelresultat',exact=False).click()
   await expect(page.get_by_text('Skrivskyddad koppling för godkända lärare',exact=True)).to_be_visible()
   print('Lärarpanel: OK')
  except Exception:
   print(await page.locator('body').aria_snapshot()); await page.screenshot(path='/tmp/browser/chatgpt-results/failure.png'); raise
  finally: await browser.close()
asyncio.run(main())
