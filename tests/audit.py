"""Compliance audit: accessibility (axe-core, WCAG 2.1 AA), third-party requests, cookies,
storage and embeds on every page. Serve public/ first, e.g. on :8781.
usage: python3 tests/audit.py [port]"""
import asyncio, json, sys, urllib.parse
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else '8781'
BASE = f'http://localhost:{PORT}/'
AXE = open('/home/claude/vendor/node_modules/axe-core/axe.min.js').read()
PAGES = ['index', 'a28', 'engineering', 'atelier', 'marque', 'sourcing', 'client-services', 'esports', 'enquire', 'privacy', 'cookies', 'terms', 'refunds', 'signin', 'portal', 'journal', 'settings', 'events', 'journal-drawn-by-hand', 'journal-a28', 'journal-sourcing', 'journal-esports', 'journal-new-site', 'accessibility', 'thanks', 'app', 'offline', '404']

async def main():
    report = {'axe': {}, 'third_party': set(), 'cookies': [], 'embeds': {}, 'imgs_no_alt': {}}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dev in ['desk', 'phone']:
            ctx = await b.new_context(**(p.devices['iPhone 13'] if dev == 'phone' else {'viewport': {'width': 1440, 'height': 900}}))
            pg = await ctx.new_page()
            pg.on('request', lambda r: report['third_party'].add(urllib.parse.urlparse(r.url).netloc) if not r.url.startswith(BASE) and not r.url.startswith(('data:', 'blob:')) else None)
            for page in PAGES:
                await pg.goto(BASE + page + '.html'); await pg.wait_for_timeout(700)
                h = await pg.evaluate('document.documentElement.scrollHeight')
                for y in range(0, h, 700): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(40)
                await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(1300)
                await pg.add_script_tag(content=AXE)
                res = await pg.evaluate("""axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,n:v.nodes.length,nodes:v.nodes.slice(0,4).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(1,2).join(''))})))""")
                for v in res:
                    report['axe'].setdefault(f'{page}:{v["id"]}', v)
                report['embeds'][page] = await pg.evaluate("[...document.querySelectorAll('iframe,embed,object')].length")
                noalt = await pg.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>(i.getAttribute('src')||'').slice(0,50))")
                if noalt: report['imgs_no_alt'][page] = noalt
            report['cookies'] += await ctx.cookies()
            await ctx.close()
        await b.close()
    print('THIRD-PARTY HOSTS:', sorted(report['third_party']) or 'none')
    print('COOKIES:', report['cookies'] or 'none')
    print('EMBEDS:', {k: v for k, v in report['embeds'].items() if v} or 'none')
    print('IMAGES WITHOUT ALT:', report['imgs_no_alt'] or 'none')
    print('AXE VIOLATIONS:', len(report['axe']))
    for k, v in sorted(report['axe'].items()):
        print(f"- [{v['impact']}] {k} ({v['n']}): {v['help']}")
        for n in v['nodes']: print('     ', n[:200])

asyncio.run(main())
