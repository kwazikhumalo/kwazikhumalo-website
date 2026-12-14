import json, html
import pathlib; P=str(pathlib.Path(__file__).parent / 'src' / 'pages') + '/'
DATE='December 2026'
POSTS=[
 dict(slug='journal-back-to-racing', title='Back to racing', kicker='Entry 01 · Notes', dek='Khumalo began as a racing team. After a few years pointed at road cars, we are going back to racing, starting with esports.',
  body='''<p>Khumalo began as a racing team. We raced in online karting, then on iRacing, and our esports side raced in national esports competition in 2024.</p>
<p>For a few years after that we pointed the company at road cars. It was slow, heavy and expensive work, and it was not what drew us to this in the first place. We have decided to go back to racing.</p>
<h2>What changes</h2>
<ul><li><strong>The name.</strong> We now trade as Khumalo Motorsport.</li><li><strong>The focus.</strong> The esports team is the heart of the company today, and we are building step by step toward real-world racing.</li><li><strong>The website.</strong> The pages about our first car, its colours and restoration are gone. The car is not forgotten, but it is not what we are doing now.</li></ul>
<h2>What stays</h2>
<p>We are still a small team in Cape Town, we still care about the craft of doing things properly, and the website still does not track you. Read more in our <a href="privacy.html">Privacy Policy</a> and <a href="cookies.html">Cookie Policy</a>.</p>'''),
]
cards=''
for i,p in enumerate(POSTS):
    meta=dict(title=p['title']+' | Khumalo Motorsport', desc=p['dek'], path='/'+p['slug'], nav='', scripts=[], solidHeader=True, crumbs=[['Journal','journal.html'],[p['title'],None]], article=True)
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
        <p class="label"><time datetime="2026-12">{DATE}</time> · {mins} min read · Khumalo</p>
      </header>
      <div class="prose j-body">
{p['body']}
      </div>
{(f'      <div class="j-next"><span class="label">Next in the Journal</span><a class="d-3" href="{nxt["slug"]}.html">{html.escape(nxt["title"])}</a></div>' + chr(10)) if len(POSTS) > 1 else ''}      <div class="j-sub"><h2 class="d-3">The Khumalo Journal, by email</h2><p class="copy">News from the team, sent rarely. Subscribers hear first when there is news of our racing.</p><a class="btn" href="#nlForm">Subscribe</a></div>
    </div>
  </article>
'''
    open(P+p['slug']+'.html','w').write(page)
    cards+=f'''        <article class="j-card rv">
          <a href="{p['slug']}.html"><span class="label"><time datetime="2026-12">{DATE}</time> · {p['kicker']}</span><h2 class="d-3">{html.escape(p['title'])}</h2><p class="copy">{html.escape(p['dek'])}</p><span class="link-arrow" style="width:max-content">Read</span></a>
        </article>
'''
idx=f'''<!--{json.dumps(dict(title='The Journal | Khumalo Motorsport', desc='News from Khumalo Motorsport in Cape Town: our racing, the esports team and how the company is changing.', path='/journal', nav='journal', scripts=[], solidHeader=True, crumbs=[['Journal',None]]), ensure_ascii=False)}-->
  <section class="tone-paper journal-index">
    <div class="wrap">
      {{{{crumbs}}}}
      <div class="kicker-row">
        <div class="stack"><p class="eyebrow chapter"><span>§</span>The Journal</p><h1 class="d-hero">News from <em>the team</em></h1></div>
        <p class="copy" style="max-width:40ch">News from Khumalo as it happens. Read it here, or have it sent to you. New entries arrive rarely and go to subscribers first.</p>
      </div>
      <div class="j-grid">
{cards}      </div>
    </div>
  </section>
  <section class="tone-ivory room">
    <div class="wrap grid-2">
      <div class="stack"><p class="eyebrow">Subscribe</p><h2 class="d-1">The Journal, <em>by email</em></h2><p class="copy">News from the team, sent rarely. Your email is used for the Journal only, and you can unsubscribe at any time by replying to any email.</p></div>
      <div class="stack-lg" style="align-content:center"><a class="btn" style="width:max-content" href="#nlForm">Subscribe to the Journal</a><p class="label">The sign-up form is at the foot of every page.</p></div>
    </div>
  </section>
'''
open(P+'journal.html','w').write(idx)
print('ok')
