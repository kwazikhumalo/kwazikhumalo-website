# Reliability and security register: khumalo.co

Last reviewed: 20 October 2026.

These 111 items are engineering practices, not laws. Many were invented for large distributed systems running hundreds of servers. khumalo.co is a static website on a global CDN (Netlify), with a few small server functions and a managed database (Supabase). Some practices are built into the site, some are done for us by Netlify, Supabase or GitHub, and some don't apply. Building infrastructure for those last ones would add cost and new ways to fail, with no benefit.

**Key:**
- **In place**: already built into the site.
- **Added**: added on 20 October 2026.
- **Provider**: handled by Netlify, Supabase or GitHub.
- **Not needed**: doesn't apply at this size, with the reason.
- **To do**: a step for the owner.

## How the site is built (for context)

| Part | What it is |
|---|---|
| Pages | Plain HTML, CSS and JavaScript built by `build.py`, served from Netlify's global CDN. The app is the same site, installed (PWA). |
| Server functions | `/api/enquiry`, `/api/challenge`, `/api/push`, `/api/health`, plus `event-notices`, a daily scheduled job. Code is in `server/`. |
| Database and sign-in | Supabase (Postgres) with row-level security. Clients sign in with an emailed link. |
| Email | Resend sends enquiry emails. Outlook is the inbox. |
| Code and releases | GitHub (`KwaziKhumalo/khumalo-website`). Every merge to `main` deploys automatically on Netlify. |

## Traffic, scaling and performance

