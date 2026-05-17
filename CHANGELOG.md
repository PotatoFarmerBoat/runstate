# CHANGELOG — RunState (formerly UniFi Config Guard)

> Claude Code updates this file at the end of every session.
> Format: newest entries at the top.
> This is the project memory — if you want to know what happened and why, read this.

---

## [2026-05-17] — Session 10: GitHub migration to `RunState` org + CI cleanup

### What was done
- **GitHub rename-swap executed** — `RunState` user account → `runstate-accounts` (kept dormant); `runstate-one` org → `RunState`; `PotatoFarmerBoat/unifi-config-guard` repo transferred + renamed to `RunState/runstate` in a single GitHub operation. Path chosen because GitHub has removed the self-service "Transform user account into organization" feature. Same end state as conversion would have produced, entirely self-service, reversible at every step.
- **VM 108 working tree migrated** — `/home/zac/unifi-config-guard/` → `/home/zac/runstate/`; git remote updated to `git@github.com:RunState/runstate.git`; `git pull` verified clean.
- **Cloudflare Pages survived org rename** — GitHub integration keyed by repo ID, not URL. Verified via empty test commit `7de24bb` on `marketing-site`; deploy triggered cleanly to `stage.runstate.one`.
- **CI healed** — `Test and Deploy` workflow had been failing on every push since 2026-05-15 because the Azure CI service principal couldn't see any subscriptions (Azure dev torn down 2026-05-13). Disabled `Deploy to Azure` job and `Deploy Dashboard` workflow with `if: false` and TODO comments pointing at Sprint 5 item 6. Test job continues to run on every push. Latest commit shows green CI — `Test and Deploy: success`, `Deploy Dashboard: skipped`.
- **Actions upgraded to Node.js 24** — `actions/checkout@v4` → `@v5` and `actions/setup-node@v4` → `@v5` across both workflow files. Ahead of GitHub's 2026-06-02 forced default. No deprecation warnings in latest run.
- **Cloudflare AI bots unblocked** — diagnosed via UA test (Chrome 200, Claude-Web/anthropic-ai/ClaudeBot 403). Zac flipped the Cloudflare "Block AI bots, scrapers and crawlers" setting; re-test confirmed all six UAs (including GPTBot) return 200 with identical 36,653-byte body. Stage marketing surface is now readable by all major LLM web tools.
- **Doc updates** — CLAUDE.md (Development Environment paths, OI-19 + OI-59 closed, Key Decisions Log entry for migration, Sprint 5 item 2 status, "Last updated" stamp); Planning/PLAN-rebrand-rename.md (Phase 1 marked complete, D1 + D4 resolved).

### What this means
**Sprint 5 item 2 Phase 1 (GitHub + VM 108) is complete.** End state: `github.com/RunState/runstate` is the canonical monorepo; `github.com/RunState/marketing-site` is the marketing surface; `PotatoFarmerBoat` retains personal repos and is a non-dormant Owner of `RunState` org. CI is green on every push. Cloudflare doesn't block LLM agents from reading marketing copy. Phases 2–6 of the rebrand plan (Azure resources, npm package scope, broader CI/CD references, doc sweep, agent ingest URL) remain pending, naturally paired with Sprint 5 item 6 (Azure Container Apps re-stand-up).

### Mistake captured as memory
SCP'd a stale OneDrive copy of `deploy-functions.yml` to VM 108, clobbering 32 lines of dashboard container app deployment steps that had been added directly on VM 108 since OneDrive's last touch. Reverted via `git revert HEAD`, redid the targeted edit, pushed cleanly. Saved as `feedback-onedrive-vm108-sync.md` memory — pattern from now on is "pull VM 108 → OneDrive first, then edit, then push back" or "edit directly on VM 108 via SSH+sed."

