#!/usr/bin/env python3
"""Khumalo site builder.

Assembles every page in src/pages/ with the shared head, header, menu,
concierge and footer from src/partials/, and writes the finished site to
public/. No dependencies beyond Python 3.

    python3 build.py            # build public/
    python3 build.py --preview  # also build preview/ (single-file pages, assets inlined)

Each page starts with a JSON comment, e.g.
<!--{"title":"Project A28","desc":"...","path":"/a28","nav":"a28","scripts":["data","a28"]}-->
"""
import json, re, sys, base64, pathlib, html

ROOT = pathlib.Path(__file__).parent
SRC, PUB = ROOT / 'src', ROOT / 'public'
SITE = 'https://khumalo.co'

# Business details shown on the Terms page and in the footer.
# Leave a value empty ('') until it is confirmed; empty rows are not published.
BUSINESS = {
    'Trading name': 'Khumalo',
    'Registered name': 'Khumalo Automobiles Pty Ltd',
    'Legal status': 'Private company, South Africa',
    'Registration number': '2025/568081/07',
    'VAT number': '',                     # only if VAT-registered
    'Directors': 'Sthembumusa Kwazi Khumalo',
    'Physical address': '',               # street address in Cape Town
    'Address for legal notices': '',      # usually the registered address
    'Telephone': '',
    'Email': 'khumaloautomobiles@outlook.com',
    'Website': 'https://khumalo.co',
    'Information Officer': 'Kwazi Khumalo, Founder and CEO',
}
UPDATED = '18 October 2026'

NAV = [  # key, label, caption, href, menu image
    ('a28', 'Project A28', 'The flagship', 'a28.html', 'assets/a28/a28-front.webp'),
    ('engineering', 'Engineering', 'Mechanical purity', 'engineering.html', 'assets/a28/still-lights.jpg'),
    ('atelier', 'The Atelier', 'Design your car', 'atelier.html', 'assets/a28/a28-side.webp'),
    ('sourcing', 'Vehicle Sourcing', 'Found for clients', 'sourcing.html', 'assets/backgrounds/bg-wall.webp'),
    ('client-services', 'Client Services', 'Presentations · restoration', 'client-services.html', 'assets/a28/still-crest.jpg'),
    ('marque', 'The Marque', 'Who we are', 'marque.html', 'assets/brand/khumalo-crest.webp'),
    ('esports', 'Khumalo eSports', 'The team', 'esports.html', 'assets/esports/kart.webp'),
    ('journal', 'The Journal', 'Notes from the studio', 'journal.html', 'assets/a28/still-profile.jpg'),
    ('events', 'Events', 'Concours, runs, racing', 'events.html', 'assets/a28/still-flank.jpg'),
    ('enquire', 'Private Enquiry', 'Begin a conversation', 'enquire.html', 'assets/a28/still-stance.jpg'),
]

# ---------- Events calendar (data/events.json) ----------
import datetime
CATS = {'intl': 'International', 'local': 'South Africa', 'motorsport': 'Local motorsport'}
COUNTRY = {'ZA': 'South Africa', 'CH': 'Switzerland', 'FR': 'France', 'US': 'United States', 'IT': 'Italy', 'GB': 'United Kingdom'}
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