| # | Item | Status | How it is handled |
|---|---|---|---|
| 1 | Rate limiting | In place | Netlify's edge rate-limits the functions (20–30 requests a minute per visitor). Per-visitor and per-email limits in `server/guard.mjs`. Database limits in `guard.sql`. Daily email, notification and event-notice caps. |
| 2 | Caching | In place | CDN caching. Assets cached for 30 days. The app keeps pages and assets offline, and a saved page under a day old opens instantly and refreshes in the background. |
| 3 | Load balancing | Provider | Netlify's CDN and function platform spread requests across servers and regions. |
| 4 | Reverse proxies | Provider | Netlify's edge sits in front of everything (TLS, routing, headers, redirects). |
| 5 | API gateways | Provider | Netlify routes `/api/*` to the functions, with rate limits, body-size limits and method checks in each function. |
| 45 | Autoscaling | Provider | Netlify functions scale automatically with traffic, and Supabase manages the database. |
| 46 | Horizontal scaling | Provider | Same as autoscaling: more function instances, no servers to add. |
| 47 | Vertical scaling | Not needed | No servers of our own. If the database grows, Supabase's compute size can be raised in its dashboard. |
| 48 | CDN | Provider | Netlify's global CDN serves every page and file. |
| 49 | Edge caching | Provider | Netlify caches at its edge, and our headers set how long. |
| 50 | Cache invalidation | In place | Netlify clears its cache on every deploy. The app's offline store has a version number (`sw.js`) that is bumped on changes. Because assets are cached for 30 days, a changed image needs a new file name (as with the iPhone icon). |
| 89 | Cold starts | In place | The functions are small, with one dependency, so cold starts are well under a second. Pages don't need functions at all. |
| 90 | Serverless limits | In place | Request bodies are capped at 20 KB, outgoing calls time out at 8 seconds (under Netlify's 10-second limit), and the daily job is capped at 8 notices per run. |
| 91 | Latency | In place | Static pages from the nearest CDN location, compressed images, fonts on our own domain (no third parties), and the app's instant offline copies. |
| 92 | Throughput | Provider | CDN capacity is far beyond this site's needs. Function throughput is limited on purpose by the rate limits. |
| 93 | P99 latency | Not needed | Measuring it needs paid analytics or tracing. Pages are static, so the slowest loads come from the visitor's network, not our code. |
| 94 | Tail latency | In place | Timeouts and capped retries stop one slow provider from holding up a request. |
| 44 | Backpressure | Added | Notifications go out 25 at a time. Rate limits, daily caps and the 8-notices-per-run cap stop floods. |

## Reliability: failures, retries and consistency

| # | Item | Status | How it is handled |
|---|---|---|---|
| 10 | Circuit breakers | Not needed | With so few outgoing calls, timeouts plus capped retries do the same job. If a provider is down, the visitor gets a clear "try again" message instead of a hang. |
| 11 | Timeouts | Added | Every call to Supabase, Resend, the events feed and push services times out after 8 seconds (`server/http.mjs`). |
| 12 | Retries | Added | Up to 2 retries, only for network errors and 429/502/503/504, and only for requests that are safe to repeat. |
| 13 | Exponential backoff | Added | Waits of 0.3 s, then 0.6 s, plus random jitter, and the provider's `Retry-After` is honoured. |
| 14 | Idempotency | Added | Each enquiry email carries an `Idempotency-Key`, so a double tap sends one email. Each CAPTCHA puzzle works once. Notification sign-ups are upserts. Each event notice is claimed in `event_notices` before sending, so it goes out once. |
| 15 | Message queues | Not needed | Nothing needs queuing at this volume. Database webhooks and the daily job cover the background work. |
| 16 | Pub/Sub | In place | App notifications are publish/subscribe by topic: international, South Africa, local motorsport, news and commission. |
| 17 | Event-driven architecture | In place | A new commission update in the database fires a webhook, which notifies that client's phone. |
| 18 | Distributed transactions | Not needed | No operation writes to two systems that must succeed or fail together. |
| 19 | Saga pattern | Not needed | Same reason: no multi-step, multi-service transactions. |
| 20 | Dead letter queues | Not needed | No queue. Failed deliveries are counted in the function logs, and expired phones are removed automatically. |
| 21 | Cron jobs | In place | `event-notices` runs daily at 08:00 Cape Town time. The weekly "events finder" task opens a pull request for review. |
| 22 | WebSockets | Not needed | Nothing on the site needs a live two-way connection. Web Push delivers notifications instead. |
| 23 | Long polling | Not needed | Same reason. |
| 24 | Server-sent events | Not needed | Same reason. |
| 33 | Leader election | Not needed | There's only one scheduled job, run by Netlify's scheduler, and its notices are claimed in the database so they can't double up. |
| 34 | CAP theorem | Provider | The database is a single Supabase Postgres (consistent). The CDN copies of pages are eventually consistent, refreshed on each deploy. |
| 35 | Eventual consistency | In place | The app may show a saved page for up to a day while it fetches the new one in the background. The portal always reads live data. |
| 36 | Optimistic locking | Not needed | Clients only edit their own saved builds, and only staff post commission updates, so there are no simultaneous edits to the same record. |
| 37 | Pessimistic locking | Not needed | Same reason. |
| 38 | Distributed locks | In place | The `event_notices` primary key acts as a lock: the first run to claim a notice sends it, and any other run skips it. |
| 39 | Race conditions | In place | Notices are claimed before sending, CAPTCHA puzzles are single-use, upserts replace check-then-insert, and the database enforces uniqueness. |
| 40 | Deadlocks | Not needed | No code takes several locks at once. |
| 41 | Memory leaks | In place | Functions are short-lived, and the in-memory rate-limit and puzzle stores are pruned (`guard.mjs`). |
| 42 | Garbage collection | Provider | Handled by Node.js. Nothing to tune at this size. |
| 43 | Thread safety | Provider | Node.js runs one thread per instance. Shared state lives in the database, which handles concurrency. |
| 95 | Network partitions | In place | If a provider can't be reached, requests time out, retry safely, then show a friendly error. The app still works offline from its saved pages. |
| 96 | Clock skew | In place | Puzzle expiry and rate limits use only the server's own clock. Event dates are worked out in Cape Town time. |

## Data and database

| # | Item | Status | How it is handled |
|---|---|---|---|
| 25 | Database indexing | Added | `supabase/indexes.sql` indexes builds and commissions by client, updates by commission, and notification topics. |
| 26 | Query optimisation | In place | The portal loads everything in three queries, with updates fetched together with their commissions. Notification audiences are filtered inside the database. |
| 27 | N+1 queries | In place | Avoided: commission updates come in the same query as the commissions (a nested select), not one query per commission. |
| 28 | Connection pooling | Provider | Functions talk to the database over Supabase's REST API, which pools connections, so they can't run out. |
| 29 | Read replicas | Not needed | Traffic is tiny. Supabase can add replicas on paid plans if ever needed. |
| 30 | Sharding | Not needed | Tables will stay small (clients, builds, subscribers) for years. |
| 31 | Partitioning | Not needed | Same reason. |
| 32 | Replication | Provider | Supabase manages the database's storage durability. Pages and files are replicated across Netlify's CDN and stored in GitHub. |
| 81 | Database migrations | In place | Every change is a SQL file in `supabase/`, safe to run again. Run in order: `schema.sql`, `newsletter.sql`, `guard.sql`, `push.sql`, `indexes.sql`. |
| 82 | Schema versioning | In place | The SQL files are versioned in Git with the code that uses them. |
| 84 | Backups | To do | Website code and content: GitHub holds every version. Database: Supabase's free plan doesn't include restorable backups. Either export the tables now and then (Supabase → Database → Backups, or Table Editor → export CSV), or move to the Pro plan for daily backups. An automatic encrypted weekly export can be added on request. |

## Releases and change management

| # | Item | Status | How it is handled |
|---|---|---|---|
| 6 | CI/CD | Added | GitHub Actions (`.github/workflows/checks.yml`) runs the server tests, checks the site builds, and scans for leaked keys on every pull request. Netlify deploys every merge to `main` automatically. |
| 7 | Docker | Not needed | No servers or containers to package. Netlify builds and runs the functions. |
| 8 | Kubernetes | Not needed | Same reason. It would cost money and add complexity with no benefit here. |
| 9 | Service discovery | Not needed | Only a handful of fixed services, reached at fixed addresses. |
| 51 | Feature flags | In place | Features switch on only when their keys are set (email, notifications, the database). Limits are configurable (`ENQUIRY_DAILY_CAP`, `PUSH_DAILY_CAP`). App-only features switch on in the installed app. |
| 52 | Blue-green deployment | Provider | Netlify deploys are atomic: the new version is fully built, then switched in at once, with the old one kept. |
| 53 | Canary releases | Provider | Every pull request gets a private Netlify preview to test before it goes live. Percentage rollouts are a paid feature and not needed. |
| 54 | Rolling deployments | Not needed | Atomic deploys replace this. |
| 55 | Rollbacks | Provider | One click: Netlify → Deploys → pick an earlier deploy → "Publish deploy". |
| 101 | Webhooks | In place | The Supabase webhook for commission updates is checked with a shared secret, compared in constant time. |
| 102 | API versioning | Not needed | The functions serve only this website, which is always deployed together with them. |
| 103 | Semantic versioning | Not needed | There's no public library or API. The app's offline store has its own version (`kh-v6`). |
| 104 | Infrastructure as code | In place | Hosting, headers, redirects, rate limits and schedules are in `netlify.toml` and the function files, and the database in SQL files, all in Git. |
| 105 | Terraform | Not needed | `netlify.toml` and the SQL files already describe the setup. |
| 106 | Helm charts | Not needed | No Kubernetes. |
| 107 | Build caching | In place | CI caches npm downloads. The site build takes under a second. |
| 108 | Dependency hell | Added | There's one server dependency (web-push, pinned) with a lockfile. Dependabot checks monthly for security updates and opens a pull request. |

## Health, monitoring and incidents

| # | Item | Status | How it is handled |
|---|---|---|---|
| 56 | Health checks | Added | `GET https://khumalo.co/api/health` returns 200 when email, notifications and the database are all working, or 503 with what's wrong. It never shows keys or data. |
| 57 | Liveness and readiness probes | Not needed | These are Kubernetes probes. `/api/health` serves the same purpose here. |
| 58 | Monitoring | To do | Create a free monitor on UptimeRobot or Better Stack for `https://khumalo.co/` and `https://khumalo.co/api/health`, every 5 minutes, with email alerts. |
| 59 | Logging | Provider | Netlify keeps function logs (including the daily event job's results), and Supabase keeps database and sign-in logs. No visitor tracking. |
| 60 | Distributed tracing | Not needed | There are too few moving parts for tracing to be worth it. |
| 61 | Metrics | Provider | Netlify shows function calls and bandwidth, Supabase shows database use, and Resend shows emails sent. |
| 62 | Alerts | To do | The uptime monitor (above) emails you if the site or `/api/health` fails. Turn on Netlify's "deploy failed" email and Supabase usage emails. |
| 63 | SLOs | In place | Targets: the site available 99.9% of the time (in line with Netlify's CDN); enquiries delivered or a clear error shown within 10 seconds; notifications sent within a minute. |
| 64 | SLIs | In place | Measured by uptime-monitor availability, `/api/health` status, and function logs (enquiry `delivered` vs `send_failed`, notices sent vs failed). |
| 65 | Error budgets | Not needed | Only useful with frequent releases to slow down. If the monitor shows repeated failures in a month, pause changes and fix first. |
| 66 | Observability | In place | Health check, provider logs and dashboards, and the uptime monitor. |
| 109 | Production incidents | In place | See the runbook below. |
| 110 | On-call | To do | You are on call. The uptime monitor and Netlify emails go to you. |
| 111 | Postmortems | In place | After any outage, write a short note: what happened, impact, cause, fix, and what will stop it recurring. Keep it in the Journal drafts or the repo. |
| 87 | Chaos engineering | Not needed | Deliberately breaking things is for large systems with teams. Each failure path is tested in code instead: provider down, timeouts, expired phones, retries. |
| 88 | Cost optimisation | In place | Free tiers everywhere, with hard caps (emails, notifications, notices). Supabase and Netlify pause rather than bill on free plans. |
| 83 | Disaster recovery | In place | Everything except the database can be rebuilt from GitHub in minutes: connect a new Netlify site, set the env vars, point the domain. Database: restore from your latest export (see Backups). |
| 85 | Failover | Provider | The CDN serves from other locations if one fails. The database is single-region on the free plan. |
| 86 | Multi-region deployment | Provider | Pages are multi-region through the CDN. A multi-region database isn't needed. |

## Security

| # | Item | Status | How it is handled |
|---|---|---|---|
| 67 | Secrets management | In place | Keys live only in Netlify's environment variables, never in the code. CI scans every change for leaked keys. The VAPID private key is held offline. |
| 68 | IAM | In place | Visitors' browser key can only do what row-level security allows (clients see only their own records). The secret key is used only inside server functions. Staff actions need `is_staff`. Turn on two-factor sign-in for GitHub, Netlify, Supabase, Resend and Outlook. |
| 69 | OAuth | Not needed | Clients sign in with emailed links, not "Sign in with Google". Your provider accounts should use two-factor sign-in. |
| 70 | JWT rotation | Provider | Supabase sign-in tokens expire after an hour and refresh tokens rotate. Rotate the Supabase secret key in its dashboard if it is ever exposed, then update Netlify. |
| 71 | TLS | Provider | HTTPS everywhere (Let's Encrypt via Netlify), with HSTS forcing HTTPS for a year. |
| 72 | Encryption at rest | Provider | Supabase encrypts the database at rest. GitHub and Netlify encrypt stored data. |
| 73 | Encryption in transit | In place | HTTPS only, including every call to Supabase, Resend and the push services. Notification contents are end-to-end encrypted to the phone (Web Push). |
| 74 | WAF | Provider | Netlify's edge filters malformed traffic. Our own checks: origin, size, type, method, CAPTCHA, rate limits. A full paid WAF isn't needed. |
| 75 | DDoS protection | Provider | Netlify's network absorbs volumetric attacks. Rate limits and caps stop a flood from costing money. |
| 76 | CORS | In place | The functions send no CORS headers, so other websites' scripts can't read their responses, and requests from other origins are refused. |
| 77 | CSRF | In place | Origin checks on every function, JSON-only bodies, and no cookie-based sign-in (tokens are sent explicitly), so other sites can't act as a signed-in client. |
| 78 | SQL injection | In place | No SQL is built from visitor input. The database is reached through Supabase's API with URL-encoded parameters, and row-level security is a second barrier. |
| 79 | XSS | In place | A strict Content Security Policy (scripts only from khumalo.co, no inline scripts), and all user-supplied text is shown as text, never as HTML. |
| 80 | SSRF | In place | The server only calls fixed addresses. Push subscriptions must point to Apple, Google, Mozilla or Microsoft push services, or they're refused. |
| 97 | DNS | To do | At your domain registrar, turn on the transfer lock and DNSSEC (if offered) for khumalo.co, and make sure the domain auto-renews. |
| 98 | TCP vs UDP | Provider | Handled by the CDN. Modern browsers may use HTTP/3 (over UDP) where Netlify's edge offers it. |
| 99 | HTTP/2 and HTTP/3 | Provider | Netlify serves HTTP/2, and HTTP/3 where available. Nothing to configure. |
| 100 | gRPC | Not needed | Browsers talk HTTPS and JSON. gRPC is for service-to-service traffic in large back ends. |

## Runbook: what to do when something breaks

| Symptom | Check | Fix |
|---|---|---|
| Site down or old version showing | Netlify → Deploys | Re-publish the last good deploy (rollback). If the latest deploy failed, open its log. |
| Enquiry form says "not sent" | `/api/health` → `email`; Resend dashboard | Check that `RESEND_API_KEY` is set and the domain is still verified, then trigger a deploy. |
| Notifications not arriving | `/api/health` → `notifications`, `database`; Netlify function logs for `push` and `event-notices` | Check the VAPID keys and `SUPABASE_SERVICE_ROLE_KEY`. On iPhone, the app must be installed (iOS 16.4+). |
| A key was exposed | Which key? | Rotate it at the provider (Supabase, Resend), update Netlify's environment variables, and redeploy. VAPID keys: generate new ones; subscribers will need to turn notifications on again. |
| Flood of spam enquiries | Resend dashboard, function logs | Lower `ENQUIRY_DAILY_CAP` in Netlify and redeploy. The CAPTCHA and rate limits already apply. |
| Database problem | Supabase dashboard → Logs | Restore from your latest export. If needed, contact Supabase support. |
