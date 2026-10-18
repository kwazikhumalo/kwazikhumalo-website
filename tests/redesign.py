"""Checks for the drawing-office redesign: from-the-hand sequence, film, newsletter, dark mode,
back to top, mobile Enquire, Journal, thank-you page, favicons and structured data. Serve public/ on :8780."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'http://localhost:8780/'
MOCK = "window.supabase={createClient:function(){return{from:function(t){return{insert:function(r){window.__ins=(window.__ins||[]).concat([[t,r]]);return Promise.resolve({error:null})}}}}}};"
res = []
def check(n, ok, x=''): res.append(ok); print('PASS' if ok else 'FAIL', n, x)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dev in ['desk', 'phone']:
            ctx = await b.new_context(**(p.devices['iPhone 13'] if dev == 'phone' else {'viewport': {'width': 1440, 'height': 900}}))
            await ctx.route('**/vendor/supabase.js', lambda r: r.fulfill(body=MOCK, content_type='application/javascript'))
            pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + 'index.html'); await pg.wait_for_timeout(800)
            # from the hand: lines draw with scroll
            top = await pg.evaluate("document.getElementById('fromHand').offsetTop"); h = await pg.evaluate("document.getElementById('fromHand').offsetHeight-innerHeight")
            await pg.evaluate(f"scrollTo(0,{top})"); await pg.wait_for_timeout(300)
            o0 = await pg.evaluate("+getComputedStyle(document.querySelector('.ln-silhouette')).strokeDashoffset.replace('px','')")
            await pg.evaluate(f"scrollTo(0,{top}+{h}*0.5)"); await pg.wait_for_timeout(300)
            o1 = await pg.evaluate("+getComputedStyle(document.querySelector('.ln-silhouette')).strokeDashoffset.replace('px','')")
            check(f'{dev} lines draw as you scroll', o0 > 0.9 and o1 < 0.05, f'{o0}->{o1}')
            await pg.evaluate(f"scrollTo(0,{top}+{h}*0.98)"); await pg.wait_for_timeout(300)
            check(f'{dev} render appears at the end', float(await pg.evaluate("getComputedStyle(document.querySelector('.fh-render')).opacity")) > 0.95)
            # film loads only on request
            check(f'{dev} film not loaded until asked', await pg.evaluate("!document.getElementById('cineVideo').getAttribute('src')"))
            await pg.evaluate("document.getElementById('cinePlay').scrollIntoView()"); await pg.click('#cinePlay'); await pg.wait_for_timeout(600)
            check(f'{dev} film starts with controls', await pg.evaluate("!!document.getElementById('cineVideo').src && document.getElementById('cineVideo').controls"))
            # newsletter (footer form, every page)
            await ctx.route('**/rest/v1/subscribers', lambda r: (pg.evaluate("1"), r.fulfill(status=201, body=''))[1] if False else r.fulfill(status=201, body=''))
            sent = []
            pg.on('request', lambda r: sent.append(r.post_data) if r.url.endswith('/rest/v1/subscribers') else None)
            await pg.evaluate("document.getElementById('nlForm').scrollIntoView()")
            await pg.click('#nlForm button[type=submit]')
            check(f'{dev} newsletter asks for email', 'valid email' in await pg.inner_text('#nlMsg'))
            await pg.fill('#nlEmail', 'fan@example.com'); await pg.wait_for_timeout(2100); await pg.click('#nlForm button[type=submit]')
            check(f'{dev} newsletter asks for consent', 'tick' in await pg.inner_text('#nlMsg'))
            await pg.check('#nlConsent'); await pg.click('#nlForm button[type=submit]'); await pg.wait_for_timeout(600)
            body = json.loads(sent[0]) if sent else {}
            check(f'{dev} newsletter stores email with consent', body.get('email') == 'fan@example.com' and body.get('consent') is True, str(body))
            check(f'{dev} newsletter thanks', 'Thank you' in await pg.inner_text('#nlMsg'))
            # back to top
            await pg.evaluate('scrollTo(0, 4000)'); await pg.wait_for_timeout(300)
            check(f'{dev} back-to-top appears', await pg.is_visible('#toTop'))
            if dev == 'phone': check('phone sticky Enquire button', await pg.is_visible('#mcta'))
            await pg.click('#toTop'); await pg.wait_for_timeout(1200)
            check(f'{dev} back-to-top works', await pg.evaluate('scrollY') < 50)
            # dark mode persists
            await pg.click('#themeBtn'); await pg.goto(BASE + 'journal.html'); await pg.wait_for_timeout(300)
            check(f'{dev} dark mode remembered', await pg.evaluate("document.documentElement.dataset.theme") == 'dark' and await pg.get_attribute('#themeBtn', 'aria-pressed') == 'true')
            bg = await pg.evaluate("getComputedStyle(document.querySelector('.tone-paper')).backgroundColor")
            check(f'{dev} dark mode darkens light rooms', bg == 'rgb(27, 28, 26)', bg)
            await pg.click('#themeBtn')
            # journal
            n = await pg.locator('.j-card').count(); check(f'{dev} journal lists posts', n == 5, str(n))
            await pg.click('.j-card a >> nth=0'); await pg.wait_for_url('**/journal-*.html'); await pg.wait_for_timeout(400)
            check(f'{dev} journal post has breadcrumbs', await pg.is_visible('.crumbs') and 'journal' in (await pg.inner_text('.crumbs')).lower())
            # thanks page
            await pg.goto(BASE + 'thanks.html#ref-KH-ABC-123'); await pg.wait_for_timeout(200)
            check(f'{dev} thank-you page shows reference', 'KH-ABC-123' in await pg.inner_text('#thanksRef'))
            check(f'{dev} no horizontal overflow', not await pg.evaluate('document.documentElement.scrollWidth > innerWidth'))
            check(f'{dev} no script errors', not errs, str(errs))
            await ctx.close()
        pg = await (await b.new_context()).new_page()
        await pg.goto(BASE + 'index.html')
        lds = await pg.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>JSON.parse(s.textContent)['@type'])")
        check('home structured data', 'AutomotiveBusiness' in lds, str(lds))
        icons = await pg.evaluate("[...document.querySelectorAll('link[rel*=icon],link[rel=manifest]')].map(l=>l.getAttribute('href'))")
        for i in icons:
            r = await pg.request.get(BASE + i); check(f'icon {i} served', r.ok)
        for u in ['robots.txt', 'sitemap.xml', 'llms.txt', 'site.webmanifest', 'assets/brand/og-khumalo.jpg']:
            r = await pg.request.get(BASE + u); check(f'{u} served', r.ok)
        await b.close()
    print(f'\n{sum(res)}/{len(res)} redesign checks passed')
asyncio.run(main())