def load_events():
    evs = json.loads((ROOT / 'data' / 'events.json').read_text())['events']
    today = datetime.date.today().isoformat()
    def last(e):
        if e.get('tbc'):  # whole month
            y, m = int(e['start'][:4]), int(e['start'][5:7])
            return (datetime.date(y + m // 12, m % 12 + 1, 1) - datetime.timedelta(days=1)).isoformat()
        return e.get('end') or e['start']
    for e in evs: e['last'] = last(e)
    return sorted([e for e in evs if e['last'] >= today], key=lambda e: e['start'])

def when(e):
    a = datetime.date.fromisoformat(e['start'])
    if e.get('tbc'): return f'{MONTHS[a.month - 1]} {a.year} · date to be confirmed'
    b = datetime.date.fromisoformat(e.get('end') or e['start'])
    if a == b: return f'{a.day} {MONTHS[a.month - 1]} {a.year}'
    if (a.year, a.month) == (b.year, b.month): return f'{a.day}–{b.day} {MONTHS[a.month - 1]} {a.year}'
    return f'{a.day} {MONTHS[a.month - 1]} – {b.day} {MONTHS[b.month - 1]} {b.year}'

def events_html(evs):
    out = []
    for e in evs:
        cats = ' '.join(e['cat'])
        chips = ''.join(f'<span class="chip ev-{c}">{CATS[c]}</span>' for c in e['cat'])
        a = datetime.date.fromisoformat(e['start'])
        ics = '' if e.get('tbc') else f'<a class="link-arrow" href="events/{e["id"]}.ics" target="_blank" rel="noopener">Add to calendar</a>'
        out.append(f'<li class="ev" data-cat="{cats}" data-last="{e["last"]}"><div class="ev-date" aria-hidden="true"><span class="num">{a.day if not e.get("tbc") else "—"}</span><span class="label">{MONTHS[a.month - 1][:3]} {a.year}</span></div>'
                   f'<div class="ev-main"><div class="ev-chips">{chips}</div><h2 class="d-3">{html.escape(e["title"])}</h2>'
                   f'<p class="label"><time datetime="{e["start"]}">{when(e)}</time> · {html.escape(e["place"])}{", " + COUNTRY[e["country"]] if e["country"] != "ZA" else ""}</p>'
                   f'<p class="copy">{html.escape(e["blurb"])}</p><div class="ev-act"><a class="link-arrow" href="{html.escape(e["url"])}" rel="noopener">Organiser’s page</a>{ics}</div></div></li>')
    return '<ol class="ev-list" id="evList">' + ''.join(out) + '</ol>'

def events_ld(evs):
    out = []
    for e in evs:
        if e.get('tbc'): continue
        out.append({"@context": "https://schema.org", "@type": "Event", "name": e['title'], "startDate": e['start'], "endDate": e.get('end') or e['start'],
                    "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode", "eventStatus": "https://schema.org/EventScheduled",
                    "location": {"@type": "Place", "name": e['place'], "address": {"@type": "PostalAddress", "addressLocality": e['place'].split(', ')[-1], "addressCountry": e['country']}},
                    "description": e['blurb'], "url": e['url']})
    return out

def write_event_files(evs):
    d = PUB / 'events'; d.mkdir(exist_ok=True)
    for f in d.glob('*.ics'): f.unlink()
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    esc = lambda t: t.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,')
    for e in evs:
        if e.get('tbc'): continue
        end = (datetime.date.fromisoformat(e.get('end') or e['start']) + datetime.timedelta(days=1)).strftime('%Y%m%d')
        ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Khumalo Automobiles//Events//EN', 'BEGIN:VEVENT', f'UID:{e["id"]}@khumalo.co', f'DTSTAMP:{stamp}',
               f'DTSTART;VALUE=DATE:{e["start"].replace("-", "")}', f'DTEND;VALUE=DATE:{end}', f'SUMMARY:{esc(e["title"])}', f'LOCATION:{esc(e["place"])}',
               f'DESCRIPTION:{esc(e["blurb"])} {e["url"]}', f'URL:{e["url"]}', 'END:VEVENT', 'END:VCALENDAR']
        (d / f'{e["id"]}.ics').write_text('\r\n'.join(ics) + '\r\n')
    vevents = []
    for e in evs:
        if e.get('tbc'): continue
        end = (datetime.date.fromisoformat(e.get('end') or e['start']) + datetime.timedelta(days=1)).strftime('%Y%m%d')
        vevents += ['BEGIN:VEVENT', f'UID:{e["id"]}@khumalo.co', f'DTSTAMP:{stamp}', f'DTSTART;VALUE=DATE:{e["start"].replace("-", "")}', f'DTEND;VALUE=DATE:{end}',
                    f'SUMMARY:{esc(e["title"])}', f'LOCATION:{esc(e["place"])}', f'DESCRIPTION:{esc(e["blurb"])} {e["url"]}', f'URL:{e["url"]}', 'END:VEVENT']
    feed = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Khumalo Automobiles//Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
            'X-WR-CALNAME:Khumalo · Car events', 'X-WR-CALDESC:Concours\\, car weeks\\, South African car events and local motorsport, from khumalo.co',
            'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'] + vevents + ['END:VCALENDAR']
    (PUB / 'events.ics').write_text('\r\n'.join(feed) + '\r\n')
    pub = [{k: e[k] for k in ('id', 'title', 'cat', 'start', 'end', 'tbc', 'place', 'country', 'url', 'added') if k in e} for e in evs]
    (PUB / 'events.json').write_text(json.dumps({'updated': datetime.date.today().isoformat(), 'events': pub}, ensure_ascii=False, separators=(',', ':')))

def explore_rows():
    rows = [('index.html', 'Home', 'Khumalo Automobiles')] + [(h, l, c) for k, l, c, h, _ in NAV] + [('events.html', 'Events', 'Concours, runs, racing')]
    seen, out = set(), []
    for h, l, c in rows:
        if h in seen: continue
        seen.add(h)
        out.append(f'        <li><a href="{h}"><span class="set-txt"><strong>{html.escape(l)}</strong><small>{html.escape(c)}</small></span></a></li>')
    return '\n'.join(out)

TAB_ROOTS = ('home', 'a28', 'atelier', 'events', 'settings')  # pages with their own tab in the app (no Back button)

