# Compliance overview — khumalo.co

Last reviewed: 19 October 2026. This is a working summary, not legal advice. Have a South African attorney review the legal pages before launch, and ask a specialist before you trade with consumers in another country.

No website can be guaranteed free of legal risk. What follows is what applies to Khumalo today, what the website already does, and what still needs a person (not code) to do.

## Privacy and data protection

| Law | Applies? | Status on the site |
|---|---|---|
| **POPIA** (South Africa) | Yes, always | Privacy Policy, Information Officer named, consent on forms, minimal data, retention periods, Information Regulator details. **To do:** register the Information Officer with the Information Regulator (free, online eServices portal). |
| **GDPR** (EU/EEA) and **UK GDPR** | When EU/UK residents use the site or subscribe | Legal bases, all data-subject rights, international transfer safeguards (SCCs/DPF), complaint to local authority, no tracking, no cookies. An EU/UK *representative* (GDPR art. 27) is generally not required while EU/UK use is occasional; revisit if you start marketing to Europe. |
| **California CCPA/CPRA** and other US state laws | Only above their thresholds (for California, roughly US$26 million in annual revenue, or large volumes of personal data); voluntary today | Policy states we do not sell or share data, honours Global Privacy Control, lists rights. The "US$25,000 / €20m per violation" style fines are for businesses that collect and misuse data; the site collects almost nothing and tracks nobody. |
| **ePrivacy / cookie rules** (EU, UK PECR, POPIA) | Yes | No cookies, no analytics, no third-party scripts. Local storage only for features the visitor uses (saved builds, dark mode, client sign-in), which are exempt. **No cookie banner is needed.** If you ever add analytics, use a cookie-free tool or add consent first. |
| **Push notifications** (POPIA, GDPR/PECR, ePrivacy) | Yes, for app users who opt in | Permission asked by the phone, topics chosen by the user, no advertising, off at any time; Privacy Policy explains the push subscription and push services. |
| **Email marketing**: POPIA s69, GDPR/PECR, US CAN-SPAM, Canada CASL | Yes, for the Journal newsletter | Opt-in with an unticked box, consent recorded, purpose stated. **Every email you send must:** identify Khumalo, include a working unsubscribe method, and include a postal address (CAN-SPAM). |

## Consumer and e-commerce law

| Law | Status |
|---|---|
| **ECTA s43** (South Africa) | Business details on the Terms page: registered name, registration number 2025/568081/07, director, email, Information Officer. **Still needed:** physical address and address for legal notices; phone number if you want one shown. |
| **Consumer Protection Act** (South Africa) | No sales or payments on the site, no unsupported claims, concept/render disclaimers, no fake reviews. Complaints route via MIOSA for sourcing and restoration. |
| **EU/UK consumer law** (distance selling) | Not triggered: nothing is sold online. Terms keep foreign consumers' mandatory rights. |
| **Advertising standards** (ARB in SA, FTC in the US) | Claims are marked "planned" or "concept"; no performance figures until measured. Keep it that way. |

## Accessibility

| Standard | Status |
|---|---|
| **WCAG 2.1 AA** (basis for the ADA in the US, the European Accessibility Act, EN 301 549) | Automated axe-core audit: 0 violations on every page, desktop and phone. Keyboard-only use, focus outlines, alt text, contrast, reduced motion. Accessibility statement at /accessibility. Manual testing with a screen reader is still recommended once a year. |

## Security

Done on the website: HTTPS only (HSTS), a strict Content Security Policy, no third-party scripts, clickjacking protection, `security.txt`, server-side validation and spam protection on forms, row-level security in the database (visitors can only add, never read), secret keys kept out of the code.

## Abuse protection and cost controls

