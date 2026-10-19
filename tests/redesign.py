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
            # film loads only on request
            check(f'{dev} film not loaded until asked', await pg.evaluate("!document.getElementById('cineVideo').getAttribute('src')"))
            await pg.evaluate("document.getElementById('cinePlay').scrollIntoView()"); await pg.click('#cinePlay'); await pg.wait_for_timeout(600)
            check(f'{dev} film starts with controls', await pg.evaluate("!!document.getElementById('cineVideo').src && document.getElementById('cineVideo').controls"))
            check(f'{dev} no pencil sketches or tracing left', await pg.evaluate("!document.querySelector('#fromHand,.fh,.rail-sketch,img[src*=sketch]')"))
            check(f'{dev} 3D walk-around shown', await pg.evaluate("!document.getElementById('walk').hidden"))
            check(f'{dev} values are global', await pg.evaluate("!/Africanism/.test(document.body.innerText) && /Heritage/.test(document.body.innerText)"))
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
        for u in ['robots.txt', 'sitemap.xml', 'llms.txt', 'site.webmanifest', 'assets/brand/og-khumalo.jpg', 'sw.js', 'offline.html', 'app.html', '.well-known/security.txt', 'assets/models/a28.glb']:
            r = await pg.request.get(BASE + u); check(f'{u} served', r.ok)
        sp = await (await b.new_context(service_workers='block')).new_page()
        await sp.goto(BASE + 'index.html?splash=1'); await sp.wait_for_timeout(1800)
        check('app welcome screen shows on launch', await sp.evaluate("getComputedStyle(document.getElementById('splash')).display") == 'grid' and 'Welcome to' in await sp.inner_text('#splash'))
        await sp.wait_for_timeout(2600)
        check('app welcome screen clears itself', await sp.evaluate("getComputedStyle(document.getElementById('splash')).display") == 'none')
        await sp.goto(BASE + 'a28.html?splash=1'); await sp.wait_for_timeout(300)
        check('welcome screen only once per launch', not await sp.evaluate("document.documentElement.classList.contains('app-launch')"))
        cdp = await pg.context.new_cdp_session(pg)
        await pg.wait_for_timeout(2500)
        inst = await cdp.send('Page.getInstallabilityErrors')
        check('installable as an app (Android/Chrome)', not inst['installabilityErrors'], str(inst))
        check('service worker active', await pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))"))
        ios = await pg.evaluate("[...document.querySelectorAll('meta[name^=apple-mobile-web-app],link[rel=apple-touch-icon]')].length")
        check('iPhone home-screen tags present', ios >= 4, str(ios))
        # Notifications: the app page offers them, the worker can show them, nothing breaks
        errs = []; np_ = await (await b.new_context(service_workers='block')).new_page()
        np_.on('pageerror', lambda e: errs.append(str(e)))
        await np_.goto(BASE + 'app.html#notify'); await np_.wait_for_timeout(800)
        check('notifications section on the app page', await np_.is_visible('#notifyBox') and await np_.locator('input[name=notifyTopic]').count() == 4)
        check('notify script loads without errors', not errs and await np_.evaluate("!!(window.KH&&KH.notify)"), str(errs))
        sw = (await (await pg.request.get(BASE + 'sw.js')).text())
        check('service worker handles push and taps', "'push'" in sw and "'notificationclick'" in sw)
        r = await pg.request.get(BASE + 'assets/brand/badge-96.png'); check('notification badge served', r.ok)
        await np_.goto(BASE + 'events.html'); await np_.wait_for_timeout(700)
        n_all = await np_.locator('.ev:not([hidden])').count()
        await np_.click('button[data-f=intl]'); await np_.wait_for_timeout(100)
        n_intl = await np_.locator('.ev:not([hidden])').count()
        check('events page lists and filters events', n_all >= 10 and 0 < n_intl < n_all, f'{n_all}/{n_intl}')
        check('events page has notification switches', await np_.locator('#notifyBox input[name=notifyTopic]').count() == 4)
        lds = await np_.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>JSON.parse(s.textContent)['@type'])")
        check('events marked up for search (schema.org Event)', lds.count('Event') >= 8, str(lds.count('Event')))
        ics = await pg.request.get(BASE + 'events/goodwood-fos-2027.ics'); txt = await ics.text()
        check('add-to-calendar file is valid', ics.ok and 'BEGIN:VEVENT' in txt and 'DTSTART;VALUE=DATE:20270715' in txt)
        ej = await (await pg.request.get(BASE + 'events.json')).json()
        check('events.json published for the reminder job', len(ej['events']) >= 10)
        r = await pg.request.get(BASE + 'assets/brand/apple-touch-icon-167.png'); check('iPhone glass icons served', r.ok)
        await np_.goto(BASE + 'portal.html'); await np_.wait_for_timeout(500)
        check('portal notify card hidden until signed in', await np_.evaluate("document.getElementById('pNotify').hidden && document.getElementById('pSend').hidden"))
        await b.close()
    print(f'\n{sum(res)}/{len(res)} redesign checks passed')
asyncio.run(main())