### Decisions logged
- **GitHub migration via rename-swap** (2026-05-17 Key Decisions Log) — full migration narrative, end state, what was traded off, what survived.
- **Marketing surfaces allow AI bots** — implicit decision: RunState marketing wants to be readable by Claude/ChatGPT/Perplexity/etc. for indexing and quoting. Product dashboard (when re-stood-up) will get separate stricter protections at the zone or per-route level.

### Open items not closed today
- OI-47 (agent deployment UX) — still 🔴 Critical for design partner onboarding
- OI-12 (Ben Klason follow-up) — follow up after 2026-05-19 if no reply
- Sprint 5 item 2 Phases 2–6 — Azure resource rename, npm scope rename, CI/CD broader refs, broader doc sweep, agent ingest URL

### Sprint review (/gw-close) addendum
Ran /gw-close partial gap review on completed work. Clean for PLAN-rebrand-rename.md Phase 1 (all 7 tasks built). Two gaps surfaced on PLAN-marketing-site-v1.md §Deferred which had been ticked complete in Session 9 without proper OI tracking:
- **OI-62** — Marketing site OG image (1200×630) — 🟡 Medium
- **OI-63** — Marketing site Privacy policy + Terms of Service — 🟠 High; bundle into next external-lawyer engagement

Process gap noted: Sprint 5 items 5 and 6 ("Confirm routing/portconf restore write path", "Re-stand-up Azure dev environment") have no Spec field or OI reference. Worth tightening at next sprint planning.

### Documentation updated
- CLAUDE.md — OI-19 + OI-59 resolved, Key Decisions Log entry, Sprint 5 item 2 marked partial, Development Environment paths bumped, "Last updated" note bumped
- Planning/PLAN-rebrand-rename.md — Phase 1 marked complete, decision table reflects resolved D1 + D4
- `.github/workflows/deploy-functions.yml` — Deploy to Azure job gated; checkout + setup-node bumped to v5
- `.github/workflows/deploy-dashboard.yml` — entire deploy job gated; checkout + setup-node bumped to v5
- Memory: `feedback-onedrive-vm108-sync.md` + `MEMORY.md` index updated
- CHANGELOG.md — this entry

---

## [2026-05-17] — Session 9: Brand identity, marketing website v1 shipped to staging

### What was built
- **Brand foundation** — `Brand/BRAND-BRIEF.md` v1.0 (positioning, audience map, voice rules, competitive frame, north-star feelings); `Brand/IDENTITY.md` v1.1 (dark dashboard palette + light marketing palette, Inter + JetBrains Mono type stack, 4px spacing, Lucide icons, "theme by audience" principle); `Brand/WEBSITE-COPY.md` v1.0 (full marketing copy with Voice Checklist self-QA); `Brand/COWORK.md` workflow for claude.ai brand-asset generation
- **Logo assets** — 4 SVGs generated via claude.ai (mark, mark-bare, wordmark-light, wordmark-dark) per `Brand/logos/` prompts (Direction A "state stack" + Direction E "wordmark + accent")
- **Marketing website v1 — live at `https://stage.runstate.one`** — Astro 6 + Tailwind 4 + TypeScript scaffold, design tokens via `@theme` in CSS, 8 section components (Hero, HowItWorks, ConfigAlert with live alerts demo, ConfigRecover, Compliance, Pricing, CustomerQuote, FooterCTA), Layout with sticky nav + announcement bar + footer, Access Request page with Web3Forms-wired form. Verified end-to-end including real browser submission delivering to `accounts@runstate.one`. Trademark disclaimer in footer per `Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md` §3.
- **Hosting + DNS** — Cloudflare Pages free tier, `runstate-one/marketing-site` GitHub repo (private), `stage.runstate.one` custom domain with Cloudflare Universal SSL; per-surface deviation from CLAUDE.md §Architecture Azure SWA lock (logged in Key Decisions 2026-05-17)
- **VM 108 infrastructure fixes** — RAM bumped 1.5GB → 4GB (was supposed to be 4GB per 2026-05-08 note but reverted); CPU type bumped `kvm64` → `host` to expose Ryzen 7 5700G flags (SSE4.2/AVX/AVX2) needed by sharp and native-binary npm packages; ImageMagick installed for SVG → ICO conversion
- **Rebrand cleanup planning** — `Planning/PLAN-rebrand-rename.md` written covering 6-phase rebrand (GitHub repo, VM 108 path, npm packages, Azure resources, docs, agent config); 5 decisions (D1–D5) pending sign-off before execution
- **Operational hygiene** — `Finance/COSTS.md` updated (marketing-site stack $0/mo); 6 new OIs (OI-54..OI-59); CHANGELOG.md, OPS.md, LICENSING.md, SOFTWARE.md and OI-19 corrected for the `accounts@runstate.com` typo discovery (stranger's domain) and the `runstate-one` GitHub org name (bare `RunState` is taken by Zac's personal GitHub user account)

