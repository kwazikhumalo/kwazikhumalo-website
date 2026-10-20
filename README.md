# Khumalo.co

The digital atelier for Khumalo: Project A28, the engineering, the configurator, private vehicle sourcing, client services and Khumalo eSports.

Plain HTML, CSS and JavaScript with no framework and no runtime dependencies. A small Python script assembles the pages, and one serverless function sends enquiries. It deploys to **Vercel** or **Netlify** as-is.

---

## Deploy

The finished site is already built in `public/`. No build step runs on the host.

**Vercel:** import this folder (or its Git repository). `vercel.json` serves `public/`, gives clean URLs (`/a28`) and runs `api/enquiry.js` as the enquiry function.

**Netlify:** import this folder. `netlify.toml` publishes `public/` and runs `netlify/functions/enquiry.mjs` at `/api/enquiry`.

### Turn on enquiry email (required for forms to deliver)

Enquiries are emailed through [Resend](https://resend.com), which has a free plan. Until the key below is set, the form tells visitors plainly that nothing was sent and gives them your email address with their message ready to copy. It never pretends to deliver.

1. Create a Resend account and verify the domain `khumalo.co` (Resend shows the DNS records to add).
2. In Vercel or Netlify, open *Settings → Environment variables* and add:

| Variable | Value |
|---|---|
| `RESEND_API_KEY` | your Resend API key |
| `ENQUIRY_FROM` | `Khumalo Website <enquiries@khumalo.co>` (an address on the verified domain) |
| `ENQUIRY_TO` | `khumaloautomobiles@outlook.com` (default if unset) |

3. Redeploy. The visitor's address is set as *reply-to*, so you can answer straight from your inbox.

---

## Update content

| To change | Edit |
|---|---|
| Page text and layout | `src/pages/*.html`, then run `python3 build.py` |
| Header, menu, footer, concierge | `src/partials/` |
| Atelier paints, metals, leathers and pairings | `public/js/data.js` → `atelier` |
| Colours, type, spacing | tokens at the top of `public/css/khumalo.css` |

After editing anything in `src/`, run `python3 build.py` and deploy `public/`.

### Add the 3D model

1. Put the model at `public/assets/models/a28.glb`.
2. In `public/js/data.js` set `model3d: 'assets/models/a28.glb'`.

A **3D** mode then appears in the A28 studio (drag to rotate, pinch to zoom, reset, full screen), and a **View in 3D** button appears in the atelier. For live colour changes, name these materials in the model: `KH_Paint`, `KH_Accent`, `KH_Leather`, `KH_Carbon`. Keep the file under about 15 MB with compressed geometry and textures of 2048 px or less. The viewer is Google's open-source `model-viewer`, self-hosted in `public/vendor/` and loaded only when 3D is opened.

---

## The drawing-office redesign (October 2026)

- **Short film** `assets/film/a28-film.mp4` (0:27, plus a phone version): cut from the concept film and renders. Loads only when someone presses play.
- **3D walk-around** (home) and the 3D mode in the A28 studio appear automatically once `model3d` is set in `public/js/data.js`.
- **The Journal** (`journal.html` + five articles) and **the Khumalo letter** sign-up. Run `supabase/newsletter.sql` once in Supabase so sign-ups are stored. Export subscribers from Table Editor → newsletter. Every letter you send must include an unsubscribe link and Khumalo's postal address (required by US CAN-SPAM and similar laws).
- **Site-wide**: dark mode toggle (remembered per browser), scroll progress, back-to-top, a sticky Enquire button on phones, breadcrumbs, FAQ with structured data, thank-you page after an enquiry, accessibility statement, favicon set and app icons, social share image, `llms.txt`, print styles.

## Installable app (iPhone and Android)

khumalo.co installs as an app from the browser (a progressive web app): `site.webmanifest`, `sw.js` (offline support) and `/app` with install steps. On Android and desktop Chrome/Edge the install button appears on /app; on iPhone it is Share → Add to Home Screen. To publish a change to the cached files, bump `VERSION` in `public/sw.js`.

## Getting found on Google (things only you can do)

The site is technically ready. These off-site steps matter most for ranking and for AI search:
1. **Google Search Console**: Sitemaps → submit `https://khumalo.co/sitemap.xml`; URL inspection → request indexing for /, /a28, /sourcing, /journal.
2. **Google Business Profile** (business.google.com): category "Car manufacturer" (add "Auto restoration service"), service area Cape Town / South Africa, hide the street address if you like, website https://khumalo.co. Description: *Khumalo Automobiles is a car company in Cape Town developing Project A28, a hand-built hypercar concept. We also find cars for clients in South Africa and abroad, restore clients' cars, and run the Khumalo eSports sim-racing team.*
3. **Bing Webmaster Tools** (bing.com/webmasters): import from Google Search Console. Bing feeds ChatGPT search and Copilot.
4. **LinkedIn company page** and **YouTube channel**: same name, crest and description, linking to khumalo.co. Then add their URLs to `sameAs` in `src/partials/layout.html`.
5. **Wikidata** (wikidata.org): create an item "Khumalo Automobiles": instance of *automobile manufacturer*, country *South Africa*, headquarters *Cape Town*, founded *2025*, founder *Kwazi Khumalo*, official website *https://khumalo.co*.
6. **Press**: pitch the A28 story to South African motoring media (TopAuto, Cars.co.za, CAR magazine, Driven) and Cape Town business press. Links from them are the strongest signal you can earn.
7. **Keep writing**: one Journal entry a month on things people search for.

## What works today

- **Home**: opening film (a lighter version on phones, paused when data-saver is on), the collection, a scroll-driven approach sequence, philosophy, engineering, a live atelier preview, vehicle sourcing, the founder and an invitation.
- **Project A28**: a studio viewer with eight angles, hotspots on the profile, swipe and keyboard control, full screen, an "Approach" mode where you drag the camera through the studio film, a specification table with status labels, and a gallery with a lightbox.
- **Engineering**: a systems explorer with status on every system, an interactive six-speed gated shifter (drag or tap), in-house versus partner components, and the production flow.
- **The Atelier**: your real A28 render recoloured live in the concept palette (paint, accent metal on the pinstripes and wheels, visible leather), material samples, Khumalo's colour pairings, a build code (for example `KHA28-214000`), a shareable link, saving on this device, and "Send to Khumalo", which attaches the build to an enquiry.
- **Vehicle Sourcing** (`/sourcing`; the old `/acquisition` address redirects): Khumalo finds cars on behalf of clients, locally or abroad. The process, South African import rules for cars found abroad, and a request form with fields for vehicle, years, specification, budget and timeline.
- **Legal**: Privacy Policy (POPIA), Cookie Policy, Terms of Use (with business details, the Automotive Industry Code of Conduct and MIOSA disputes) and Refund Policy, linked in every footer. These are drafts: have a South African attorney review them before launch.
- **Client Services**: presentations, commissions, restoration, the planned café, and the client portal.
- **Client portal**: invitation-only accounts with emailed sign-in links, commission progress and updates, and saved builds.
- **Khumalo eSports**: the team and the garage.
- **Enquiry**: one form for every enquiry type, with validation, consent, spam protection (a hidden trap field, a minimum time on the page and a rate limit), honest success and failure states, and a reference number on delivery.
- **Concierge**: a guided panel that routes visitors to the right page. It isn't an AI and makes no claims.
- **Everywhere**: a full-screen menu, a header that follows the device's light or dark setting, scroll reveals, self-hosted fonts, reduced-motion support, keyboard access, page fades in supporting browsers, meta and social tags, Organization structured data, `sitemap.xml`, `robots.txt` and a not-found page.

## Business details still needed

Before launch, fill these in `BUSINESS` at the top of `build.py`, then run `python3 build.py`. The Electronic Communications and Transactions Act (section 43) expects them on the website. Empty values are simply not shown.

- CIPC registration number
- Directors' names
- Physical address, and the address for legal notices
- Telephone number
- VAT number (only if registered)

## Client accounts (Supabase)

Built and connected to the Supabase project `tpftiiyswwlfqekqqrmm`. The project URL and publishable key are in `public/js/data.js` → `supabase`. The publishable key is meant to be public; the database's row-level security decides what each client can see. **Never put the secret (service_role) key in the website.**

Pages: `/signin` (emailed sign-in link, no passwords), `/portal` (the client's commission, progress updates and saved builds), and "Save to my account" in the atelier, which only appears to someone signed in.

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
| 3D model | Viewer ready; needs `a28.glb` |
| Performance figures | Hidden on purpose until verified |
| Client accounts | Built and connected; finish the one-time Supabase setup above (SQL, sign-ups off, URLs, SMTP) |
| AI concierge | Not built. It would need a server-side AI key and approved answers. The guided concierge covers routing for now. |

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
api/enquiry.js     Vercel function    netlify/functions/enquiry.mjs  Netlify function
server/            shared enquiry logic (validation, spam checks, email)
tests/             backend unit tests and browser tests
build.py           assembles pages; --preview writes single-file pages to preview/
```

## App notifications and the events calendar

- **Calendar data:** `data/events.json`. Add an event, set `added` to today, run `python3 build.py`, and push. The build makes `/events`, `/events.json` and an add-to-calendar `.ics` file per event, and drops events once they have finished. Use `"tbc": true` with the first day of the month when only the month is known.
- **Notifications:** visitors choose International events, Events in South Africa, Local motorsport and Khumalo news on `/events` or `/app`. Clients can also turn on commission updates in the portal.
- **Automatic sends** (`netlify/functions/event-notices.mjs`, daily 08:00 Cape Town): "new on the calendar" within two days of `added`, a reminder seven days before, and the day before for South African events and local motorsport. Each notice is sent once (recorded in `event_notices`), at most 8 a day.
- **By hand:** staff can send a notification from the client portal (signed in, `is_staff`), at most 10 a day (`PUSH_DAILY_CAP`).
- **Commission updates:** a Supabase database webhook on `commission_updates` INSERT calls `/api/push` with header `x-webhook-secret`.
- **Setup:** run `supabase/push.sql`; set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `PUSH_WEBHOOK_SECRET` in Netlify.
- **iPhone icon:** the original flat crest, `assets/brand/icon-apple-180.png` (renamed so phones don't reuse a cached copy). The glass version from `tools/glass_icon.py` is not used.
- **App tab bar:** in the installed app only, a floating glass bar at the bottom (Home, Project A28, Atelier, Events, Menu) replaces the top Menu button and the Enquire pill. It is `src/partials/tabbar.html`; add `?app=1` to any URL to preview the app layout in a browser.
- **App navigation:** in the installed app, long pages are split into chapters (sections marked `data-ch="Name"` in `src/pages/*.html`), with a chapter bar, swipe left/right and a "Next" button. Pages that are not a tab get a Back button. The fifth tab is Settings (`src/pages/settings.html`): every page, notifications, appearance, account, contact, legal and company details. The website in a browser is unchanged.
- **Reliability and security:** see `OPERATIONS.md`. Health check at `/api/health`; tests run on every pull request (`.github/workflows/checks.yml`); run `supabase/indexes.sql` once.

## Netlify credits (free plan)

- The free plan gives 300 credits a month (billing cycle starts on the 6th). **Each production deploy costs 15 credits**; bandwidth and page requests use a little more. In practice that is about 15 live updates a month.
- `netlify.toml` skips the deploy when a merge changes nothing the live site uses (tests, docs, GitHub settings, Dependabot updates of test tools).
- Group changes into one pull request where you can: one merge = one deploy. Deploy previews on pull requests are free and unlimited, so check there first.
- If credits run out, Netlify skips deploys ("Skipped due to account credit usage exceeded") and, if bandwidth runs out too, pauses the site until the next cycle. After the reset, go to Deploys → Trigger deploy → Deploy project to publish the latest `main`. Upgrading (Personal, US$9/month, 1,000 credits) resumes immediately.
