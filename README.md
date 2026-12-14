# Khumalo.co

The website of Khumalo Motorsport (legal name Khumalo Automobili Pty Ltd until a CIPC name change is approved), Cape Town: the About page, the esports team, the Journal and the contact form. The client portal pages still exist but are not linked. No car images are published.

Plain HTML, CSS and JavaScript with no framework and no runtime dependencies. A small Python script assembles the pages, and one serverless function sends enquiries. It deploys to **Vercel** or **Netlify** as-is.

---

## Deploy

The finished site is already built in `public/`. No build step runs on the host.

**Vercel:** import this folder (or its Git repository). `vercel.json` serves `public/`, gives clean URLs (`/marque`) and runs `api/enquiry.js` as the enquiry function.

**Netlify:** import this folder. `netlify.toml` publishes `public/` and runs `netlify/functions/enquiry.mjs` at `/api/enquiry`.

### Turn on enquiry email (required for forms to deliver)

Enquiries are emailed through [Resend](https://resend.com), which has a free plan. Until the key below is set, the form tells visitors plainly that nothing was sent and gives them your email address with their message ready to copy. It never pretends to deliver.

1. Create a Resend account and verify the domain `khumalo.co` (Resend shows the DNS records to add).
2. In Vercel or Netlify, open *Settings → Environment variables* and add:

| Variable | Value |
|---|---|
| `RESEND_API_KEY` | your Resend API key |
| `ENQUIRY_FROM` | `Khumalo Website <info@khumalo.co>` (an address on the verified domain) |
| `ENQUIRY_TO` | `info@khumalo.co` (default if unset) |

3. Redeploy. The visitor's address is set as *reply-to*, so you can answer straight from your inbox.

---

## Update content

| To change | Edit |
|---|---|
| Page text and layout | `src/pages/*.html`, then run `python3 build.py` |
| Header, menu, footer, app tab bar | `src/partials/` |
| Journal entries | `build_journal.py`, then `python3 build_journal.py && python3 build.py` |
| Colours, type, spacing | tokens at the top of `public/css/khumalo.css` |

After editing anything in `src/`, run `python3 build.py` and deploy `public/`.

## The cleanup pass (November 2026)

A partial, minimalist rebrand while the new logo and designs are made:

- **Removed:** every image, film and 3D model of the AI-made A28 design study, and the pages built on them (Project A28, Engineering, the Atelier); Vehicle Sourcing (moving to a partner dealership); Khumalo eSports; the crest (the KHUMALO wordmark is now the only mark, in the header, the welcome screen and every icon); the concierge, image lightbox and other experiments; unused styles and scripts. Old addresses redirect (`netlify.toml`).
- **Kept:** Home (text-led), The Marque, the Journal (two entries), Client Services (presentations, commissions, restoration), Enquire, the client portal, Settings, the installable app and notifications, and all legal pages.
- **Colours** are unchanged for now; the black, white and grey restyle follows the new typography logo.

## Motorsport refocus (December 2026)

Khumalo now trades as **Khumalo Motorsport**, running an esports team and building toward real-world racing. Road cars are no longer part of the plan.

- **New:** `esports.html` (the team and how it started; results and series are marked "being added" until supplied), a rewritten home and About page, one new Journal entry ("Back to racing").
- **Archived** in `archive/` and redirected (`netlify.toml`, `vercel.json`): Our First Car (colours and specification), Client Services, and the two October Journal entries. The paint-swatch images and their renderer were removed in the Motorsport cleanup; they remain in git history if an archived page is ever restored.
- **Enquiry types** are now `team`, `partnership` and `general` (`server/enquiry-core.mjs`, `public/js/enquire.js`). Old links and the retired types (`commission`, `viewing`, `restoration`) fall back to `general`.
- **Kept on purpose:** the registered company name "Khumalo Automobili Pty Ltd" in the Terms, Privacy Policy, footer and structured data, because the legal name only changes once CIPC approves it. Update `BUSINESS` in `build.py`, the footer in `src/partials/layout.html` and the legal pages when it does.
- **Client portal** (`/portal`, `/signin`) still works for anyone invited, but it is unlinked, set to noindex and its wording still mentions commissions.

## Installable app (iPhone and Android)

khumalo.co installs as an app from the browser (a progressive web app): `site.webmanifest`, `sw.js` (offline support) and `/app` with install steps. On Android and desktop Chrome/Edge the install button appears on /app; on iPhone it is Share → Add to Home Screen. To publish a change to the cached files, bump `VERSION` in `public/sw.js`.

## Getting found on Google (things only you can do)

The site is technically ready. These off-site steps matter most for ranking and for AI search:
1. **Google Search Console**: Sitemaps → submit `https://khumalo.co/sitemap.xml`; URL inspection → request indexing for /, /marque, /journal.
2. **Google Business Profile** (business.google.com): category "Sports club" or "Esports team" (whichever Google offers), service area Cape Town / South Africa, hide the street address if you like, website https://khumalo.co. Description: *Khumalo Motorsport is a motorsport company in Cape Town. We run an esports racing team and are building toward real-world racing.*
3. **Bing Webmaster Tools** (bing.com/webmasters): import from Google Search Console. Bing feeds ChatGPT search and Copilot.
4. **LinkedIn company page** and **YouTube channel**: same name, wordmark and description, linking to khumalo.co. Then add their URLs to `sameAs` in `src/partials/layout.html`.
5. **Wikidata** (wikidata.org): create an item "Khumalo Motorsport": instance of *sports organization*, country *South Africa*, headquarters *Cape Town*, founded *2025*, founder *Kwazi Khumalo*, official website *https://khumalo.co*.
6. **Press**: when there are results worth reporting, pitch the story to South African motoring media (TopAuto, Cars.co.za, CAR magazine, Driven) and Cape Town business press.
7. **Keep writing**: one Journal entry a month on things people search for.

## What works today

- **Home, About, Esports**: the company, its principles, founder and the esports team; no car imagery.
- **The Journal**: one entry ("Back to racing") and the email sign-up.
- **Enquiry**: one form for the esports team, sponsorship and partnerships, or anything else, with validation, consent, invisible CAPTCHA and rate limits.
- **Client portal**: invitation-only accounts with emailed sign-in links, commission progress and updates, and commission notifications.
- **App**: installable on iPhone and Android, welcome screen, bottom tab bar (Home, About, Journal, Contact, Settings), chapters on long pages, offline pages, notifications.
- **Legal**: Privacy, Cookies, Terms (with business details), Refunds, Accessibility.

## Business details still needed

Before launch, fill these in `BUSINESS` at the top of `build.py`, then run `python3 build.py`. The Electronic Communications and Transactions Act (section 43) expects them on the website. Empty values are simply not shown.

- CIPC registration number
- Directors' names
- Physical address, and the address for legal notices
- Telephone number
- VAT number (only if registered)

## Client accounts (Supabase)

Built and connected to the Supabase project `tpftiiyswwlfqekqqrmm`. The project URL and publishable key are in `public/js/data.js` → `supabase`. The publishable key is meant to be public; the database's row-level security decides what each client can see. **Never put the secret (service_role) key in the website.**

Pages: `/signin` (emailed sign-in link, no passwords), `/portal` (the client's commission and progress updates).

### One-time setup in Supabase
1. **SQL Editor:** run `supabase/schema.sql` once.
2. **Authentication → Sign In / Providers:** keep Email on and turn **Allow new users to sign up** off. Clients join by invitation only.
3. **Authentication → URL Configuration:**
   - Site URL: `https://khumalo.co/portal`
   - Redirect URLs: `https://khumalo.co/portal` and `https://www.khumalo.co/portal`
4. **Authentication → Emails → SMTP Settings:** turn on custom SMTP. Supabase's built-in email only reaches your own team and is heavily rate-limited, so clients won't get links without this. Use Resend:
   - Host `smtp.resend.com`, port `465`, username `resend`, password: a Resend API key
   - Sender email `portal@khumalo.co`, sender name `Khumalo`
5. **Authentication → Emails → Templates (optional):** reword "Invite user" and "Magic Link" in Khumalo's voice.

### Day to day
- **Invite a client:** Authentication → Users → *Invite user* → their email. They get a link that opens their portal.
- **Their name:** Table Editor → `profiles` → set `full_name`.
- **Make yourself staff:** sign in once, then run the `update ... is_staff = true` line at the end of `schema.sql` with your email.
- **Create a commission:** Table Editor → `commissions` → add a row with the client's `client_id` (their id from `profiles`), a title such as "Project A28 · No. 01", the build code and the stage.
- **Post an update:** Table Editor → `commission_updates` → add a row with the `commission_id`, an optional stage and the text. It appears in the client's portal straight away.
- **Delete a client:** Authentication → Users → delete. Their builds and commissions are removed with them.

## Waiting on you

| Item | Status |
|---|---|
| Enquiry email | Code done and tested; needs `RESEND_API_KEY` and a verified domain |
| Performance figures | Hidden on purpose until verified |
| Client accounts | Built and connected; finish the one-time Supabase setup above (SQL, sign-ups off, URLs, SMTP) |

## Tests

```
npm test                    # enquiry backend (9 tests)
python3 tests/accounts.py   # client sign-in and portal (30 checks, uses a stand-in for Supabase)
python3 tests/redesign.py   # redesign features (45 checks)
cd public && python3 -m http.server 8780 &
python3 tests/e2e.py        # 110 browser checks, desktop and iPhone (needs Playwright)
cd public && python3 -m http.server 8781 &
python3 tests/audit.py 8781 # accessibility (axe, WCAG 2.1 AA), tracking, cookies, embeds
```

## Structure

```
public/            the site as deployed (pages, css, js, fonts, assets, vendor)
src/pages/         page sources       src/partials/  shared head, header, menu, footer
archive/           retired pages (first car, client services, two old Journal entries); not built
api/enquiry.js     Vercel function    netlify/functions/enquiry.mjs  Netlify function
server/            shared enquiry logic (validation, spam checks, email)
tests/             backend unit tests and browser tests
build.py           assembles pages; --preview writes single-file pages to preview/
```

## App notifications

- **Notifications:** visitors turn on Khumalo news on `/app` or in Settings. Clients can also turn on commission updates in the portal. (The events calendar and its daily reminders were retired in Nov 2026.)
- **By hand:** staff can send a notification from the client portal (signed in, `is_staff`), at most 10 a day (`PUSH_DAILY_CAP`).
- **Commission updates:** a Supabase database webhook on `commission_updates` INSERT calls `/api/push` with header `x-webhook-secret`.
- **Setup:** run `supabase/push.sql`; set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `PUSH_WEBHOOK_SECRET` in Netlify.
- **Icons:** the KHUMALO wordmark, black on plain white (`tools/make_icons.py`) (`assets/brand/icon-*.png`, `icon-wordmark-white-180.png` for iPhone, `favicon.ico`). iPhones cache home-screen icons by file name, so give a changed icon a new name.
- **App tab bar:** in the installed app only, a floating glass bar at the bottom (Home, The Marque, Journal, Enquire, Settings) replaces the top Menu button and the Enquire pill. It is `src/partials/tabbar.html`; add `?app=1` to any URL to preview the app layout in a browser.
- **App navigation:** in the installed app, long pages are split into chapters (sections marked `data-ch="Name"` in `src/pages/*.html`), with a chapter bar, swipe left/right and a "Next" button. Pages that are not a tab get a Back button. The fifth tab is Settings (`src/pages/settings.html`): every page, notifications, appearance, account, contact, legal and company details. The website in a browser is unchanged.
- **Reliability and security:** see `OPERATIONS.md`. Health check at `/api/health`; tests run on every pull request (`.github/workflows/checks.yml`); run `supabase/indexes.sql` once.

## Netlify credits (free plan)

- The free plan gives 300 credits a month (billing cycle starts on the 6th). **Each production deploy costs 15 credits**; bandwidth and page requests use a little more. In practice that is about 15 live updates a month.
- `netlify.toml` skips the deploy when a merge changes nothing the live site uses (tests, docs, GitHub settings, Dependabot updates of test tools).
- Group changes into one pull request where you can: one merge = one deploy. Deploy previews on pull requests are free and unlimited, so check there first.
- If credits run out, Netlify skips deploys ("Skipped due to account credit usage exceeded") and, if bandwidth runs out too, pauses the site until the next cycle. After the reset, go to Deploys → Trigger deploy → Deploy project to publish the latest `main`. Upgrading (Personal, US$9/month, 1,000 credits) resumes immediately.


## Look (November 2026)

Monochrome, like the wordmark: white pages, black type (#111), grey hairlines, black for the big moments (home opening, waitlist, footer). Colour comes only from the photography: the Cape Town landscapes and the esports photos. Type: Syncopate (wide capitals, chosen to match the KHUMALO wordmark) for headings, menus and labels; Jost for text. Both SIL Open Font License, self-hosted. Layout ideas from fine-jewellery sites: a slim announcement bar, the wordmark centred in the header, swipeable rows of square tiles with Previous / Next, a short line strip, a waitlist block and Explore tiles.

## Photography (November 2026)

Real photographs of Cape Town, the Western Cape and handwork, from Unsplash (Unsplash License: free for commercial use, credit not required but given on `credits.html`). They live in `public/assets/place/` as WebP at 1200 and 2000 px wide, self-hosted so visitors' browsers contact no other company. They show places and craft, never a car, and are not presented as Khumalo's own workshop. Full-bleed sections (`.cine`) drift very slowly; with reduced motion they stay still. To swap a photo, replace both sizes under the same name and update `credits.html`.

## Opening film

`assets/opening/opening-{1600,960}.{mp4,webm}`: a 45-second silent loop cut from six Pexels clips of the Cape Peninsula and a vineyard (credited on `credits.html`), slowed slightly, lightly graded and joined with crossfades (recipe: trim 7 s from each, `setpts=1.25*PTS`, 1.4 s `xfade`). `js/opening.js` picks the phone or desktop size, MP4 (H.264) or WebM for browsers without H.264, plays it only while the opening is on screen, and keeps the still frame (`assets/place/opening-poster*.webp`) for data-saver. It plays for everyone (including people with reduced motion set, since Windows often sets it by default); the Pause button on the film stops it and is remembered (`kh.film`).