### What this means
**First externally-shareable surface for RunState is live.** Design-partner conversations can now point at `stage.runstate.one` instead of a deck or a verbal pitch. Form submissions go straight to `accounts@runstate.one`. The Sprint 5 branding push is half done — item 1 (marketing website) ticked complete; item 2 (rebrand cleanup) ready when Zac is. Production launch at apex `runstate.one` is held back behind v2 blockers (Privacy/ToS, OG image, real customer quote, contact endpoint, pricing decision per OI-06).

### Plan deviations recorded
- **Astro 6 / Tailwind 4** instead of plan-stated Astro 4 / Tailwind 3 — current stable; Tailwind 4 abandoned `tailwind.config.mjs` in favour of `@theme` in CSS
- **Cloudflare Pages** instead of plan-stated Azure SWA for marketing site — per-surface deviation; product dashboard remains on Azure
- **Web3Forms** form backend instead of Azure Function — browser-direct POST, no backend code
- **Inline SVG icons** instead of Lucide library install — 4 icons total, library overhead not justified
- **`stage.runstate.one`** kept (not promoted to apex `runstate.one`) — v2 blockers above pending

### Documentation updated
- CLAUDE.md — sprint item 1 ticked, Key Decisions Log entry added for per-surface hosting, OI-19 corrected (org is `runstate-one` not bare `RunState`), 6 new OIs (54–59), "Last updated" stamp bumped
- Planning/PLAN-marketing-site-v1.md — all 8 tasks ticked with deviation notes
- Planning/PLAN-rebrand-rename.md — new file
- Brand/BRAND-BRIEF.md, Brand/IDENTITY.md, Brand/WEBSITE-COPY.md, Brand/COWORK.md — new files
- Brand/logos/ — README + 2 prompt files + 4 SVG assets
- Finance/COSTS.md — marketing-site stack added ($0/mo)
- Legal/LICENSING.md — trademark section updated to "Resolved" with rebrand note
- Operations/OPS.md — GitHub row corrected, admin checklist updated for `runstate-one` org
- CHANGELOG.md — this entry

---

## [2026-05-08] — Session 8: Dashboard verified end-to-end, Phase 1 complete

### What was built
- `git pull` on VM 108 — all 22 dashboard files landed cleanly from laptop session
- `npm install` completed, dev server confirmed starting in 1256ms
- Next.js upgraded from 14.2.5 → 14.2.35 (30 patch releases of security fixes)
- `.env.local` written to VM 108 with Azure AD credentials + Neon connection string + generated NEXTAUTH_SECRET
- Redirect URI `http://localhost:3000/api/auth/callback/azure-ad` registered in Azure app registration (Web platform)
- SSH tunnel method documented (`ssh -L 3000:localhost:3000 zac@192.168.10.108`) — required because Azure requires localhost or HTTPS for OAuth redirect URIs
- Sign-in flow verified end-to-end in browser: zachary@simandl.com.au authenticated, Controllers and Recent Alerts panels rendered

### What this means
**Phase 1 MVP is complete.** Every item on the Phase 1 definition of done is ticked except "First design partner MSP onboarded". The full pipeline — poll → diff → alert → snapshot → dashboard — is working and deployed to Azure Australia East. The only remaining Phase 1 task is getting an MSP in front of it.