| Control | Where | What it does |
|---|---|---|
| **Rate limiting (edge)** | Netlify rule on `/api/enquiry` and `/api/challenge` | At most 20 requests a minute per visitor; Netlify returns 429 before the function runs. Available on all Netlify plans. |
| **Rate limiting (app)** | `server/guard.mjs` | 5 enquiries per 10 minutes per visitor, 3 an hour per email address. |
| **Usage quota / cost ceiling** | `ENQUIRY_DAILY_CAP` (default 50) | Hard limit on enquiry emails sent per day, below Resend's free 100/day, so a flood can never cost money. |
| **CAPTCHA** | Invisible proof-of-work (ALTCHA-style) | Every enquiry must solve a signed puzzle (about 0.2–0.6 s in a browser). Free, no third party, no cookies, nothing for visitors to click. Plus a hidden honeypot field and a minimum time on the page. |
| **Origin check** | `server/guard.mjs` | Only pages on khumalo.co (and Netlify/Vercel previews) can call the functions. |
| **Request throttling (browser)** | Newsletter, sign-in, enquiry | Buttons lock while sending; newsletter allows one try every 20 s and 3 per visit; sign-in links at most once a minute. |
| **Database limits** | `supabase/guard.sql` (run once) | Newsletter: at most 30 sign-ups per 10 minutes and 300 a day; saved builds: 50 per client, 20 an hour. Applies even if someone calls the database directly. |
| **Sign-in limits** | Supabase → Authentication → Rate Limits | Set "emails sent per hour" to about 30 and keep the default OTP limits. Sign-ups are off (invitation only). |
| **Spend caps** | Your accounts | Netlify free and Supabase free plans pause instead of billing; Resend free has hard daily/monthly caps. If you upgrade, keep Supabase's "Spend cap" on and set Netlify usage alerts. Turn on two-factor sign-in everywhere. |
| **App notifications** | `server/push-core.mjs`, `server/events-core.mjs` | Opt-in only, per topic; 10 sign-ups per 10 minutes per visitor; staff sends capped at 10 a day; automatic event notices capped at 8 a day and never repeated; only real browser push services accepted; expired subscriptions deleted. Web Push itself is free. |
| **Bandwidth** | Site | Films load only when played (the home film is desktop-only and skipped on data saver); images compressed; the installed app caches files so repeat visits use less data. |

## SOC 2, AICPA SOC and ISO 27001

These are **certifications of a whole organisation**, not features of a website. They cannot be "added" to a site, and the site must never claim them until an audit has actually been passed (claiming them falsely is misleading advertising).

- **SOC 2** (an AICPA SOC report) is an audit by a licensed CPA firm of how a *service provider* protects its customers' data. It is expected of SaaS and cloud companies selling to other businesses. Khumalo is a car maker with a brochure website, so no client will reasonably expect it. Rough cost: tens of thousands of US dollars and 6–12 months.
- **ISO/IEC 27001** is a certified information security management system, audited by an accredited certification body. Same position: useful later if Khumalo handles large volumes of client data or supplies large corporates, not needed now. Rough cost: several hundred thousand rand including consultancy and audits.
- **What to do instead, now:** use providers that already hold these certifications. Netlify, Supabase, Resend and Microsoft all have SOC 2 Type II, and several have ISO 27001. Turn on two-factor sign-in for every account (GitHub, Netlify, Supabase, Resend, Outlook, Instagram), keep the Supabase secret key private, and limit who has admin access.

## Other

- **Intellectual property:** register the KHUMALO name and crest as trade marks with CIPC (and WIPO/Madrid for other countries before selling there). Keep licences for the AI tools used to make renders, film, music and the 3D model.
- **Trade mark notice:** game screenshots on the eSports page show other manufacturers' cars; a notice is in place.
- **Records:** keep consent records for newsletter subscribers (the database stores them).

## Engineering safety nets

The full register of reliability and security practices (rate limiting, timeouts, retries, idempotency, CI, health checks, backups, monitoring, OWASP protections and the rest), with what is in place, what the providers handle and what does not apply, is in [OPERATIONS.md](OPERATIONS.md), together with the incident runbook.
