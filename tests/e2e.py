"""End-to-end checks in a real browser. Serve public/ on :8780 first, then: python3 tests/e2e.py"""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = 'http://localhost:8780/'
SHOTS = '/home/claude/sheets/'
results = []

def check(name, ok, detail=''):
    results.append((name, bool(ok), detail)); print(('PASS' if ok else 'FAIL'), name, detail)

async def run(p, phone):
    tag = 'phone' if phone else 'desk'
    ctx = await p.chromium.launch()
    c = await ctx.new_context(**(p.devices['iPhone 13'] if phone else {'viewport': {'width': 1440, 'height': 900}}), color_scheme='dark', service_workers='block')
    pg = await c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))

    # every page loads without script errors or sideways scroll
    for page in ['index', 'marque', 'first-car', 'credits', 'client-services', 'journal', 'journal-drawn-by-hand', 'journal-new-site', 'enquire', 'settings', 'app', 'privacy', 'cookies', 'terms', 'refunds', 'accessibility', '404']:
        await pg.goto(BASE + page + '.html'); await pg.wait_for_timeout(500)
        ov = await pg.evaluate('document.documentElement.scrollWidth - innerWidth')
        broken = await pg.evaluate("[...document.images].filter(i=>i.complete && i.getAttribute('loading')!=='lazy' && i.naturalWidth===0 && !i.closest('[hidden]')).map(i=>i.src)")
        check(f'{tag} {page}: no overflow', ov <= 0, str(ov))
        check(f'{tag} {page}: images load', not broken, str(broken[:2]))

    # menu
    await pg.goto(BASE + 'index.html'); await pg.wait_for_timeout(400)
    await pg.click('#menuOpen'); await pg.wait_for_timeout(900)
    check(f'{tag} menu opens', await pg.evaluate("document.getElementById('menu').classList.contains('open')"))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-menu.png')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    check(f'{tag} menu closes on Escape', not await pg.evaluate("document.getElementById('menu').classList.contains('open')"))

    # no car imagery and no crest anywhere (cleanup pass, Nov 2026)
    for page in ['index', 'marque', 'first-car', 'credits', 'client-services', 'journal', 'enquire']:
        await pg.goto(BASE + page + '.html'); await pg.wait_for_timeout(300)
        srcs = await pg.evaluate("[...document.images].map(i=>i.getAttribute('src'))+[...document.querySelectorAll('video')].map(v=>v.getAttribute('src')||'')")
        check(f'{tag} {page}: no car renders, film or crest', not [x for x in srcs if x and ('a28' in x or 'film' in x or 'crest' in x or 'esports' in x)], str(srcs))
    check(f'{tag} no concierge', await pg.locator('#conciergeBtn').count() == 0)

    # enquiry, backend unavailable -> honest failure
    await pg.goto(BASE + 'enquire.html#t-restoration'); await pg.wait_for_timeout(500)
    check(f'{tag} enquiry type from link', await pg.is_checked('input[name=type][value=restoration]'))
    types = await pg.evaluate("[...document.querySelectorAll('input[name=type]')].map(i=>i.value)")
    check(f'{tag} enquiry types (no sourcing or atelier build)', types == ['commission', 'viewing', 'restoration', 'general'], str(types))
    await pg.click('#fSend'); await pg.wait_for_timeout(200)
    check(f'{tag} validation blocks empty form', await pg.is_visible('#eName'))
    await pg.fill('#fName', 'Test Client'); await pg.fill('#fEmail', 'client@example.com'); await pg.check('#fConsent')
    await pg.wait_for_timeout(2100)
    await pg.click('#fSend'); await pg.wait_for_timeout(1500)
    check(f'{tag} no backend: says not sent', await pg.is_visible('#resFail'))
    check(f'{tag} message ready to copy', 'Restoration' in (await pg.inner_text('#resText')))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-enq-fail.png')

    # backend delivers -> success with reference
    await pg.route('**/api/enquiry', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'delivered': True, 'ref': 'KH-TEST-1234'})))
    await pg.click('#resBack'); await pg.click('#fSend'); await pg.wait_for_timeout(800)
    check(f'{tag} delivered goes to thank-you page with reference', 'thanks' in pg.url and 'KH-TEST-1234' in await pg.inner_text('#thanksRef'))
    await pg.goto(BASE + 'enquire.html'); await pg.wait_for_timeout(300)
    await pg.unroute('**/api/enquiry')

    # an old sourcing link still opens a working form
    await pg.goto(BASE + 'enquire.html#t-sourcing'); await pg.wait_for_timeout(400)
    check(f'{tag} old sourcing link falls back to the default type', await pg.is_checked('input[name=type][value=commission]'))

    # keyboard-only enquiry: tab through, fill, tick consent with Space, submit with Enter
    await pg.goto('about:blank'); await pg.goto(BASE + 'enquire.html#t-general'); await pg.wait_for_timeout(500)
    await pg.focus('#fName'); await pg.keyboard.type('Keyboard User')
    await pg.keyboard.press('Tab'); await pg.keyboard.type('kb@example.com')
    for _ in range(12):
        await pg.keyboard.press('Tab')
        if await pg.evaluate("document.activeElement.id") == 'fConsent': break
    await pg.keyboard.press('Space')
    check(f'{tag} consent reachable by keyboard', await pg.is_checked('#fConsent'))
    await pg.route('**/api/enquiry', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'delivered': True, 'ref': 'KH-KB'})))
    await pg.wait_for_timeout(2100); await pg.focus('#fSend'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(800)
    check(f'{tag} form submits by keyboard', 'thanks' in pg.url)
    await pg.unroute('**/api/enquiry')

    # legal links in footer
    links = await pg.evaluate("[...document.querySelectorAll('.foot-legal a')].map(a=>a.getAttribute('href'))")
    check(f'{tag} legal links in footer', links == ['privacy.html','cookies.html','terms.html','refunds.html','accessibility.html','credits.html','settings.html'], str(links))

    check(f'{tag} no script errors', not errs, str(errs[:3]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        await run(p, False); await run(p, True)
    bad = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(bad)}/{len(results)} checks passed')
    sys.exit(1 if bad else 0)

asyncio.run(main())