### Documentation updated
- CLAUDE.md — session note cleared, OI-14 resolved, sprint items ticked
- Technical/SOFTWARE.md — repo structure, Node.js version, env vars, package build order all updated to reflect actual built state
- Planning/PRODUCT.md — Phase 1 checklist ticked, status updated
- Operations/OPS.md — Clerk replaced with Entra External ID throughout, tooling stack and admin checklist updated
- CHANGELOG.md — this entry

---

## [2026-05-07] — Session 7: Company renamed, Entra External ID tenant, dashboard scaffold

### What was built
- Company name finalised: **RunState**. Products: **Config Alert** (Phase 1) and **Config Recover** (Phase 2). "UniFi Config Guard" retired — "UniFi" in product name violates Ubiquiti trademark guidelines.
- Domain registered: RunState.one
- ~~GitHub org created: github.com/RunState (via accounts@runstate.one)~~ — **Corrected 2026-05-16:** this was misreported; the bare `RunState` name on GitHub was already held by an unrelated party. Org `github.com/runstate-one` created 2026-05-16 instead. See OI-19.
- Azure subscription created under runstate.one tenancy (separate from simandl.com.au)
- Entra External ID tenant provisioned: RunState (`runstate.onmicrosoft.com`), Australia East, Go-Local data residency enabled
- App registration created: RunState Dashboard. Tenant ID + Client ID + Secret in 1Password RunState vault
- MFA Conditional Access policy enabled. Security defaults disabled. zachary@simandl.com.au excluded from MFA requirement
- Dashboard scaffold written on Zac's laptop: `packages/dashboard/` — Next.js 14, next-auth v4 (AzureAD provider), Tailwind CSS, server-component DB queries against Neon, Controllers panel + Recent Alerts feed
- Full COGS model built in Finance/COSTS.md — per-controller cost $65.48 at 1 controller, $1.03 at 100. Gross margin ~86–98% at $50/controller
- Cost discipline protocol added to CLAUDE.md

### Key decisions
- Entra External ID over Clerk — IRAP PROTECTED confirmed, free to 50k MAU, sovereignty-safe for government clients
- Neon (serverless PostgreSQL) for dev deployment — Azure PostgreSQL deferred until first design partner
- Azure subscription hardening (OI-13) deferred until real MSP credentials enter environment

---

## [2026-05-06] — Session 6: Slack alerts, Azure deployment, 63 tests passing

### What was built
- **Slack alert dispatch** (`packages/alerts/`) — Block Kit format, red=critical/yellow=warning. Verified end-to-end: added firewall rule detected as critical, Slack alert delivered, `alert_sent=true` in DB
- **Azure deployment** — Function App deployed to ucg-dev-functions.azurewebsites.net (Australia East). Storage: ucgcxinnkab22zly. CI/CD via GitHub Actions green. Neon schema migrated
- esbuild bundling for monorepo deployment (npm workspace symlinks not followed by Azure zip deploy)
- GitHub Actions CI: postgres:16 service container + npm Azurite for integration tests
- Full test suite: **63 tests passing** across connector/diff-engine/storage/alerts

### Key decisions
- Slack only for Phase 1 alerting — critical + warning, info suppressed as too noisy
- App Settings for secrets in dev, Key Vault deferred to first MSP credentials
- Pure Azure consumption plan — no Premium tier until cold starts become a real problem

---

## [2026-05-05] — Session 5: Snapshot storage, full poller loop verified

### What was built
- **Snapshot storage** (`packages/storage/`) — Azurite blob + PostgreSQL. 10 integration tests
- Full poller loop verified locally: 8 endpoints polled, blobs written to Azurite, metadata rows in DB, diff path fires "No changes detected" on second poll
- Self-describing snapshot format with metadata envelope (controller ID, firmware, site, endpoint, SHA-256)
- Neon account created: neon.tech, project runstate-dev, AWS US East 1