def partial(name):
    return (SRC / 'partials' / name).read_text()

def crumbs_html(meta):
    c = meta.get('crumbs')
    if not c: return ''
    items = ['<li><a href="index.html">Home</a></li>']
    for label, href in c:
        items.append(f'<li><a href="{href}">{html.escape(label)}</a></li>' if href else f'<li aria-current="page">{html.escape(label)}</li>')
    return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + ''.join(items) + '</ol></nav>'

def faq_html(meta):
    f = meta.get('faq')
    if not f: return ''
    items = ''.join(f'<details><summary>{html.escape(q)}</summary><div class="a"><p>{a}</p></div></details>' for q, a in f)
    return ('<section class="tone-ivory room" aria-labelledby="pfaq-h"><div class="wrap grid-2">'
            '<div class="stack"><p class="eyebrow chapter"><span>?</span>Questions</p><h2 class="d-1" id="pfaq-h">Good <em>to know</em></h2>'
            '<p class="copy">Short answers to what people ask us most. More on the <a href="enquire.html#faq">enquiry page</a>.</p>'
            + (f'<a class="link-arrow" style="width:max-content" href="{meta["related"][1]}">{html.escape(meta["related"][0])}</a>' if meta.get('related') else '') + '</div>'
            f'<div class="faq">{items}</div></div></section>')

def jsonld(meta):
    out = list(meta.get('schema', []))
    if meta.get('events'): out += events_ld(load_events())
    if meta.get('faq'):
        out.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', a)}} for q, a in meta['faq']]})
    url = SITE + meta.get('path', '/')
    if meta.get('path', '/') == '/':
        out.append({"@context": "https://schema.org", "@type": "AutomotiveBusiness", "@id": SITE + "/#business", "name": "Khumalo Automobiles", "legalName": "Khumalo Automobiles Pty Ltd",
                    "url": SITE, "email": BUSINESS['Email'], "image": SITE + "/assets/brand/og-khumalo.jpg", "logo": SITE + "/assets/brand/icon-512.png",
                    "description": "Khumalo designs hand-built South African hypercars, sources vehicles for clients and restores cars, in Cape Town.",
                    "address": {"@type": "PostalAddress", "addressLocality": "Cape Town", "addressRegion": "Western Cape", "addressCountry": "ZA"},
                    "areaServed": "ZA", "foundingDate": "2025", "founder": {"@type": "Person", "name": "Kwazi Khumalo"}, "sameAs": ["https://www.instagram.com/khumalo.co/"]})
    if meta.get('crumbs'):
        items = [{"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"}]
        for i, (label, href) in enumerate(meta['crumbs']):
            items.append({"@type": "ListItem", "position": i + 2, "name": label, "item": (SITE + '/' + href.replace('.html', '')) if href else url})
        out.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items})
    if meta.get('article'):
        out.append({"@context": "https://schema.org", "@type": "Article", "headline": meta['title'].split(' — ')[0], "description": meta['desc'],
                    "image": SITE + '/' + meta.get('og', ''), "datePublished": "2026-10-18", "author": {"@type": "Organization", "name": "Khumalo"},
                    "publisher": {"@type": "Organization", "name": "Khumalo", "logo": {"@type": "ImageObject", "url": SITE + "/assets/brand/icon-512.png"}}, "mainEntityOfPage": url, "speakable": {"@type": "SpeakableSpecification", "cssSelector": [".j-head h1", ".j-head .lede"]}})
    return ''.join(f'<script type="application/ld+json">{json.dumps(o, separators=(",", ":"))}</script>\n' for o in out)

