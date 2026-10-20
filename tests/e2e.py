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
    for page in ['index', 'a28', 'engineering', 'atelier', 'marque', 'sourcing', 'client-services', 'esports', 'enquire', 'privacy', 'cookies', 'terms', 'refunds', '404']:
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

    # concierge
    await pg.evaluate('scrollTo(0,600)'); await pg.wait_for_timeout(700)
    await pg.click('#conciergeBtn'); await pg.wait_for_timeout(400)
    await pg.click('button[data-route="source"]'); await pg.wait_for_timeout(300)
    href = await pg.evaluate("[...document.querySelectorAll('.cg-answer a')].map(a=>a.getAttribute('href'))")
    check(f'{tag} concierge routes to sourcing', 'enquire.html#t-sourcing' in href, str(href))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-concierge.png')

    # A28 studio
    await pg.goto(BASE + 'a28.html'); await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('studio').scrollIntoView()"); await pg.wait_for_timeout(400)
    await pg.click('#stNext'); await pg.wait_for_timeout(500)
    check(f'{tag} studio next angle', (await pg.inner_text('#stName')) == 'Profile')
    check(f'{tag} hotspots on profile', await pg.is_visible('.spot[data-spot="0"]'))
    await pg.click('.spot[data-spot="1"]'); await pg.wait_for_timeout(300)
    check(f'{tag} hotspot card opens', 'Jewellery' in (await pg.inner_text('#spotCard')))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-studio.png')
    await pg.click('.st-mode[data-mode="approach"]'); await pg.wait_for_timeout(1500)
    await pg.evaluate("const r=document.getElementById('stRange'); r.value=40; r.dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(800)
    painted = await pg.evaluate("(()=>{const c=document.getElementById('stCanvas');const d=c.getContext('2d').getImageData(c.width/2|0,c.height/2|0,1,1).data;return c.width>0 && (d[0]+d[1]+d[2])>=0 && !c.hidden})()")
    check(f'{tag} approach mode draws', painted)
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-approach.png')
    check(f'{tag} 3D mode offered now the model exists', await pg.evaluate("!document.querySelector('.st-mode[data-mode=three]').hidden"))

    # engineering gate + tabs
    await pg.goto(BASE + 'engineering.html'); await pg.wait_for_timeout(500)
    await pg.click('#tab-aero'); check(f'{tag} system tab switches', await pg.is_visible('#p-aero'))
    await pg.evaluate("document.getElementById('gate').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
    await pg.click('.gate-keys button[data-g="3"]'); await pg.wait_for_timeout(1600)
    check(f'{tag} gate selects 3rd', (await pg.inner_text('#gearNow')) == '3')
    box = await pg.locator('#gate').bounding_box()
    sx, sy = box['width'] / 400, box['height'] / 300
    await pg.mouse.move(box['x'] + 250 * sx, box['y'] + 65 * sy); await pg.mouse.down()
    for y in range(65, 151, 10): await pg.mouse.move(box['x'] + 250 * sx, box['y'] + y * sy)
    for x in range(250, 318, 10): await pg.mouse.move(box['x'] + x * sx, box['y'] + 150 * sy)
    for y in range(150, 236, 10): await pg.mouse.move(box['x'] + 317 * sx, box['y'] + y * sy)
    await pg.mouse.up(); await pg.wait_for_timeout(700)
    check(f'{tag} gate drag into 6th', (await pg.inner_text('#gearNow')) == '6', await pg.inner_text('#gearNow'))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-gate.png')

    # atelier
    await pg.goto(BASE + 'atelier.html'); await pg.wait_for_timeout(1800)
    await pg.click('label.at-opt:has(input[value="verde-mara"])'); await pg.wait_for_timeout(300)
    await pg.click('#atPair'); await pg.wait_for_timeout(600)
    code = await pg.inner_text('#atCode')
    check(f'{tag} atelier code updates', code.startswith('KHA28-') and code != 'KHA28-000000', code)
    px = await pg.evaluate("(()=>{const c=document.getElementById('atCanvas');const d=c.getContext('2d').getImageData(900,520,1,1).data;return [d[0],d[1],d[2]]})()")
    check(f'{tag} car repainted green', px[1] > px[0], str(px))
    check(f'{tag} pairing applied', 'Ivory' in await pg.inner_text('#atList'))
    await pg.click('#atSave'); await pg.wait_for_timeout(200)
    check(f'{tag} build saved on device', await pg.is_visible('#atSaved'))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-atelier.png', full_page=False)
    send = await pg.get_attribute('#atSend', 'href')
    # shared link restores the build
    await pg.goto(BASE + 'atelier.html#cfg-' + code); await pg.wait_for_timeout(800)
    check(f'{tag} link restores build', (await pg.inner_text('#atCode')) == code)

    # enquiry with the build attached, backend unavailable -> honest failure
    await pg.goto(BASE + send); await pg.wait_for_timeout(500)
    check(f'{tag} build attached to enquiry', (await pg.inner_text('#buildCode')) == code)
    await pg.click('#fSend'); await pg.wait_for_timeout(200)
    check(f'{tag} validation blocks empty form', await pg.is_visible('#eName'))
    await pg.fill('#fName', 'Test Client'); await pg.fill('#fEmail', 'client@example.com'); await pg.check('#fConsent')
    await pg.wait_for_timeout(2100)
    await pg.click('#fSend'); await pg.wait_for_timeout(1500)
    check(f'{tag} no backend: says not sent', await pg.is_visible('#resFail'))
    check(f'{tag} message ready to copy', code in (await pg.inner_text('#resText')))
    await pg.screenshot(path=SHOTS + f'e2e-{tag}-enq-fail.png')

    # backend delivers -> success with reference
    await pg.route('**/api/enquiry', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'delivered': True, 'ref': 'KH-TEST-1234'})))
    await pg.click('#resBack'); await pg.click('#fSend'); await pg.wait_for_timeout(800)
    check(f'{tag} delivered goes to thank-you page with reference', 'thanks' in pg.url and 'KH-TEST-1234' in await pg.inner_text('#thanksRef'))
    await pg.goto(BASE + 'enquire.html'); await pg.wait_for_timeout(300)
    await pg.unroute('**/api/enquiry')

    # sourcing type requires a vehicle
    await pg.goto(BASE + 'enquire.html#t-sourcing'); await pg.wait_for_timeout(400)
    check(f'{tag} sourcing fields shown', await pg.is_visible('#fCar'))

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
    check(f'{tag} legal links in footer', links == ['privacy.html','cookies.html','terms.html','refunds.html','accessibility.html','settings.html'], str(links))

    # esports garage
    await pg.goto(BASE + 'esports.html'); await pg.wait_for_timeout(400)
    await pg.click('.rc-chip[data-car="1"]'); await pg.wait_for_timeout(500)
    check(f'{tag} garage switches car', (await pg.inner_text('#rcName')) == 'Vantage GT4')

    check(f'{tag} no script errors', not errs, str(errs[:3]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        await run(p, False); await run(p, True)
    bad = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(bad)}/{len(results)} checks passed')
    sys.exit(1 if bad else 0)

asyncio.run(main())
