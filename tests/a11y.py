"""Accessibility (axe-core, WCAG 2.1 AA) and privacy scan of every page. Serve public/ on :8780 first."""
import asyncio, json, sys, collections
from urllib.parse import urlparse
from playwright.async_api import async_playwright
AXE = open('/home/claude/vendor/node_modules/axe-core/axe.min.js').read()
PAGES = ['index','marque','first-car','credits','client-services','journal','journal-drawn-by-hand','journal-new-site','enquire','privacy','cookies','terms','refunds','accessibility','404','app','settings']
async def main():
    found = collections.defaultdict(list); hosts = set(); cookies = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dev in ['desk', 'phone']:
            c = await b.new_context(**(p.devices['iPhone 13'] if dev == 'phone' else {'viewport': {'width': 1440, 'height': 900}}))
            pg = await c.new_page()
            pg.on('request', lambda r: hosts.add(urlparse(r.url).netloc))
            for name in PAGES:
                await pg.goto(f'http://localhost:8780/{name}.html'); await pg.wait_for_timeout(900)
                # scroll so reveal states settle and late content renders
                h = await pg.evaluate('document.documentElement.scrollHeight')
                for y in range(0, h, 700): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(40)
                await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(1200)
                await pg.add_script_tag(content=AXE)
                res = await pg.evaluate("""axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']},resultTypes:['violations']}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.slice(0,4).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(1,2).join(''))})))""")
                for v in res: found[(v['id'], v['help'])].append((dev, name, v['nodes']))
            cookies += await c.cookies()
            await c.close()
        await b.close()
    print('External hosts contacted:', sorted(h for h in hosts if not h.startswith('localhost')) or 'none')
    print('Cookies set:', cookies or 'none')
    if not found: print('axe: no violations'); return 0
    for (vid, help_), occ in found.items():
        print(f'\n[{vid}] {help_}  ({len(occ)} page views)')
        for dev, name, nodes in occ[:4]: print('  ', dev, name, nodes[:2])
    return 1
sys.exit(asyncio.run(main()))
