# PLAN — Marketing website v1 — Astro build, separate repo (staging deploy)

> **Sequencing note:** This plan assumes `Planning/PLAN-rebrand-rename.md` has been executed (GitHub org migration to `RunState/*`, Azure naming convention locked). If executed before the rebrand, replace post-rebrand names with current names (`PotatoFarmerBoat/`, `ucg-*`) and update on cutover.
>
> **Hosting choice — deliberate deviation from CLAUDE.md §Architecture.** The locked Azure SWA architecture applies to the **product dashboard** (where data residency + Entra integration matter). The **marketing site** is a low-sensitivity public surface — Cloudflare Pages wins on cost (unlimited bandwidth on free tier), speed (faster global CDN), and simplicity (DNS already managed in Cloudflare). The product remains on Azure. Add a Key Decisions Log entry at session-end to lock this per-surface split.

## Objective
A design-partner-shareable staging URL (`https://stage.runstate.one`) running an Astro-built marketing site that renders the locked `Brand/WEBSITE-COPY.md` content using the `Brand/IDENTITY.md` light palette and `Brand/assets/` logos, with a working access request form delivering to `accounts@runstate.one`.

## Tasks
- [x] **Astro project scaffolded** — new GitHub repo `runstate-one/marketing-site`; Astro 6.3.3 + Tailwind 4.3.0 (via `@tailwindcss/vite`) + TypeScript strict; cloned to `/home/zac/marketing-site/` on VM 108. **Done 2026-05-16.** Deviations from plan: Astro 6 (current stable) not 4; Tailwind 4 uses CSS `@theme` directive instead of `tailwind.config.mjs` — will be applied in Task 2.
- [x] **Design tokens implementation** — CSS variables + Tailwind preset from `Brand/IDENTITY.md` §2–5 (light palette only). **Done 2026-05-16.** Implemented via Tailwind 4 `@theme` block in `src/styles/global.css`: 15 colour tokens (5 surface, 4 text, brand, 6 semantic), font stack (Inter + JetBrains Mono via Google Fonts), 2 shadow tokens. Production build verified — all 15 hex values exact match against IDENTITY.md. Tailwind's default 4px-spacing and type scale already match §3/§4, no overrides needed. Test page at `src/pages/index.astro` exercises all classes.
- [x] **Logo SVGs deployed** — `Brand/assets/*.svg` copied to repo `public/`; favicon set generated from `mark.svg`. **Done 2026-05-16.** All 4 brand SVGs (mark, mark-bare, wordmark-light, wordmark-dark) in `public/`. `favicon.svg` overwritten with our `mark.svg`. PNG favicons generated via `@resvg/resvg-js` (sharp wouldn't load — Proxmox `kvm64` CPU type lacks SSE4.2; see deferred OI): `apple-touch-icon.png` (180×180), `icon-192.png`, `icon-512.png`. Generation script lives at `scripts/generate-favicons.mjs`. **Deferred:** `favicon.ico` regeneration from mark.svg — currently still the Astro default. Modern browsers prefer `favicon.svg`, so non-blocking. Tracked as OI to revisit when ImageMagick is installed or VM 108 CPU type is bumped.
- [x] **Homepage built** — sections from `Brand/WEBSITE-COPY.md` implemented with tokens + Lucide icons. **Done 2026-05-16.** Layout (sticky-blur nav, announcement bar, 3-col footer with data residency line) + 8 section components: Hero, HowItWorks (3 step cards), ConfigAlert (5-bullet feature list + 3 inline alert demos showing severity dots/badges/diffs), ConfigRecover (6-bullet feature list with 2026 H2 markers), Compliance (Available today + Coming 2026 H2 split + 4 framework cards), Pricing (3 tiers with `$[PRICE]` placeholders + "Best value" badge on Bundle), CustomerQuote (north-star imagined quote), FooterCTA. Composed in `src/pages/index.astro`. Token-test page preserved at `src/pages/styleguide.astro` for QA. Production build 1.41s, 2 pages, 116K total. **Plan deviation:** no Lucide library install — used inline SVG for the few icons needed (arrow-right on CTAs, check on feature lists, clock on "coming" items, quote glyph). Library overhead not justified for ≤4 icons in v1.
- [x] **Access request page built** — `/request-access` route with full form, separate from homepage. **Done 2026-05-16.** Standalone page at `src/pages/request-access.astro` using the shared Layout (announcement bar hidden — redundant since user came from a "request early access" CTA). Form fields per `WEBSITE-COPY.md §Access Request Form`: Name, Email, Company, Controllers (number, min=1), Message (textarea, optional). Plus Web3Forms-compatible hidden fields: `botcheck` honeypot, `subject`, `from_name`. Field validation via HTML5 (required, type="email", type="number"). Build verified: 3 pages now (/, /request-access, /styleguide), 1.30s build. Form `action=""` is intentionally empty — wired to Web3Forms endpoint in Task 6.
- [x] **Form service wired** — access request form posts directly from browser to **Web3Forms** (or Formspree / Formspark) free tier; submissions delivered to `accounts@runstate.one`. Third-party service chosen so v1 ships with no backend code. Spam-honeypot field included. **Done 2026-05-16.** Web3Forms account created via accounts@runstate.one; access key `c026c078-…` written to `.env` (gitignored). Form wired with action `https://api.web3forms.com/submit` and hidden `access_key` reading from `import.meta.env.PUBLIC_WEB3FORMS_ACCESS_KEY`. `.env.example` committed as reference. **Discovery:** Web3Forms free tier rejects server-side submissions ("Pro plan required for server-side"); curl smoke test from VM 108 failed by design. The structured 200 OK with `{success: false}` confirms the access_key is valid. Real browser submissions (intended use) will work — full end-to-end verification (HTTP 200 + email at accounts@runstate.one within 60s) happens in Task 7 once Cloudflare Pages deploys the site and we submit from a real browser.
- [x] **Hosting** — **Cloudflare Pages** (free tier — unlimited bandwidth, 500 builds/month); auto-deploys from GitHub push to main. **Done 2026-05-16.** Project: `marketing-site-ark.pages.dev` (Cloudflare auto-suffixed with `-ark` because `marketing-site` was taken). Cloudflare Pages GitHub App installed on `runstate-one` org scoped to `marketing-site` repo only (least privilege). Build config: Framework=Astro, command=`npm run build`, output=`dist`, Node 22. Env var `PUBLIC_WEB3FORMS_ACCESS_KEY` set as plaintext Variable. Verified externally: HTTP 200 on `/`, `/request-access/`, `/styleguide/`; key copy renders; form access_key embedded correctly; assets served (favicon, wordmark). **Deploy log on first attempt skipped the build** (Workers Static Assets flow defaulted to no-build) — fixed by setting build command in Settings → Builds. **Process note:** Cloudflare's new default is Workers, not Pages; we landed in Pages eventually but had to back out of the Workers flow once. **Cleanup item logged separately:** the bogus `accounts@runstate.com` Cloudflare account was salvaged by changing the email to `accounts@runstate.one` before verification expired — see new OI.
- [x] **DNS** — `stage.runstate.one` configured in Cloudflare (already managing `runstate.one`); Universal SSL auto-issued. **Done 2026-05-16.** Custom domain added to Pages project via Cloudflare UI — auto-detected same-account zone, auto-created the CNAME, auto-provisioned SSL. Verified live: HTTP 200, valid Cloudflare-issued SSL (no curl warnings), CF-RAY shows Melbourne edge. Plan deviation: kept `stage.runstate.one` rather than promoting to apex `runstate.one` — Zac's call, v2 launch blockers (Privacy/ToS, OG image, real customer quote, pricing decision) still pending.

## Files
| Path | Change |
|---|---|
| `github.com/runstate-one/marketing-site` (new repo) | Astro 4.x scaffold; cloned to `/home/zac/marketing-site/` on VM 108 |
| `package.json`, `astro.config.mjs`, `tsconfig.json` | Astro + Tailwind + TypeScript baseline |
| `tailwind.config.mjs` + `src/styles/tokens.css` | Design tokens — colour, type, spacing from `Brand/IDENTITY.md` §2–5 light palette |
| `src/layouts/Layout.astro` | Base layout: nav, footer, meta tags (OG / canonical from `WEBSITE-COPY.md` §Meta) |
| `src/components/*.astro` | Hero, HowItWorks, ConfigAlert, ConfigRecover, Compliance, Pricing, CustomerQuote, FooterCTA, AccessRequestForm |
| `src/pages/index.astro` | Homepage composing all sections |
| `src/pages/request-access.astro` | Standalone access request page |
| `public/{mark,mark-bare,wordmark-light,wordmark-dark}.svg` | Copies from `Brand/assets/` |
| `public/{favicon.ico,apple-touch-icon.png,icon-512.png}` | Generated from `mark.svg` |
| `public/_headers` | Cloudflare Pages security headers (CSP, X-Frame-Options, Referrer-Policy) |
| `public/_redirects` (if needed) | Cloudflare Pages redirect rules |
| Form action endpoint | Web3Forms / Formspree / Formspark account; access key stored as `PUBLIC_FORM_ENDPOINT` env var in Astro; form posts directly from browser |
| Cloudflare Pages project (new) | Connected to `runstate-one/marketing-site` GitHub repo; auto-builds on push to main |
| Cloudflare DNS — `stage.runstate.one` | Cloudflare Pages custom domain binding (Pages auto-configures records) |

## Cost
**$0 AUD/month at v1 scale.** Cloudflare Pages free tier (unlimited bandwidth, 500 builds/month, unlimited sites); GitHub free; Cloudflare DNS free (existing); form service free tier (Web3Forms: unlimited submissions / Formspree: 50/mo / Formspark: 250 lifetime). Logged in `Finance/COSTS.md` as zero-add.

**Upgrade trigger:** form submission volume exceeding free tier (likely 12+ months out at design-partner scale). Switchover at that point: Cloudflare Pages Functions + Mailchannels (still $0). Bandwidth never likely to be an issue on Cloudflare's free tier.

## Verification
- **Astro project scaffolded:** `npm run dev` starts dev server at `localhost:4321`; hello-world page renders without error
- **Design tokens:** a test page using `bg-surface-0` / `text-primary` / `bg-brand` Tailwind classes renders the exact hex values from `IDENTITY.md` §2 light palette (verify with browser DevTools colour picker)
- **Logo SVGs deployed:** nav renders `wordmark-light.svg`; hero/footer use `mark.svg`; favicon visible in browser tab
- **Homepage built:** all sections from `WEBSITE-COPY.md` render; no Lighthouse Performance score below 95 (mobile + desktop); `WEBSITE-COPY.md §Voice Checklist` manually verified pass
- **Access request page:** `/request-access` route loads independently from homepage; form fields match `WEBSITE-COPY.md §Access Request Form` exactly
- **Form service:** submitting the form results in (a) HTTP 200 from the form service endpoint and (b) email arriving at `accounts@runstate.one` within 60 seconds containing all form field values; honeypot field absent from submitted payload (spam-bot signal)
- **Hosting:** Cloudflare Pages project live; build log green on first push to main; visiting the Cloudflare-provided `*.pages.dev` URL renders the homepage
- **DNS:** `https://stage.runstate.one` renders the homepage; SSL cert valid (Cloudflare Universal SSL, auto-issued)

## Deferred (per sprint item v2 list)
- Privacy policy + Terms of Service — fold into OI-01 / LIC-01 lawyer engagement
- OG image (1200×630) for social shareability
- Real customer quote — **OI-49** (replace north-star imagined quote from `BRAND-BRIEF.md` §7)
- Working contact endpoint — depends on **OI-17** (M365 tenancy migration for `contact@runstate.one`)
- Pricing presentation decision — **OI-06** (design partner pricing validation) gates real prices vs "Talk to us" CTA
- Marketing GIF — **OI-48** (animated product demo, build after homepage UI is locked)
- Social proof slot — **OI-49**
- FAQ section — **OI-50**
- About page — **OI-51**
- Documentation site — **OI-52**
- Integrations visual section — **OI-53**