---

## [2026-05-06] — Session 4: Diff engine, semantic layer, live UDM verification

### What was built
- **Raw JSON diff engine** — `diffPollResults()` detects added/modified/deleted per endpoint. 13 tests. Live-verified: correctly detected transient /stat/device stat changes
- **Semantic diff layer** — per-endpoint schemas, severity model (critical/warning/info), sensitive field masking, /stat/device noise suppression. 32 tests

---

## [2026-05-04] — Session 3: Azure Functions, connector polling loop

### What was built
- Azure Functions dev environment on VM 108: Core Tools v4, Azure CLI, Azurite, Node.js 22
- `packages/functions` scaffolded — `configPoller` Timer Function stub verified running locally
- **Config polling loop** — `client.ts`, `endpoints.ts`, `pollController()` fetches all 8 Phase 1 endpoints. 18 unit tests. Live-verified against UDM: 8/8 endpoints, real object counts returned
- Pure TypeScript connector (no third-party connector library — aiounifi/go-unifi require language sidecars)
- Architecture decisions: self-describing snapshots, granular restore hierarchy, dual-layer multi-tenancy model

---

## [2026-05-03] — Session 2: Dev environment setup, financial assumptions, financial model attempted

### Documentation changes

#### CLAUDE.md
- Added venture ontology preamble at the very top (defines what the document is and why it exists)
- Added **R1** to Module Map — `Reference/UCG-Financial-Assumptions-Register-v1.0.docx`
- Added **OI-12** (Critical) — Ben Klason conversation, Leader Director of Enterprise; validates AUS MSP count and opens GTM channel
- Added `**Before financial modelling or board pack work** → read R1` to Module Map guidance

#### Operations/OPS.md
- Replaced stub finance section with full financial model data from assumptions register:
  - Startup capital table (~$2,000–5,000 AUD to first paying customer)
  - Per-controller COGS breakdown ($0.67–2.35/controller/month, weighted avg ~$1.00–1.50)
  - Azure infrastructure costs at 500 controllers (~$175–275/month)
  - Gross margin by tier (80% Starter → 90%+ Enterprise)
  - Revenue milestones (targets only — no acquisition model behind them yet)
  - Key modelling gaps table (AUS MSP count, acquisition rate, churn)
- Tooling stack updated — added HostiFi/UniHosted, Claude Pro costs, status updates

#### Planning/GTM.md
- Added market sizing section at top:
  - AUS SAM ~$536k (ESTIMATED — weakest assumption, needs Ben Klason validation)
  - Global UniFi SAM $15–30M (ESTIMATED)
  - Meraki Phase 3: AUS $2.2–7.2M, Global $18–57M (ESTIMATED)
  - Combined platform Phase 4: $80–200M+ (DIRECTIONAL)
  - Macro Ubiquiti signals: $2.97B TTM revenue, $56B market cap, 9.1% NCCM CAGR (all CONFIRMED)
  - AUS MSP count validation approaches in priority order

#### Reference/UCG-Financial-Assumptions-Register-v1.0.docx
- Moved from project root to `Reference/` folder

### Infrastructure setup
- GitHub private repo created: `github.com/PotatoFarmerBoat/unifi-config-guard`
- Git initialised in OneDrive folder, all strategy docs committed to `main`
- VM 108 cloned as active working copy (`~/unifi-config-guard`)
- SSH key registered: `unifi-config-guard-vm108` (ed25519)
- VM 108 renamed from `admin` to `dev` in Proxmox and via `hostnamectl`
- Both CLAUDE.md files updated to reflect new VM name

### New files created
- `SETUP_TASKS.md` — pre-code setup task tracker (S-01–S-06 all done, M-02–M-06 pending laptop setup)
- `.gitignore` — Word temp files, OS files, .env, node_modules, dist, coverage
- `.gitattributes` — LF line endings, .docx as binary
- `Finance/` folder created for financial model

