import json, html
import pathlib; P=str(pathlib.Path(__file__).parent / 'src' / 'pages') + '/'
DATE='October 2026'
POSTS=[
 dict(slug='journal-drawn-by-hand', title='Why every Khumalo begins on paper', kicker='Entry 01 · Design', dek='The car Khumalo is building is being drawn by hand, line by line, before anything is rendered. On pencil, patience, and why the drawings stay in the studio until the reveal.',
  body='''<p>The car Khumalo is building did not begin on a screen. It is beginning as pencil on paper: the first profile line, then the stance, then the cockpit and the chassis layout. Every line is drawn by hand, erased, and drawn again until it is right.</p>
<p>We work this way on purpose. A computer will happily give you a thousand curves in an afternoon. A pencil gives you one at a time, and makes you decide whether it deserves to stay. That slowness is the point. It forces every surface to earn its place.</p>
<h2>Mechanical purity starts with the hand</h2>
<p>Khumalo builds around mechanical purity: an engine you can hear, a gearbox you shift yourself, materials you can touch. It would make little sense to design a car like that any other way. The hand that draws the car should be the same kind of hand that will one day build it and drive it.</p>
<p>Much of what we draw comes from outside the studio: the shapes of nature, the light on the Cape, the craft of people who make things properly. A car, for us, is not designed around how many will sell. It is a work of art that deserves to exist for its own sake.</p>
<h2>Why the drawings stay in the studio</h2>
<p>We don't show the car before it is ready, and we don't show anything that isn't the car. The drawings stay in the studio until it can be revealed, in person. When there is something worth showing, Journal subscribers will hear first.</p>'''),
 dict(slug='journal-new-site', title='A quieter Khumalo', kicker='Entry 02 · Notes', dek='Why khumalo.co has become simpler: fewer pages, no pictures of a car that isn\'t the car, and room for the work that matters.',
  body='''<p>We have made this website quieter. The renders, film and 3D model of the early design study are gone, along with the pages built around them. They were made to show what we believe in, but they were not the car, and we would rather show nothing than show something that isn't ours.</p>
<p>What stays is what Khumalo is: a small company in Cape Town, a way of making things, and a car being drawn by hand. When the car is ready, it will be revealed in person.</p>
<h2>What you'll find here</h2>
<ul><li><strong>The Marque.</strong> Who we are and what we believe.</li><li><strong>The Journal.</strong> News from the studio, here and by email.</li><li><strong>Client services.</strong> Private presentations and restoration of your own car.</li></ul>
<h2>What it does not do</h2>
<p>The website does not track you. There is no advertising, no analytics that follow you, and no cookies. Read more in our <a href="privacy.html">Privacy Policy</a> and <a href="cookies.html">Cookie Policy</a>.</p>'''),
]
cards=''
for i,p in enumerate(POSTS):
    meta=dict(title=p['title']+' — Khumalo Journal', desc=p['dek'], path='/'+p['slug'], nav='', scripts=[], solidHeader=True, crumbs=[['Journal','journal.html'],[p['title'],None]], article=True)
    words=len(p['body'].split()); mins=max(1,round(words/200))
    nxt=POSTS[(i+1)%len(POSTS)]
    page=f'''<!--{json.dumps(meta, ensure_ascii=False)}-->
  <article class="tone-paper journal-post">
    <div class="wrap j-wrap">
      {{{{crumbs}}}}
      <header class="j-head">
        <p class="eyebrow chapter"><span>{p['kicker']}</span></p>
        <h1 class="d-1">{html.escape(p['title'])}</h1>
        <p class="lede">{html.escape(p['dek'])}</p>
        <p class="label"><time datetime="2026-10">{DATE}</time> · {mins} min read · Khumalo</p>
      </header>
      <div class="prose j-body">
{p['body']}
      </div>
      <div class="j-next"><span class="label">Next in the Journal</span><a class="d-3" href="{nxt['slug']}.html">{html.escape(nxt['title'])}</a></div>
      <div class="j-sub"><h2 class="d-3">The Khumalo Journal, by email</h2><p class="copy">Notes from the studio, sent rarely. Subscribers hear first when our first car is revealed.</p><a class="btn" href="#nlForm">Subscribe</a></div>
    </div>
  </article>
'''
    open(P+p['slug']+'.html','w').write(page)
    cards+=f'''        <article class="j-card rv">
          <a href="{p['slug']}.html"><span class="label"><time datetime="2026-10">{DATE}</time> · {p['kicker']}</span><h2 class="d-3">{html.escape(p['title'])}</h2><p class="copy">{html.escape(p['dek'])}</p><span class="link-arrow" style="width:max-content">Read</span></a>
        </article>
'''
idx=f'''<!--{json.dumps(dict(title='The Journal — News from Khumalo Automobiles, Cape Town', desc='Notes from the Khumalo studio in Cape Town: how our first car is being drawn by hand, and news from the company as it happens.', path='/journal', nav='journal', scripts=[], solidHeader=True, crumbs=[['Journal',None]]), ensure_ascii=False)}-->
  <section class="tone-paper journal-index">
    <div class="wrap">
      {{{{crumbs}}}}
      <div class="kicker-row">
        <div class="stack"><p class="eyebrow chapter"><span>§</span>The Journal</p><h1 class="d-hero">Letters from <em>the drawing office</em></h1></div>
        <p class="copy" style="max-width:40ch">News from Khumalo as it happens. Read it here, or have it sent to you. New entries arrive rarely and go to subscribers first.</p>
      </div>
      <div class="j-grid">
{cards}      </div>
    </div>
  </section>
  <section class="tone-ivory room">
    <div class="wrap grid-2">
      <div class="stack"><p class="eyebrow">Subscribe</p><h2 class="d-1">The Journal, <em>by email</em></h2><p class="copy">Notes from the studio, sent rarely. Your email is used for the Journal only, and you can unsubscribe at any time by replying to any email.</p></div>
      <div class="stack-lg" style="align-content:center"><a class="btn" style="width:max-content" href="#nlForm">Subscribe to the Journal</a><p class="label">The sign-up form is at the foot of every page.</p></div>
    </div>
  </section>
'''
open(P+'journal.html','w').write(idx)
print('ok')
