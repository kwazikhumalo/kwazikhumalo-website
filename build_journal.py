import json, html
import pathlib; P=str(pathlib.Path(__file__).parent / 'src' / 'pages') + '/'
DATE='October 2026'
POSTS=[
 dict(slug='journal-drawn-by-hand', title='Why every Khumalo begins on paper', kicker='Entry 01 · Design', img='assets/a28/still-profile.jpg', alt='Render of the Project A28 design study in profile', dek='The car Khumalo is building is being drawn by hand, line by line, before anything is rendered. On pencil, patience, and why the real drawings stay in the studio until the reveal.',
  body='''<p>The car Khumalo is building did not begin on a screen. It is beginning as pencil on paper: the first profile line, then the stance, then the cockpit and the chassis layout. Every line is drawn by hand, erased, and drawn again until it is right. Only then will it be rendered.</p>
<p>We work this way on purpose. A computer will happily give you a thousand curves in an afternoon. A pencil gives you one at a time, and makes you decide whether it deserves to stay. That slowness is the point. It forces every surface to earn its place.</p>
<h2>Mechanical purity starts with the hand</h2>
<p>Khumalo builds around mechanical purity: an engine you can hear, a gearbox you shift yourself, materials you can touch. It would make little sense to design a car like that any other way. The hand that draws the car should be the same kind of hand that will one day build it and drive it.</p>
<p>Much of what we draw comes from outside the studio: the shapes of nature, the light on the Cape, the craft of people who make things properly. A car, for us, is not designed around how many will sell. It is a work of art that deserves to exist for its own sake.</p>
<h2>Why the drawings stay in the studio</h2>
<p>Project A28, the design study you see on this website, was made to show what Khumalo believes in. The drawings of the real car are different, and they stay in the studio until the car is ready to be revealed, in person. When there is something worth showing, Journal subscribers will hear first. Meanwhile, watch the A28 design study in the <a href="index.html#cine-h">short film</a> or tell us your taste in the <a href="atelier.html">atelier</a>.</p>'''),
 dict(slug='journal-a28', title='Project A28: where it stands', kicker='Entry 02 · Project A28', img='assets/a28/a28-front.webp', alt='Render of the Project A28 design study in black with gold pinstripes', dek='Project A28, as shown on this website, is an early design study: an expression of the Khumalo philosophy. What it is, what it is not, and how the real car will be revealed.',
  body='''<p>Project A28, as you see it on this website, is an early design study. It was made to show what Khumalo believes in: mechanical purity, craft, and a car built around the person driving it. It is not the final car. The images, film and 3D model are renders of the study, not photographs of a finished car.</p>
<h2>What the study expresses</h2>
<ul><li>An engine you can hear, with no turbochargers and no hybrid assistance.</li><li>A gearbox you shift yourself, through a visible metal gate.</li><li>A structure kept in Khumalo's own hands.</li><li>Very small numbers, each car finished by hand for its owner.</li></ul>
<p>The car we are building will differ from the study, in its form, its engine and its specification. Nothing shown here is a final specification, and we keep the real car private until it is ready.</p>
<h2>How it will be revealed</h2>
<p>In person, first to those who have asked to see it. Until then, explore the study in the <a href="a28.html">A28 studio</a> and on the <a href="engineering.html">engineering</a> page, tell us your taste in the <a href="atelier.html">atelier</a>, or subscribe to the Journal at the foot of this page to hear first.</p>'''),
 dict(slug='journal-sourcing', title='Vehicle sourcing, explained', kicker='Entry 03 · For clients', img='assets/backgrounds/bg-wall.webp', alt='', dek='How Khumalo finds a car on a client\'s behalf in South Africa or abroad, the four steps from brief to handover, and what South African import rules mean for you.',
  body='''<p>Alongside its own cars, Khumalo finds cars for clients. You tell us the car you want, and we search for it on your behalf, in South Africa or abroad. We work for you, not for a seller.</p>
<h2>The process</h2>
<ol><li><strong>Your brief.</strong> The make, model, years, specification, colour and the history that matters to you.</li><li><strong>The search.</strong> Dealers, private sellers, auctions and our network. We report back plainly, including when the right car is not available yet.</li><li><strong>Checks.</strong> History, condition and paperwork, with an inspection where possible, before you commit.</li><li><strong>Purchase, transport and paperwork.</strong> Under a written agreement, through to handover.</li></ol>
<h2>If the car is abroad</h2>
<p>Importing vehicles into South Africa is regulated. New vehicles need approval from the National Regulator for Compulsory Specifications. Used vehicles need an ITAC permit, which is granted only in specific cases, such as vintage or collectable cars. We confirm whether a car is eligible before you commit to anything.</p>
<p><a href="sourcing.html">Read more about vehicle sourcing</a> or <a href="enquire.html#t-sourcing">request a search</a>.</p>'''),
 dict(slug='journal-esports', title='Khumalo eSports: from the sim to the circuit', kicker='Entry 04 · Khumalo eSports', img='assets/esports/kart.webp', alt='Khumalo eSports driver in the black, sand and white Khumalo kart', dek='Why a South African hypercar company runs a sim-racing team: Khumalo eSports picks drivers on lap times, not budgets, and opens a path from simulator to circuit.',
  body='''<p>Motorsport is one of the most expensive sports in the world to get into. Talent is everywhere; seats are not. Khumalo eSports exists to change that, starting in the simulator.</p>
<p>The team's aim is to find and develop the next motorsport champions through sim racing, and to give drivers who could never afford a seat a way into the sport.</p>
<ul><li><strong>Talent first.</strong> Drivers are picked on lap times, not on budget.</li><li><strong>Sim to circuit.</strong> A path from the simulator to real-world racing.</li><li><strong>Open access.</strong> Motorsport opened up to more people.</li></ul>
<p>See the team and the garage on the <a href="esports.html">Khumalo eSports</a> page.</p>'''),
 dict(slug='journal-new-site', title='A new home for Khumalo', kicker='Entry 05 · Notes', img='assets/film/a28-film.jpg', alt='Project A28 in the studio, a frame from the short film', dek='What is new on khumalo.co: a short film of Project A28, the Journal, a 3D view of the car on the way, and a website that respects your privacy and does not track you.',
  body='''<p>This website is where Khumalo will share its work first: the progress of Project A28, events and Khumalo eSports. We designed it to feel like the room the cars come from, a drawing office: paper with a little tooth, drafting rules and title blocks.</p>
<h2>What is new</h2>
<ul><li><strong>A short film.</strong> The A28 design study under studio light, on the home page.</li><li><strong>The Journal.</strong> News here, and by email if you subscribe.</li><li><strong>Dark mode.</strong> One button in the header, remembered on your device.</li></ul>
<h2>What it does not do</h2>
<p>The website does not track you. There is no advertising, no analytics that follow you, and no cookies. Read more in our <a href="privacy.html">Privacy Policy</a> and <a href="cookies.html">Cookie Policy</a>.</p>'''),
]
cards=''
for i,p in enumerate(POSTS):
    meta=dict(title=p['title']+' — Khumalo Journal', desc=p['dek'], path='/'+p['slug'], nav='', scripts=[], solidHeader=True, og=p['img'], crumbs=[['Journal','journal.html'],[p['title'],None]], article=True)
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
      <figure class="j-hero"><img src="{p['img']}" alt="{html.escape(p['alt'])}" fetchpriority="high"></figure>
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
          <a href="{p['slug']}.html"><img src="{p['img']}" alt="" loading="lazy"><span class="label"><time datetime="2026-10">{DATE}</time> · {p['kicker']}</span><h2 class="d-3">{html.escape(p['title'])}</h2><p class="copy">{html.escape(p['dek'])}</p><span class="link-arrow" style="width:max-content">Read</span></a>
        </article>
'''
idx=f'''<!--{json.dumps(dict(title='The Journal — News from Khumalo Automobiles, Cape Town', desc='Notes from the Khumalo studio in Cape Town: how Project A28 is designed and built by hand, vehicle sourcing for clients, events and Khumalo eSports.', path='/journal', nav='journal', scripts=[], solidHeader=True, og='assets/a28/still-profile.jpg', crumbs=[['Journal',None]]), ensure_ascii=False)}-->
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