def render(page):
    raw = page.read_text()
    m = re.match(r'\s*<!--(\{.*?\})-->\s*', raw, re.S)
    meta = json.loads(m.group(1)); body = raw[m.end():]
    nav = meta.get('nav', '')
    cur = lambda k: ' aria-current="page"' if k == nav else ''
    menu_items = '\n'.join(
        f'        <li><a href="{h}" data-key="{k}"{cur(k)}><strong>{l}</strong><span>{c}</span></a></li>'
        for k, l, c, h, _ in NAV)
    menu_figs = '\n'.join(
        f'        <img src="{img}" alt="" data-key="{k}" loading="lazy"{" class=\"on\"" if i == 0 else ""}>'
        for i, (k, _, _, _, img) in enumerate(NAV))
    scripts = ''.join(f'<script src="js/{s}.js" defer></script>\n' for s in meta.get('scripts', []))
    path = meta.get('path', '/')
    out = partial('layout.html')
    rep = {
        '{{title}}': html.escape(meta['title']),
        '{{desc}}': html.escape(meta['desc']),
        '{{canonical}}': SITE + path,
        '{{ogimage}}': SITE + '/' + meta.get('og', 'assets/brand/og-khumalo.jpg'),
        '{{bodyclass}}': ' '.join(filter(None, [meta.get('bodyclass', ''), 'page-' + page.stem,
                                                 'tab-root' if (nav or ('home' if path == '/' else '')) in TAB_ROOTS else ''])),
        '{{hdrclass}}': ' always' if meta.get('solidHeader') else '',
        '{{menu_items}}': menu_items,
        '{{menu_figs}}': menu_figs,
        '{{nav_a28}}': cur('a28'), '{{nav_engineering}}': cur('engineering'), '{{nav_atelier}}': cur('atelier'),
        '{{nav_sourcing}}': cur('sourcing'), '{{nav_enquire}}': cur('enquire'),
        '{{concierge}}': '' if meta.get('noConcierge') else partial('concierge.html'),
        '{{body}}': body,
        '{{scripts}}': scripts,
        '{{preload}}': meta.get('preload', '') + ('<meta name="robots" content="noindex">\n' if meta.get('noindex') else ''),
        '{{business_rows}}': '\n'.join(f'<tr><th scope="row">{html.escape(k)}</th><td>{html.escape(v)}</td></tr>' for k, v in BUSINESS.items() if v),
        '{{updated}}': UPDATED,
        '{{crumbs}}': crumbs_html(meta),
        '{{faq}}': faq_html(meta),
        '{{jsonld}}': jsonld(meta),
        '{{explore_rows}}': explore_rows(),
        **{'{{tab_' + k + '}}': (' aria-current="page"' if k == (nav or ('home' if path == '/' else '')) else '') for k in ('home', 'a28', 'atelier', 'events', 'settings')},
        '{{events}}': events_html(load_events()) if '{{events}}' in body else '',
    }
    for k, v in rep.items():
        out = out.replace(k, v)
    out = out.replace('{{business_rows}}', rep['{{business_rows}}']).replace('{{updated}}', UPDATED)
    _n = iter(range(1, 99))
    out = re.sub(r'\{\{partial:([\w.-]+)\}\}', lambda m: partial(m.group(1)).replace('{{nlid}}', str(next(_n))), out)
    for k, v in rep.items():
        if k.startswith('{{tab_'): out = out.replace(k, v)
    return out, meta

def build():
    pages = sorted((SRC / 'pages').glob('*.html'))
    write_event_files(load_events())
    urls = []
    for p in pages:
        out, meta = render(p)
        (PUB / p.name).write_text(out)
        if not meta.get('noindex'):
            urls.append(SITE + meta.get('path', '/'))
        print('built', p.name)
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    today = datetime.date.today().isoformat()
    sm += [f'  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>' for u in urls] + ['</urlset>']
    (PUB / 'sitemap.xml').write_text('\n'.join(sm) + '\n')
    (PUB / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    return pages

MIME = {'webp': 'image/webp', 'jpg': 'image/jpeg', 'png': 'image/png', 'woff2': 'font/woff2'}

def inline(pages, outdir):
    """Single-file pages for previewing where relative files can't be loaded."""
    outdir.mkdir(exist_ok=True)
    cache = {}
    def data_uri(rel):
        if rel not in cache:
            f = PUB / rel
            cache[rel] = f'data:{MIME[f.suffix[1:]]};base64,' + base64.b64encode(f.read_bytes()).decode()
        return cache[rel]
    css = (PUB / 'css/khumalo.css').read_text()
    css = re.sub(r'url\(\.\./([\w/.-]+\.(?:woff2|png|webp|jpg))\)', lambda m: f'url({data_uri(m.group(1))})', css)
    for p in pages:
        s = (PUB / p.name).read_text()
        s = s.replace('<link rel="stylesheet" href="css/khumalo.css">', f'<style>{css}</style>')
        s = re.sub(r'<link rel="preload"[^>]*>\n?', '', s)
        def js(m):
            name = m.group(1)
            code = (PUB / f'js/{name}.js').read_text()
            code = re.sub(r"'(assets/[\w/.-]+\.(?:webp|jpg|png))'", lambda mm: "'" + data_uri(mm.group(1)) + "'", code)
            return f'<script>{code}</script>'
        s = re.sub(r'<script src="js/([\w-]+)\.js" defer></script>', js, s)
        s = re.sub(r'(?<![\w/])(assets/(?!film/)[\w/.-]+\.(?:webp|jpg|png))', lambda m: data_uri(m.group(1)), s)
        (outdir / p.name).write_text(s)
        print('preview', p.name, round(len(s) / 1e6, 2), 'MB')

if __name__ == '__main__':
    pages = build()
    if '--preview' in sys.argv:
        inline(pages, ROOT / 'preview')