### Attempted — incomplete
- **Excel financial model** (`Finance/UCG-Financial-Model-v1.xlsx`): Not yet built. PowerShell COM automation loses session state between tool calls — `$wb`, `$excel`, and helper functions reset to null on every new call. Fix: write complete ~400-line script as a single `.ps1` file. Alternative approach for next session: use `exceljs` Node.js library on VM 108 (more reliable, no session state problem). See CLAUDE.md F-01.

### Key open items added this session
- **OI-12** (Critical) — Ben Klason, Leader. AUS UniFi MSP count is the single most important unvalidated assumption.
- **F-01** (High) — Excel financial model build, deferred to next session.

---

## [2026-05-03] — Session 1: Household governance framework integrated

### Documentation changes only — no code written this session

#### CLAUDE.md
- Added **Household Governance** section (new) — between Open Items table and "How Claude Code Maintains This File". Defines gate events, opportunity cost reference benchmarks, and Conor McNair's board member role and professional contribution scope.
- Added **Gate Behaviour** table to "How Claude Code Maintains This File" — six rules governing how Claude Code acts when a gate is approaching, triggered, approved, or vetoed.
- **OI-01** marked resolved — Conor McNair reviewed Veeam employment contract informally in her professional capacity. No IP conflicts with current Config Guard scope. Gate moved to Pty Ltd incorporation before first paying customer.
- Added **OI-09** — Gate 0 board pack (Pty Ltd incorporation), triggered before first paying customer.
- Added **OI-10** — Opportunity cost reference calculator, needed before Gate 1 board pack.
- Added **OI-11** — Conor McNair IP clause review, resolved May 2026.

#### Operations/OPS.md
- Added **Governance Gates** section (new) — after the Legal section. Contains the four Config Guard gates (Gate 0–3) with triggers and current status, plus the one-page board pack template.

### Source
ConfigGuard_Governance_Brief_v2.docx — implemented verbatim per brief instructions.

### Key decisions
- OI-01 is resolved. Design partner outreach and MSP conversations are unblocked.
- Gate 0 is now: Pty Ltd incorporation before accepting first payment.
- Clearance is scope-specific — re-engage Conor McNair if scope changes materially (different customer segment, use of Veeam contacts or tools).

### What was explicitly not changed
SOFTWARE.md, API.md, COMPLIANCE.md, PRODUCT.md, GTM.md — governance layer does not affect technical or product documents (per brief Section 8).

---

## [May 2026] — Project initialised

### Built
- Project folder structure created in Google Drive
- CLAUDE.md (master context) written
- All module documents written as wireframes:
  - Technical/SOFTWARE.md — dev framework
  - Technical/API.md — UniFi connector spec
  - Technical/COMPLIANCE.md — Essential Eight + APRA + SOCI mapping
  - Planning/PRODUCT.md — roadmap and phase gates
  - Planning/GTM.md — sales motion and channel strategy
  - Planning/OPS.md — finance, legal, admin
- HOW-TO-USE-THIS-SYSTEM.docx — meta-instructions for Zac

### Context loaded
- Full strategic context in Reference/ folder (market brief, platform strategy, TAM analysis)
- Home lab UDM at 192.168.0.1 is the test controller
- VM 108 (192.168.10.108) is the primary dev node
- Claude Code operates via VSCode SSH from Gaming PC (192.168.20.239)

### Key decisions made this session
- UniFi before Meraki (TAM analysis — founder advantage + complete white space)
- Azure serverless architecture (Australia East)
- TypeScript/Node.js throughout
- Per-controller pricing at launch
- BackupMeraki (Nexivity, Sydney) exists as Meraki competitor — validates market, not a blocker for UniFi

### Next session should start with
1. Open Claude Code (VSCode SSH to VM 108)
2. Say: "Read CLAUDE.md and tell me where we are"
3. Goal for first build session: set up repo structure + authenticate against UDM
4. Read Technical/SOFTWARE.md before writing any code
5. Read Technical/API.md before touching the connector
