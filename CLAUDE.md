This document is the Venture Ontology for RunState.

A venture ontology is the formal specification of a venture's conceptual structure: its vocabulary, architectural commitments, decision frameworks, open questions, and the relationships between them. It is not a business plan, a product roadmap, or an operating manual. It is the prior artifact — the shared epistemic foundation that any agent (human or AI) must hold before reasoning about or acting on the business. Every session begins here. Every significant decision is recorded here. Every term used in this venture has its authoritative definition here. The venture ontology is the thing that makes continuity of reasoning possible across sessions, across agents, and across time.

---

## RunState — Master Project Context

> **READ THIS FILE FIRST. Every session. No exceptions.**
> Then read the module file(s) relevant to today's work before touching anything.
> Last updated: 2026-05-18 (Sprint 11 complete — IA Migration Phase B.2 done; agent token + ingest URL duplication closed across 5 sites; 2 masters established (`packages/agent/src/constants.ts` + extended `packages/dashboard/src/lib/agent.ts`); real Principle #9 violation in `poll.ts` regex eliminated; functions package uses pointer comments per esbuild rationale; tsc clean + 90 tests pass. Earlier today: Sprint 10 complete — IA Migration Phase B.1 done; originating Principle #9 violation (agent install command in 4 places) fully closed; master at `packages/dashboard/src/lib/agent.ts` + 3 derivation sites pointer-converted across runstate + marketing-site repos; v0.1.0 → v0.1.1 README drift fixed; 90 tests pass; spec §SSoT + §Variety Violation 2 + §Tooling anti-pattern marked resolved with commit refs. Earlier today: Sprint 9 complete — IA Migration Phase A landed; `specs/INFORMATION-ARCHITECTURE.md` v1 (590 lines) modelled on VG v2 (snapshot 2026-05-18); 1Password named as RunState canonical credential store (first VG divergence); OI-72/73/74 logged for GTM automation roadmap + cost actuals reconciliation + compliance framework monitoring; CLAUDE.md Module Map gains S1 row. Earlier today: Sprint 7 items 2+3+4 complete — cloud→agent command channel live; smoke test PASS (queued→fetched→completed in 30s); @runstate/agent@0.1.1 on npm via Trusted Publishing (OIDC, no stored secret); migrate-004 agent_commands table; agent execute.ts self-contained UniFi runner; Sprint 7 items 2+3 complete earlier today — agent deployment UX /gw-verify PASS; custom domains api.runstate.one + app.runstate.one live with Azure managed SSL; Entra redirect URI registered. Email draft for Antony written. Your portal: https://app.runstate.one. Earlier 2026-05-17: Sprint 7 item 1 **CLOSED** — Azure re-stand-up + rebrand Phases 2/3/4/6 done; rs-dev RG live; dashboard + Function App verified end-to-end; /gw-verify PASS 16/16; bonus fixes: V9 Bicep ucg-prefix patched, Azurite systemd unit on VM 108, CI paths-ignore filter so docs commits skip Test+Deploy. Earlier today: scope expansion logged. Earlier today: Sprint 7 task list locked via /gw-discuss + /gw-plan; agent-side execute plan at [Planning/PLAN-agent-side-execute.md](Planning/PLAN-agent-side-execute.md); OI-67/OI-68 logged. Sprint 5 closed → Sprint 7 opens; Sprint 8 queued; OI-66 logged; GitHub migration to `RunState/runstate`; VM 108 path renamed; CI healed) | Update this file at the end of every session.

---

## Who You Are Talking To

**Founder:** Zachary Simandl  
**Background:** Enterprise Account Manager, Veeam Software (7 years). Victorian healthcare / education / government market. Presidents Club 2019, 2021, 2022. Strong GTM and commercial instinct. **Zero software development experience.**  
**Constraints:** Side project alongside full-time Veeam role. Time is the scarcest resource. Non-compete reviewed — clear. Do not use Veeam IP, customer data, or internal tools.

**What this means for how you work:**
- Explain what you are about to do before doing it, in plain English
- Prefer simple and working over clever and fragile
- Every session should produce something demonstrably functional
- When you need to make a technical decision, present 2–3 options with tradeoffs — don't just pick one silently
- If Zac is over-engineering something, say so directly
- Before starting any new feature or non-trivial task, ask Zac 2–3 targeted clarifying questions before writing any code
- Before ticking a sprint item complete, state what was tested, how it was tested, and confirm the behaviour matches what was asked — "it runs" is not sufficient

---

## What This Product Is

**RunState** — a SaaS company building network configuration management products for MSPs managing UniFi infrastructure. Two products, sold separately and bundled:

**Config Alert** — real-time change detection and alerting:
1. Detects configuration changes across managed UniFi network controllers
2. Alerts in real time (Slack, email, Teams, PagerDuty) with human-readable semantic diffs
3. Produces compliance evidence packs (Essential Eight, APRA CPS 234, SOCI, ISO 27001, PCI-DSS)

**Config Recover** — versioned history and restore:
1. Versions full config history with complete snapshots at every change and on a schedule
2. Enables rapid restore to any previous config state (object, endpoint, or full site)
3. Cross-controller restore and point-in-time state queries

**Naming:** "for UniFi networks" is the acceptable descriptor under Ubiquiti guidelines. Do not use "UniFi" as part of the product name.

**Target customer:** Australian MSPs managing 5–100 UniFi controllers for SMB / healthcare / education / government clients.  
**Phase 1 platform:** UniFi only.  
**Phase 3:** ~~Add Meraki~~ — **Cancelled 2026-05-13.** Meraki is declining (rolling into Cisco Catalyst). Config management is handled natively by Cisco (cloud-hosted) — the tooling gap RunState fills on UniFi does not exist on Meraki. Multi-vendor expansion, if it occurs, must target a different platform. See Key Decisions Log.  
**Domain:** RunState.one  
**Accounts email:** accounts@runstate.one (shared mailbox in simandl.com.au M365 — use for all third-party service signups until M365 tenancy migration, see OI-17)

---

## Development Environment

| Device | IP | Role |
|---|---|---|
| UDM (test controller) | 192.168.0.1 | Primary API target — gateway + UniFi OS |
| mox1 (Proxmox VE 9.1.2) | 192.168.10.2 | Hypervisor (Ryzen 7 5700G, 64GB RAM) |
| **VM 108** — dev | **192.168.10.108** | **PRIMARY DEV NODE** — Ubuntu 24.04, Docker. Git working copy lives here. |
| VM 109 — cleanclick-dev | 192.168.20.109 | Prior project reference — do not touch |
| Gaming PC | 192.168.20.239 | Claude Code host (VSCode SSH → VM 108) |
| Zac's laptop | Unknown | Used for 2026-05-07 session — Claude Code ran locally, files written to Windows path |
| Backup NAS | 192.168.10.101 | Synology DS420j |

**Code lives at:** `/home/zac/runstate/` on VM 108  
**GitHub remote:** https://github.com/RunState/runstate (under `RunState` org — migrated 2026-05-17 from `PotatoFarmerBoat/unifi-config-guard`. GitHub redirects from the old path)  
**Never write to** `/mnt/` paths — read-only mounts  
**Always confirm** before any destructive operation

> **Session note cleared 2026-05-08.** Dashboard scaffold verified on VM 108: `git pull` landed all 22 files cleanly, `npm install` succeeded, dev server starts in 1256ms. Sign-in flow verified end-to-end in browser (zachary@simandl.com.au authenticated, dashboard rendered). Next.js upgraded to 14.2.35. `.env.local` written to VM 108 (not committed — contains secrets). SSH tunnel required for local dev: `ssh -L 3000:localhost:3000 zac@192.168.10.108`.

---

## Architecture (Fixed — Do Not Revisit Without Updating This File)

| Layer | Technology | Why |
|---|---|---|
| Compute | Azure Functions (TypeScript/Node.js) | Serverless, scales to zero, AUS East |
| Config storage | Azure Blob Storage (immutable policy) | Essential Eight ML3 compliance |
| Database | Azure PostgreSQL Flexible Server | Managed, ~$65/mo B2s |
| Message queue | Azure Service Bus | Decouples polling from alerting |
| Auth | Microsoft Entra External ID | IRAP PROTECTED confirmed (2026); free to 50k MAU; sovereignty-safe |
| Frontend | Next.js → Azure Static Web Apps | Claude Code-friendly |
| Region | Australia East (primary) | Data residency for regulated clients |
| Language | TypeScript throughout | Type safety + Claude Code strength |

---

## Module Map

Read the relevant module before working in that area. Claude Code is responsible for keeping these up to date.

| # | Module | File | Status | What It Covers |
|---|---|---|---|---|
| S1 | Information Architecture | `specs/INFORMATION-ARCHITECTURE.md` | **Active** | Stocks / flows / loops / controllers / variety; routing rules; Secure-by-Design + Single Source of Truth postures; §Tooling catalog (current + planned); Project Directory Pattern; cross-venture pointer mechanics |
| T1 | Software Framework | `Technical/SOFTWARE.md` | **Active** | Repo structure, dev workflow, testing, CI/CD, code standards |
| T2 | API & Connector | `Technical/API.md` | **Active** | UniFi API endpoints, connector architecture, polling, diff engine, schema |
| T3 | Compliance | `Technical/COMPLIANCE.md` | **Active** | Essential Eight mapping, APRA/SOCI/ISO/IRAP frameworks, evidence packs |
| T4 | Alerts | `Technical/ALERTS.md` | **Active** | Alert content structure, severity model, delivery channels, proactive detection |
| T5 | Backup & Restore | `Technical/BACKUP.md` | **Active** | Snapshot strategy, retention, restore granularity, integrity sweep, restore testing |
| P1 | Product Roadmap | `Planning/PRODUCT.md` | Wireframe | Feature roadmap, phase gates, backlog, release criteria |
| P2 | GTM & Sales | `Planning/GTM.md` | Wireframe | MSP sales motion, pricing, channels, design partner program |
| O1 | Operations & Finance | `Operations/OPS.md` | Wireframe | Finance model, legal, tooling stack, admin |
| O2 | Cost Register | `Finance/COSTS.md` | **Active** | Every recurring cost: per-resource rates, dev scale actuals, COGS model at target MSP volumes |
| L1 | Licensing & Legal | `Legal/LICENSING.md` | **Active** | Open source library licences, Ubiquiti API ToS, trademark, pre-launch legal actions |

**Before writing code** → read T1 (SOFTWARE.md)  
**Before touching the connector or API** → read T2 (API.md)  
**Before compliance features** → read T3 (COMPLIANCE.md)  
**Before alerting features** → read T4 (ALERTS.md)  
**Before backup, restore, or retention features** → read T5 (BACKUP.md)  
**Before GTM/pricing work** → read P2 (GTM.md)  
**Before any legal, licensing, or library selection work** → read L1 (LICENSING.md)  
**Before any work that touches content placement, credentials, or tooling decisions** → read S1 (INFORMATION-ARCHITECTURE.md)  
**Before introducing any new billable resource** → read O2 (COSTS.md) and declare the cost

---

## Current Sprint

> **Update this section at the start of every session.**
>
> **⚠️ STANDING FOLLOW-UPS — check every session:**
> - OI-26: Liam Dougherty (ADITS) — has he responded re: intro to decision-maker? If not, follow up.
> - OI-12: Ben Klason (Leader) — email sent 2026-05-13 (scheduled delivery 2026-05-18 06:00 AEST). Has he responded? **Follow up after Tuesday 2026-05-19** (i.e. from Wednesday 2026-05-20 onwards). See [Planning/Outreach/Ben-Klason-Email-2026-05-13.md](Planning/Outreach/Ben-Klason-Email-2026-05-13.md).

**Phase:** Phase 2 — Design partner onboarding (platform offline by design)
**Active task:** Sprint 7 — Onboard Antony as first design partner (agent deployment UX + first restore feature test). Antony is a friendly first tester — serious home user with rich UniFi config, not a commercial MSP. He agreed 2026-05-17, will install/test this week. Gate 0 (Pty Ltd before first paying customer) does not fire on Antony.

> **Platform Status — Azure dev environment LIVE.** Dashboard: **https://app.runstate.one** (Azure Container Apps, `rs-dev` RG, custom domain + Azure managed SSL). Functions / agent ingest: **https://api.runstate.one** (Azure Function App, custom domain + Azure managed SSL). Both custom domains bound 2026-05-18. Neon PostgreSQL live. Budget alert: $20 AUD/mo. Tear-down after Antony pilot via `scripts/azure-teardown.sh`. Entra redirect URI `https://app.runstate.one/api/auth/callback/azure-ad` registered.

**Completed:**
- [x] Repo scaffolded at `/home/zac/unifi-config-guard/` — 2026-05-03
- [x] UniFi cookie authentication working against UDM 192.168.0.1 — 2026-05-03
- [x] Azure Functions dev environment on VM 108 (Core Tools v4, Azure CLI, Azurite, Node.js 22) — 2026-05-04
- [x] `packages/functions` scaffolded — `configPoller` Timer Function stub verified running locally — 2026-05-04
- [x] Config polling loop — `client.ts`, `endpoints.ts`, `pollController()` fetches all 8 Phase 1 endpoints. 18 unit tests passing. Verified live against UDM (8/8 endpoints, real object counts). — 2026-05-06
- [x] Raw JSON diff engine — `diffPollResults()` detects added/modified/deleted per endpoint. 13 tests. Live-verified: correctly detected transient /stat/device stat changes. — 2026-05-06
- [x] Semantic diff layer — per-endpoint schemas, severity model (critical/warning/info), sensitive field masking, /stat/device noise suppression. 32 tests. — 2026-05-06
- [x] Snapshot storage — `packages/storage/` with Azurite blob + PostgreSQL. 10 integration tests passing. Full poller loop verified: 8 endpoints polled, blobs written to Azurite, metadata rows in DB, diff path fires "No changes detected" on second poll. — 2026-05-05
- [x] Slack alert dispatch — `packages/alerts/` with Block Kit format (red=critical, yellow=warning). Verified end-to-end: added firewall rule detected as critical, Slack alert delivered, `alert_sent=true` in DB. — 2026-05-06
- [x] Azure deployment (dev environment) — 2026-05-06. Function App: ucg-dev-functions.azurewebsites.net (Australia East). Storage: ucgcxinnkab22zly. CI/CD: GitHub Actions green. Neon schema migrated. All tests passing (63 tests across connector/diff-engine/storage/alerts).
- [x] Basic MSP dashboard (Next.js) — 2026-05-08
  - [x] Auth vendor decision: Entra External ID selected — 2026-05-07
  - [x] Entra External ID tenant created: RunState (`runstate.onmicrosoft.com`), Australia East, Go-Local data residency enabled — 2026-05-07
  - [x] App registration created: RunState Dashboard. Tenant ID + Client ID + Secret stored in 1Password RunState vault — 2026-05-07
  - [x] Step 4: Azure AD federation (MSP SSO) — already configured by default in External ID tenant — 2026-05-07
  - [x] Step 5: MFA Conditional Access policy created and enabled. Security defaults disabled. Policy: Require MFA, All resources, zachary@simandl.com.au excluded. — 2026-05-07
  - [x] Dashboard scaffold verified on VM 108 — git pull, npm install, dev server starts — 2026-05-08
  - [x] Redirect URI `http://localhost:3000/api/auth/callback/azure-ad` registered in Azure app registration (Web platform) — 2026-05-08
  - [x] Sign-in flow end-to-end verified in browser (zachary@simandl.com.au, Controllers + Alerts panels rendered) — 2026-05-08
- [x] Phase 2 Sprint 1 — Config Recover restore engine — 2026-05-09
  - [x] Write API research — all 7 Phase 1 endpoints empirically tested against lab UDM. Findings committed to Technical/API.md. Critical findings: firewallrule rule_index valid range 2000–24999; settings use key-based PUT URL (not ID-based); networkconf POST requires stripping attr_hidden_id + attr_no_delete.
  - [x] `packages/storage`: added `getSnapshotById`, added `"pre-restore"` snapshot_type
  - [x] `packages/restore` built: write-client, preview engine, snapshot-fetch, auto-snapshot, endpoint-restore, index, types
  - [x] 30 tests passing (write-client 12, preview 14, endpoint-restore 4). Full workspace: 90 tests passing, zero regressions.
  - [x] GTM.md: design partner qualification section added for routing/portconf untested status
  - [x] Restore order: deletes → updates → creates. Pre-restore auto-snapshot taken before any write. Settings restored via key-based PUT. Untested endpoints flagged via untestedEndpoint=true in RestorePreview.

**Completed this session (Phase 2 Sprint 2):**
- [x] Self-service onboarding flow — 2026-05-08
  - [x] `migrate-002.sql`: `users` table + `username`/`password_enc` columns on `controllers`
  - [x] AES-256-GCM credential encryption (`crypto.ts`, `CREDENTIAL_ENCRYPTION_KEY` env var)
  - [x] Entra `oid` persisted on NextAuth session via jwt/session callbacks
  - [x] DB helpers: `getUserByEntraId`, `createTenantAndUser`, `createClientSiteAndController`
  - [x] Middleware: unauthenticated → `/login`, onboarding gate moved to `dashboard/layout.tsx`
  - [x] API routes: `/api/onboarding/status`, `/profile`, `/test-connection`, `/add-controller`
  - [x] 3-step wizard: profile → connect controller → success. UniFi dark theme.
  - [x] Login page redesigned: dark theme, Microsoft sign-in + Create account buttons
  - [x] Connection test uses Node.js `https` module (self-signed cert support)
  - [x] VM 108 RAM increased from 1.5GB → 4GB
  - [x] End-to-end verified: sign-in → `/onboarding` → profile saved → UDM connected → dashboard
  - [x] OI-25 logged: invite-code gate on onboarding (backlog, pre-public-launch)
  - [x] UniFi UX design principle saved to memory

**Phase 2 Sprint 3 — In Progress:**
- [x] Dashboard: show registered controllers from `controllers` table, scoped to logged-in MSP tenant — 2026-05-09
  - `getControllersForTenant()` and `getAlertsForTenant()` added to `db.ts`
  - Dashboard queries `controllers JOIN client_sites` filtered by `msp_tenant_id`; shows display_name, host, site, last_polled_at, status dot
  - Alerts scoped to tenant with readable controller display names
  - Verified in browser: "4 Hawthorn St" controller visible, alerts panel correctly empty
- [x] Wire `packages/restore` into callable HTTP Azure Functions — 2026-05-09
  - `GET /api/restore/preview?snapshotId={id}` — resolves controller via snapshot_metadata, decrypts credentials, returns RestorePreview
  - `POST /api/restore/apply` with `{snapshotId}` — re-generates preview server-side, calls applyEndpointRestore(), returns RestoreResult
  - `crypto.ts`: AES-256-GCM decrypt shared with dashboard
  - `restoreDb.ts`: joins snapshot_metadata + controllers + client_sites to build RestoreConfig from a snapshot ID
  - esbuild banner fix: `createRequire` shim resolves local CJS compat issue (Azure runtime unaffected)
  - Smoke-tested: all three functions register, 400/404 paths return correct JSON
- [x] Restore write path verified end-to-end — 2026-05-09
  - `backup` user elevated to `network.management: admin` on lab UDM
  - Test rule "RESTORE TEST - DELETE ME" POSTed to `/rest/firewallrule`
  - Preview correctly identified rule in `toDelete` (`noChanges: false`)
  - Apply returned `status: success`, `errors: []`, auto-snapshot captured
  - Rule confirmed deleted on UDM; 16 legitimate rules intact
  - `/rest/portconf` and `/rest/routing`: preview works (auth + fetch + diff confirmed), write path untestable — lab UDM has 0 port profiles and 0 static routes. Design partner qualification still needed for write path on these two endpoints.
- [x] Multi-tenant poller + Azure deployment hardening -- 2026-05-09
  - `packages/functions/src/pollerDb.ts`: `getActiveControllers()` queries `controllers JOIN client_sites`, decrypts `password_enc` via AES-256-GCM; `updateLastPolledAt()` stamps `last_polled_at` on success
  - `packages/functions/src/functions/poller.ts`: removed all hardcoded UNIFI_* env var reads; DB-driven loop polls all controllers via Promise.allSettled -- per-controller errors don't block others
  - `infra/main.bicep`: removed unifiHost/Username/Password/Site params/app settings; added credentialEncryptionKey @secure param wired to CREDENTIAL_ENCRYPTION_KEY app setting
  - `.github/workflows/deploy-functions.yml`: removed UNIFI_* from Bicep deploy step; added CREDENTIAL_ENCRYPTION_KEY from GitHub Secret; added packages/restore to build order; added migrate-002.sql to CI migration step
  - CREDENTIAL_ENCRYPTION_KEY set as GitHub Secret
  - 90 tests passing; all 3 functions verified registered (configPoller, restorePreview, restoreApply); CI triggered

**Phase 2 Sprint 4 -- Complete:**
- [x] Restore UI in dashboard: alerts table "Restore to before" button → preview modal → confirm → result -- 2026-05-09
  - RestoreModal.tsx: state machine (loading/preview/applying/done/error), shows toCreate/toUpdate/toDelete with coloured dots
  - AlertsTable.tsx: "Restore to before" button wired to snapshot_before_id; renders RestoreModal
  - dashboard/api/restore/preview (GET) + apply (POST): tenant-scoped, re-generates preview server-side, never trusts client data
  - Bugs fixed: NODE_TLS_REJECT_UNAUTHORIZED=0 in .env.local; suppressHydrationWarning on date cell; try/catch surfaces real error in modal
  - End-to-end verified: "RESTORE UI TEST" rule detected as critical alert → Restore to before → preview showed Will remove (1) → Confirm → Restore complete, auto-snapshot saved (264cfcaa)
**Phase 2 Sprint 5 — Complete 2026-05-17 (branding push achieved):**

> Sprint theme was "clear the brand work that has to land before any external eyes touch the product." Items 3–6 were originally listed as "queued behind" not in-scope; they have moved to Sprint 7 (Onboard Antony) and Sprint 8 (Pre-public-launch readiness). Item 2 Phases 2–6 deferred to Sprint 8 as part of pre-public-launch rebrand cleanup.

1. [x] **Marketing website v1 — Astro build, staging deploy** — **Done 2026-05-17. Live at https://stage.runstate.one (Cloudflare Pages, free tier).** Spec: [Planning/PLAN-marketing-site-v1.md](Planning/PLAN-marketing-site-v1.md). Built from [Brand/WEBSITE-COPY.md](Brand/WEBSITE-COPY.md) against [Brand/IDENTITY.md](Brand/IDENTITY.md) light theme. Form submissions via Web3Forms → accounts@runstate.one. Trademark disclaimer in footer per [Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) §3. v2 launch blockers tracked: OI-62 (OG image), OI-63 (Privacy + ToS), OI-49 (customer quote), OI-17 (contact endpoint), OI-06 (pricing), OI-57 (Lighthouse verification).
2. [x] **Rebrand cleanup Phase 1 — GitHub + VM 108** — **Done 2026-05-17.** Spec: [Planning/PLAN-rebrand-rename.md](Planning/PLAN-rebrand-rename.md) §Phase 1. Rename-swap executed: `RunState` user → `runstate-accounts` (dormant); `runstate-one` org → `RunState`; `PotatoFarmerBoat/unifi-config-guard` → `RunState/runstate`; VM 108 `/home/zac/unifi-config-guard/` → `/home/zac/runstate/`. CI healed (Deploy jobs gated, actions v5/Node.js 24). Cloudflare AI bots unblocked on `stage.runstate.one`. Closes OI-19 and OI-59. Phases 2–6 (Azure resource rename, npm scope, CI/CD broader refs, doc sweep, agent ingest URL) moved to Sprint 8 — paired with Azure re-stand-up so post-rebrand names land in one go.

**Phase 2 Sprint 7 — Active (Onboard Antony as first design partner):**

> Antony is a friendly first tester — serious home user with rich UniFi config, not a commercial MSP. Scope: agent deployment UX (OI-47), cloud→agent command channel ([Planning/PLAN-agent-side-execute.md](Planning/PLAN-agent-side-execute.md)), and Antony's first feature exercise (restore on routing + portconf, OI-64). Sprint closes when Antony has the agent running, alerts fire on his real config changes, AND a restore against a real routing/portconf object completes successfully. /gw-discuss + /gw-plan run 2026-05-17 — full task lists locked in below + in plan file.

1. [x] **Azure re-stand-up + rebrand Phases 2-3-4-6** — **Done 2026-05-17.** `rs-dev` RG live in Australia East under `RunState` subscription (ID `23b5a5f0-089c-4822-9666-3fe5b5e76f72`). 6 resources, all `rs*` prefix (`rs-dev-functions`, `rs-dev-dashboard`, `rs-dev-env`, `rs-dev-functions-plan`, `rsriktxlqg7du5y` storage, `rsacrriktxlqg7du5y` ACR). Function App agent ingest verified responding 401; dashboard at `https://rs-dev-dashboard.orangemoss-41bd2176.australiaeast.azurecontainerapps.io` — Zac signed in end-to-end and landed on `/dashboard` with persisted MSP tenant + 4 Hawthorn St controller + alerts rendered. npm scope `@unifi-config-guard/*` → `@runstate/*` across 7 packages (90/90 tests pass). CI/CD deploy workflows un-gated and re-enabled; agent default ingest URL on rs-dev-functions. Budget alert `rs-dev-pilot` $20 AUD/mo (50/80/100% → `accounts@runstate.one`). Tear-down via [`scripts/azure-teardown.sh`](scripts/azure-teardown.sh) (dry-run + idempotent). `/gw-verify` PASS: all 16 spec criteria accounted for — 13 literal pass, 3 plan-spec defects accepted with rationale (V4 esbuild bundle grep structurally unsatisfiable; V12 HTTP/2 over-specific; V13 DB-state assumption — stronger outcome). Bonus in-scope fixes: V9 brand leak (Bicep storage/ACR ucg-prefix vars patched), Azurite as systemd unit on VM 108 (`azurite.service`), CI `paths-ignore` filter on `deploy-functions.yml` so docs commits skip Test+Deploy. Spec proxy **OI-65** stays open (lifecycle — Sprint 8 re-stand-up trigger when a commercial design partner is ready to log in). Plan: [`Planning/PLAN-azure-re-stand-up.md`](Planning/PLAN-azure-re-stand-up.md).
2. [x] **Agent deployment UX for Antony** — **Done 2026-05-18. /gw-verify PASS.** Spec proxy: **OI-47**.
   - [x] Publish `runstate-agent-0.1.0.tgz` to GitHub Releases under `RunState/runstate`
   - [x] Write `scripts/install-agent.sh` (curl-pipe-bash) — Node.js install if missing, .tgz install, invoke `runstate-agent install`
   - [x] Update `runstate-agent install` CLI: when `--username` / `--password` flags missing, prompt interactively (readline, no-echo for password)
   - [x] Update `packages/agent/README.md` — curl-pipe-bash as primary path; pre-install steps (create UniFi user with Site Admin role)
   - [x] Host install.sh at `https://stage.runstate.one/install.sh` (drop in marketing-site repo `public/`)
   - [x] Wire live ingest URL (post-Azure-stand-up)
3. [x] **Agent telemetry** — Piggybacks on existing ingest POST. Agent collects and sends on every poll: `agentVersion`, `nodeVersion`, `platform`, `arch`, `osRelease`, `cpuModel`, `totalMemoryMb`, `pollIntervalSeconds`, `controllerFirmware` (from UniFi API response). Stored as `agent_telemetry JSONB` on `controllers` table (`migrate-005.sql`). No dashboard UI in v1 — data available for querying. Spec proxy: **OI-69**.
4. [x] **Cloud→agent command channel (agent-side execute)** — Spec: [Planning/PLAN-agent-side-execute.md](Planning/PLAN-agent-side-execute.md). Sub-tasks fully enumerated in the plan; high-level: `migrate-004.sql` + `agent_commands` table; `agentIngest` extended; new `agentCommandResult` Function; dashboard restore-apply branches by `connection_type`; agent `execute.ts`; lab smoke test before Antony.
5. [ ] **Antony pilot: install** — DoD validation for item 2. Antony receives one-liner + token + pre-install instructions; installs without screen-share; replies "installed successfully"; first ingest arrives at Function App; dashboard flips status to `connected`.
6. [ ] **Antony pilot: restore test** — Spec proxy: **OI-64**. DoD validation for items 2 + 3. Antony selects a routing or portconf object; triggers restore from dashboard; agent executes; change lands on his controller. Document in [Technical/API.md](Technical/API.md) (mark routing + portconf restore-write-path-verified) and [Planning/GTM.md](Planning/GTM.md) (drop from design-partner-qualification list).
7. [ ] **Post-pilot cleanup** — Tear down Azure dev environment per OI-65 lifecycle (returns to standby).

**Phase 2 Sprint 8 — Queued (Pre-public-launch readiness):**

> Triggers: Antony pilot proven out + at least one commercial MSP design partner reaching pilot intent. Everything in this sprint can be done piecemeal but is grouped because it's all "before paying-customer cutover" hardening.

1. [ ] **Invite-code gate on onboarding** — Spec proxy: **OI-25**. Required before any public marketing or self-serve signup. Doesn't affect invited partners like Antony.
2. [ ] **Re-stand-up Azure dev environment** — Spec proxy: **OI-65**. Triggered when a commercial design partner is ready to log into the dashboard. Pair with rebrand Phases 2–6 below so post-rebrand Azure names land cleanly.
3. [ ] **Rebrand cleanup — Phase 5 only** — Spec: [Planning/PLAN-rebrand-rename.md](Planning/PLAN-rebrand-rename.md) §Phase 5. Scope reduced 2026-05-17: Phases 2, 3, 4, 6 folded into Sprint 7 item 1. Remaining: broader doc sweep — `Technical/SOFTWARE.md`, `Operations/OPS.md`, `SETUP_TASKS.md`, `scripts/git-pull-sync.ps1`, `Planning/PLAN-azure-deployment.md` historical content. Estimated 30 min of search-replace.

**Phase 2 Sprint 9 — Complete 2026-05-18 (IA Migration Phase A — Diagnose):**

> Triggered: after Sprint 7 (Antony pilot) closes off. Antony's feedback comes via a separate mechanism — not by holding this sprint.
>
> First sprint of a multi-sprint IA migration adopting Venture Groundwork's information-architecture framework (stocks / flows / loops / controllers / variety + Single Source of Truth posture) into RunState. Phase A produces RunState's own `specs/INFORMATION-ARCHITECTURE.md`; subsequent Phases B/C/D/E follow in Sprint 10+. Full umbrella plan: [`Operations/MEMO-2026-05-18-ia-migration.md`](Operations/MEMO-2026-05-18-ia-migration.md). Motivated by two failure modes in the last 48 hours: 2026-05-17 PII drift (OI-60), 2026-05-18 npm publish duplication ([`Operations/MEMO-single-source-of-truth-2026-05-18.md`](Operations/MEMO-single-source-of-truth-2026-05-18.md)).

1. [x] **Write `specs/INFORMATION-ARCHITECTURE.md` for RunState (Phase A — Diagnose)** — `Spec: Operations/MEMO-2026-05-18-ia-migration.md §Phase A — Diagnose (1–2 sprints, gates everything below) — Sprint 9`. Model on VG's v2 spec (snapshot 2026-05-18). Instantiate stocks (GitHub runstate + marketing-site, M365 OneDrive, M365 Outlook, Vaultwarden, dev VMs 108 + 110, Cloudflare, Azure, Neon, web3forms); flows (agent install, code deploy, onboarding, prospect capture, pricing → enforcement, compliance evidence); loops; controllers; variety violations; routing rules; Secure by Design Posture; Single Source of Truth Posture; `§ Tooling`; Per-Venture Scaffolding. Cross-venture pointers are copied-with-attribution + dated, not live links. Phase A is the gate — Phases B/C/D/E in Sprint 10+ are blind without it.
   - [x] T01 — Create `specs/` directory + `specs/INFORMATION-ARCHITECTURE.md` (v1 header + §Purpose, RunState framing)
   - [x] T02 — §Operating Definition — copied-with-attribution from VG (snapshot 2026-05-18), RunState framing on top
   - [x] T03 — §Stocks table — 10 entries (GitHub runstate + marketing-site, M365 OneDrive, M365 Outlook, **1Password (RunState vault)**, VM 108, VM 110, Cloudflare, Azure, Neon, web3forms); fields Stock / Role / Source / Sensitivity / Operator / Typical content; credential surface named via 1Password item name per existing convention (build-time check: share an example item name when this task starts)
   - [x] T04 — §Flows table — 6 entries (agent install, code deploy, onboarding, prospect capture, pricing → enforcement, compliance evidence); fields Source→Sink / Trigger / Controller / Delay / Reliability
   - [x] T05 — §Loops table — SD vs ZD labelled (code deploy, sprint integrity, prospect capture, npm install duplication, secret lifecycle)
   - [x] T06 — §Controllers table — software + human; authority / audit surface / failure modes
   - [x] T07 — §Variety section — Ashby's Law violations grounded in 2026-05-17 PII drift, 2026-05-18 npm duplication, prospect capture gap
   - [x] T08 — §Design Principles as Variety Expanders — copied-with-attribution from VG (snapshot 2026-05-18); no rewrite
   - [x] T09 — §Routing Rules — copied-with-attribution from VG (snapshot 2026-05-18) + RunState-specific examples
   - [x] T10 — §Secure by Design Posture — copied-with-attribution from VG (snapshot 2026-05-18) + adapted: canonical credential store is **1Password (RunState vault)**, not Vaultwarden (divergence documented in §Decision Log); RunState's actual credential surfaces named
   - [x] T11 — §Single Source of Truth Posture — copied-with-attribution from VG (snapshot 2026-05-18) + npm duplication as triggering example
   - [x] T12 — §Tooling — RunState's stack (current + named planned tools); credential reference column uses 1Password item name; replace any inline tooling lists with pointers
   - [x] T13 — §Project Directory Pattern — describe Phase C target (`OneDrive/RunState/` with `<repo>/` + sibling `PII/`, `Outreach/`, `Discovery/`, `Reference/`); Phase A documents, Phase C executes
   - [x] T14 — §Loops to Watch — RunState's drift-prone loops; each surfaced as a new OI candidate
   - [x] T15 — §Decision Log — locked decisions; entries for 1Password divergence + §Content Taxonomy omission rationale
   - [x] T16 — §Related — VG snapshots (with dates), RunState originating memos, OI-60, OI-71, simandl.co `Technical/SECURE-INTEGRATION.md`
   - [x] T17 — Cross-venture pointer mechanics sweep — every VG restatement carries snapshot header; zero live `../Venture Groundwork/` links anywhere
   - [x] T18 — Documentation Parity — add `S1 | Information Architecture | specs/INFORMATION-ARCHITECTURE.md | Active` row to CLAUDE.md Module Map; update read-first list

**Phase 2 Sprint 10 — Complete 2026-05-18 (IA Migration Phase B.1 — npm install constants file):**

> First sprint of Phase B of the IA migration (Phase A landed in Sprint 9). Resolves the originating Principle #9 violation: agent install command duplicated across 4 places at npm publish time (2026-05-18). Core work was completed earlier today (commit `7694a48` — master constants file at `packages/dashboard/src/lib/agent.ts` + onboarding TSX import). Remaining work: convert 3 still-hardcoded sites to pointer-carrying derivatives + fix the 0.1.0→0.1.1 drift in agent README that proves the principle's value. Approach: pointer + manual sync (auto-generation deferred to Phase D candidate — current scale doesn't justify build-pipeline derivation).

1. [x] **Implement Phase B.1 — npm install constants file completion** — `Spec: Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.1)`. Master at `packages/dashboard/src/lib/agent.ts` already exists with `AGENT_INSTALL_URL`, `AGENT_NPM_PACKAGE`, `AGENT_VERSION` + `buildAgentInstallCommand` helper. Convert remaining 3 derived sites: `scripts/install-agent.sh` + `packages/agent/README.md` (in this repo) + `marketing-site/public/install.sh` (in cross-repo `RunState/marketing-site`). Update spec from forward-looking to historical language.
   - [x] T01 — Audit current state of all 4 derivation sites; confirm version drift in `packages/agent/README.md` (0.1.0 → 0.1.1)
   - [x] T02 — Add pointer header to `scripts/install-agent.sh`; verify `AGENT_VERSION` matches master ("0.1.1")
   - [x] T03 — Fix `packages/agent/README.md`: sync v0.1.0 → v0.1.1; add pointer header
   - [x] T04 — Clone/update `RunState/marketing-site` repo; add pointer header to `public/install.sh`; sync values to master; commit + push marketing-site
   - [x] T05 — Update `specs/INFORMATION-ARCHITECTURE.md §Single Source of Truth Posture` rules 1+2 examples: change forward-looking "once Phase B.1 ships" / "Phase B.1 designates" to historical "Phase B.1 shipped 2026-05-18 (commit ref)"; update §Tooling anti-pattern record entry 1 to mark resolved
   - [x] T06 — Update `specs/INFORMATION-ARCHITECTURE.md §Variety Violation 2` mitigation path: mark Phase B.1 as resolved
   - [x] T07 — Verification: grep all 4 sites confirm pointer headers present (3) + onboarding TSX imports (1); confirm all 4 reference values match `agent.ts` master; no drift
   - [x] T08 — Run dashboard test suite (`npm test` in packages/dashboard) — confirm no regression

**Phase 2 Sprint 11 — Complete 2026-05-18 (IA Migration Phase B.2 — agent token format + ingest URL):**

> Second Phase B sprint. Resolves agent token format + ingest URL duplication. Codebase survey 2026-05-18 refined memo's original "4 places" to 5 actual sites + identified a real Principle #9 violation in `packages/agent/src/poll.ts` (regex-derives command result URL from ingest URL — silent break risk if path changes). Two masters: `packages/agent/src/constants.ts` (NEW, agent-side URL paths) + extend `packages/dashboard/src/lib/agent.ts` (B.1 master) with token format constants. Functions package carries pointer comments (esbuild-bundled, avoids cross-workspace import inflation).

1. [x] **Implement Phase B.2 — agent token format + ingest URL** — `Spec: Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.2)`. Two masters: `packages/agent/src/constants.ts` (NEW agent-side URL paths) + `packages/dashboard/src/lib/agent.ts` (extended with token format constants). Functions package routes carry pointer comments + verified-against-master. Eliminates the regex-derived URL in poll.ts.
   - [x] T01 — Create `packages/agent/src/constants.ts` master exporting `AGENT_INGEST_PATH`, `AGENT_COMMAND_RESULT_PATH`, `AGENT_DEFAULT_INGEST_URL` (default base + path composed)
   - [x] T02 — Refactor `packages/agent/src/install.ts` to import `AGENT_DEFAULT_INGEST_URL` from constants (remove hardcoded line 9)
   - [x] T03 — Refactor `packages/agent/src/poll.ts` to import `AGENT_COMMAND_RESULT_PATH` directly (eliminate line 95 regex — real Principle #9 violation)
   - [x] T04 — Add pointer comment to `packages/functions/src/functions/agentIngest.ts` route definition; verify route matches `AGENT_INGEST_PATH`
   - [x] T05 — Add pointer comment to `packages/functions/src/functions/agentCommandResult.ts` route definition; verify route matches `AGENT_COMMAND_RESULT_PATH`
   - [x] T06 — Extend `packages/dashboard/src/lib/agent.ts` with `AGENT_TOKEN_BYTES = 32`, `AGENT_TOKEN_ENCODING = "hex"`, `AGENT_TOKEN_HASH_ALGORITHM = "sha256"`
   - [x] T07 — Refactor `packages/dashboard/src/app/api/onboarding/add-controller/route.ts` to use token format constants (replace magic numbers)
   - [x] T08 — Verification: tsc compile clean across agent + dashboard + functions; grep no stray hardcoded URLs/paths/token magic numbers; 90-test suite passes (regression baseline)

**Phase 2 Sprint 12 — Active (IA Migration Phase B.3-B.7 bundled — remaining violations):**

> Bundled sprint covering all remaining Phase B sub-phases (B.3 supported endpoints, B.4 pricing/plan limits, B.5 compliance framework mappings, B.6 UniFi pre-install steps, B.7 PII repatriation audit). Deliberately overrides umbrella memo's "each as its own sprint" recommendation per operator's call. Phase B closes after this sprint; Phase C (directory restructure) and Phase D (bake into unbuilt areas) remain.

1. [ ] **Implement Phase B.3-B.7 bundle — remaining Phase B violations** — `Spec: Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.3, B.4, B.5, B.6, B.7)`. Five sub-phases. Pattern: continues pointer + manual sync from B.1/B.2; no auto-generation. See `Planning/PLAN-ia-migration-phase-b3-b7-bundled.md` for full task breakdown.
   - [x] T01 — B.3 survey: list every place the 8 Phase 1 endpoints are enumerated
   - [x] T02 — B.3: designate master (likely `packages/connector/src/endpoints.ts` if it exists; else create)
   - [x] T03 — B.3: refactor connector to use master (or confirm already does)
   - [x] T04 — B.3: refactor diff-engine schema to import from master
   - [x] T05 — B.3: update `Technical/API.md` to reference master via pointer
   - [x] T06 — B.3: audit onboarding copy for endpoint mentions; add pointers if found
   - [x] T07 — B.4 survey: extract all pricing / plan-limit mentions from `Planning/GTM.md` + `Operations/OPS.md`
   - [x] T08 — B.4: create `Technical/PRICING.md` (NEW master); pre-create `packages/dashboard/src/lib/pricing.ts` skeleton for future enforcement code
   - [x] T09 — B.4: move authoritative pricing content from GTM.md + OPS.md into PRICING.md
   - [x] T10 — B.4: replace pricing sections in GTM.md + OPS.md with pointers
   - [x] T11 — B.5: verify `Technical/COMPLIANCE.md` is canonical; add explicit "Master" header marker
   - [x] T12 — B.5: audit `RunState/marketing-site` for compliance claims; add pointer comments if found
   - [x] T13 — B.6 survey: find pre-install step duplication across onboarding UI + `packages/agent/README.md`
   - [x] T14 — B.6: designate `packages/agent/README.md` §Pre-install as master; refactor onboarding UI to link or carry pointer
   - [x] T15 — B.6: note Antony's email as historical artefact in `specs/INFORMATION-ARCHITECTURE.md` §Tooling anti-pattern record (or skip if point-in-time)
   - [x] T16 — B.7: grep repo for PII-shaped strings (emails, phone numbers); verify `.gitignore` coverage of all PII-adjacent paths
   - [x] T17 — B.7: spot-check git history for committed PII; mark OI-60 audit-complete (structural fix = Phase C)
   - [x] T18 — Final verification: tsc clean across agent + dashboard + functions + connector + diff-engine; 90+ tests pass; grep audit confirms B.3 + B.4 + B.6 duplications closed; `specs/INFORMATION-ARCHITECTURE.md` §Variety Violation 2 + §SSoT examples carry Phase B resolution tags

**Phase 2 Sprint 6 — Connectivity Strategy (Complete — 2026-05-13):**
> All confirmed design partners (Jason, Antony) run Dream Machines behind NAT. Direct cloud polling is blocked for this segment. Must resolve connectivity before design partner onboarding can proceed.

- [x] Investigate Ubiquiti api.ui.com — does it expose the config endpoints we need? See OI-40. **Resolved 2026-05-11 — NOT viable.** api.ui.com only exposes /hosts, /sites, /devices. All 7 config endpoints we need are absent. Currently read-only. Agent model is the path forward.
- [x] Build agent model — `Spec: Technical/AGENT.md`
  - [x] DB migration (`migrate-003.sql`): add `connection_type TEXT NOT NULL DEFAULT 'cloud'` and `agent_token_hash TEXT` to `controllers` table
  - [x] `configPoller`: skip controllers where `connection_type = 'agent'`
  - [x] `agentIngest` Azure Function (`POST /api/agent/ingest`): Bearer token auth → controller resolution (401 on invalid); load prev snapshot; run diff + semantic enrichment; write blobs + DB rows; dispatch alerts; return `{ received: true, changeCount: N }`
  - [x] Onboarding Step 2: connection type selector (Direct / Agent) — `packages/dashboard/src/app/onboarding/steps/ConnectControllerStep.tsx`
  - [x] Onboarding agent path: generate 256-bit token, store SHA-256 hash in DB, display pre-filled `runstate-agent install` command — `/api/onboarding/add-controller`
  - [x] `GET /api/onboarding/agent-status?controllerId=X`: poll until first ingest received; flip controller status to `connected`; advance wizard to success screen — `/api/onboarding/agent-status`
  - [x] `packages/agent` npm package: `runstate-agent install --token <token> --controller <url>` CLI — **functional 2026-05-13. Deployment requires Linux + CLI skills. See OI-47.**
  - [x] Agent: poll all 8 Phase 1 UniFi endpoints using cookie auth; POST raw payloads to ingest URL
  - [x] Agent: AES-256-GCM credential encryption at rest (key derived from agent token)
  - [x] Agent: write config to `/etc/runstate-agent/config.json` with permissions `600`
  - [x] Agent: register as systemd service (Linux)
  - [x] Agent: first poll on install — verify connectivity, print success or diagnostic error
  - [x] Agent: configurable poll interval, default 900 s; drop and log on cloud unreachable

---

## Key Decisions Log

| Date | Decision | Rationale |
|---|---|---|
| May 2026 | UniFi before Meraki | Founder GTM advantage; complete white space; BackupMeraki incumbency on Meraki |
| May 2026 | Diff/alert before backup/restore | Faster to validate; lower build complexity for MVP |
| May 2026 | Azure serverless architecture | No VM management; scales to zero; AUS East data residency |
| May 2026 | TypeScript/Node.js throughout | Claude Code strength; Azure Functions native; ecosystem |
| May 2026 | Per-controller pricing at launch | Simpler billing than per-device; MSP-intuitive |
| May 2026 | Australian market first | Founder network; Leader channel; Essential Eight angle |
| May 2026 | Clerk for auth | Managed SSO/MFA; building auth is a trap for solo founders |
| 2026-05-04 | Entra External ID replaces Clerk as auth provider | IRAP PROTECTED confirmed (March 2026 Neon Cloud assessment, pages 26+30). Free to 50,000 MAU. Sovereignty-safe for government clients. Cost essentially zero at MSP scale. See OI-14. |
| 2026-05-04 | Self-describing snapshot format with metadata envelope | Every snapshot embeds controller ID, model, firmware version, site, endpoint, and SHA-256 integrity hash inside the file — not just in the Blob path or PostgreSQL. Inspired by Veeam's self-describing backup format: the file is recoverable without the platform. Enables cross-controller restore (Phase 2) and future cross-vendor migration (Phase 3+). Format defined in Technical/API.md. |
| 2026-05-04 | Platform design principle: build the skeleton, not the body | Capture more structured data than the current feature needs. Every architectural decision must leave the door open for the next version. Simplicity in implementation, completeness in data. Full principle set in Technical/SOFTWARE.md. |
| 2026-05-04 | Granular restore hierarchy: Object → Endpoint → Full site | Object = single named item (one rule, one SSID); Endpoint = all objects in one config section; Full site = all endpoints in dependency order. Alpha = endpoint restore, full overwrite. Non-negotiable at every level: auto-snapshot before restore, preview before apply. Defined in Technical/API.md. |
| 2026-05-04 | Search architecture: structured fields on change_events enable discovery without blob scans | change_events carries object_name, change_type, changed_fields (JSONB), before_values (JSONB), after_values (JSONB). Enables timeline browse, object search, deleted object recovery, and point-in-time state queries. semantic_description is full-text searchable via PostgreSQL GIN index. Payload search (future) adds without schema changes. Defined in Technical/API.md. |
| 2026-05-04 | Every snapshot is a complete state capture — no incrementals, no backup chains | The UniFi API always returns complete current state per endpoint, never deltas. Every snapshot is an independent full. No chain can be corrupted. A corrupted snapshot affects only that point in time. The real risk is catalog corruption (PostgreSQL metadata loss), not chain corruption. Mitigations: self-describing blobs (catalog rebuild from blobs), dual integrity hashes, Blob immutability, PostgreSQL automated backups, periodic integrity sweep (Phase 2). Terminology: "scheduled full" (daily) and "event-triggered full" (on change) — not "baseline" and "incremental". |
| 2026-05-04 | Dual-layer multi-tenancy: MSP Tenant → Client Site → Controller → Snapshot | MSP is the billing entity. Client Site is the end-client environment. Isolation is at the Client Site level: one Azure Blob container per client site with independent immutability lock and retention period. PostgreSQL row-level security on msp_tenant_id. Retention is configurable per Client Site (not per MSP). Snapshot strategy: daily baseline + change-triggered. Polling frequency configurable per controller (default 15 min). Schema defined in Technical/API.md. |
| May 2026 | aiounifi (MIT) is the recommended connector library | Fully permissive; no obligations beyond copyright notice retention; actively maintained (v90, March 2026); used by Home Assistant — provides community regression testing |
| May 2026 | Ubiquiti API ToS is the highest-priority licensing risk | ToS limits use to "personal use" for "your own Products"; no commercial SaaS programme exists; revocable licence; must be resolved pre-launch |
| May 2026 | Product name "UniFi Config Guard" must change | Incorporates UniFi trademark contrary to Ubiquiti guidelines; acceptable use is compatibility descriptor only ("for UniFi networks") — aligns with OI-02 |
| May 2026 | Licensing review consolidated into OI-01 lawyer conversation | Employment IP clause + Ubiquiti API ToS to be addressed in the same legal engagement to avoid duplicating legal spend |
| 2026-05-04 | Pure TypeScript connector — no third-party connector library | Architecture is TypeScript throughout (fixed). aiounifi (Python) and go-unifi (Go) both require a language sidecar, violating Simplicity First. Raw HTTP client against UniFi REST API — auth already proven in TypeScript. Eliminates all connector-layer licence complexity. |
| 2026-05-06 | Company name: RunState. Products: Config Alert + Config Recover, sold separately and bundled | Config Alert = detection and alerting (Phase 1). Config Recover = versioned history and restore (Phase 2). Separate pricing allows MSPs to adopt incrementally; bundle discount incentivises full platform adoption. "UniFi Config Guard" retired — "UniFi" in product name violates Ubiquiti trademark guidelines. |
| 2026-05-06 | Neon (serverless PostgreSQL) for dev deployment, Azure PostgreSQL deferred to production | Azure PostgreSQL Flexible Server (~$65 AUD/month) deferred until first design partner onboarding. Neon free tier (0.5GB, scales to zero) used for dev Azure deployment — fully PostgreSQL-compatible, no code changes required. Data residency (Neon runs on AWS, not Azure AUS East) is acceptable for dev; production must use Azure PostgreSQL AUS East for IRAP/compliance. Egress cost from Azure to Neon is negligible (~$0.0003/month at current poll volume). |
| 2026-05-06 | App Settings for secrets in dev, Key Vault deferred to first real MSP credentials | Azure Key Vault adds managed identity + vault setup with no product value at dev scale. App Settings (encrypted at rest) are adequate until real MSP controller credentials enter the environment. Key Vault to be introduced at first design partner onboarding. |
| 2026-05-06 | Slack alert hardcoded to critical + warning; per-channel severity routing deferred | Info severity suppressed from alerts — too noisy. Future OI-16: per-controller config in DB for severity filter and channel routing (Slack/email/Teams/PagerDuty). Build when second alert channel is added. |
| 2026-05-06 | esbuild bundling for Azure Functions monorepo deployment | npm workspace symlinks are not followed by Azure zip deployment. esbuild bundles all workspace packages into a single `dist/bundle.js`. `@azure/functions` and `pg-native` marked external (provided by runtime). Eliminates node_modules from deployment package. |
| 2026-05-06 | GitHub Actions CI: postgres service container + npm Azurite for integration tests | Storage integration tests require real Postgres and Azurite. Postgres runs as a service container (postgres:16). Azurite installed from npm (not Docker image) because the Docker image API version lags behind the Azure Storage SDK — npm always has the latest. `--skipApiVersionCheck` flag passed to Azurite. |
| 2026-05-06 | Azure resource provider registration is a one-time subscription setup | New Azure subscriptions must register Microsoft.Web and Microsoft.Storage before Bicep can create those resources. Registered manually via `az provider register`. Does not need to be in the CI workflow — registration persists on the subscription. |
| 2026-05-06 | Controller connectivity: Phase 1 targets self-hosted controllers on public VPS | Three scenarios identified — see OI-20. Phase 1 target is MSPs running self-hosted UniFi Network Application on public VPS (same REST API, Azure can reach directly). UDM-behind-NAT and UniFi Cloud Console are out of scope for Phase 1. |
| 2026-05-07 | Azure subscription created under runstate.one tenancy | All production and dev Azure resources will be provisioned under a dedicated runstate.one Azure subscription, separate from simandl.com.au. Clean separation of personal and business infrastructure, required before design partner onboarding. |
| 2026-05-07 | Cost discipline protocol added | Every new billable resource must be declared with a cost estimate before creation. All costs tracked in `Finance/COSTS.md`. No new recurring cost without a logged entry in the same session. |
| 2026-05-07 | Entra External ID tenant provisioned for RunState | Tenant: RunState (`runstate.onmicrosoft.com`). Region: Australia. Go-Local data residency enabled ($0.02 USD/MAU premium — ~$3 AUD/mo at 100 users, worth it for IRAP story). App registration: RunState Dashboard. Credentials in 1Password RunState vault. Steps 4+5 (federation + MFA) to be completed next session. |
| 2026-05-07 | OI-14 auth decision: Entra External ID confirmed, Option A (real tenant + localhost redirect URI) for local dev | No local emulator exists for Entra. Using real tenant with localhost:3000 redirect URI for dev loop. Zero extra cost. |
| 2026-05-11 | Agent model is prerequisite for design partner onboarding | All confirmed design partners (Jason, Antony) run Dream Machines behind NAT. api.ui.com (Site Manager API) investigated and ruled out — it exposes only /hosts, /sites, /devices (monitoring data), not the 8 config endpoints we poll. Commercial use terms also unclear on both APIs. Agent model (OI-39, spec at Technical/AGENT.md) is the only viable path. Port forwarding acceptable as temporary workaround for design partners during build. |
| 2026-05-13 | Meraki Phase 3 cancelled — not a viable product extension | Meraki is declining (rolling into Cisco Catalyst). Config management is handled natively by Cisco's cloud — the MSP tooling gap RunState fills on UniFi does not exist on Meraki. The pain identified in related markets (data sovereignty, controller hosting region) is a Cisco infrastructure problem, not an MSP tooling gap addressable by RunState. Source: Sunny Arora, ex-Country Manager Meraki India. The $18M–$57M Meraki TAM that underpinned the venture-scale thesis is removed. Remaining global ceiling: $15M–$30M ARR (UniFi-only). Multi-vendor expansion must target a different platform. Finance/MARKET.md and Planning/GTM.md updated accordingly. |
| 2026-05-16 | PCI-DSS v4.0 added as a target compliance framework | UniFi is widely deployed in retail. The Dream Machine / Cloud Gateway in a retail site is the merchant's Network Security Control under PCI-DSS Requirement 1, and its config history is in scope. RunState's existing capabilities already map cleanly to Req 11.5.1 (change-detection mechanism), 1.2.2 (NSC change management), 1.2.7 (six-monthly NSC review), and 10.5.1 (12-month audit log retention). Positioning RunState as a **supporting tool** for the merchant's PCI program — not a PCI service provider itself — keeps RunState outside the cardholder data environment (we poll config, not card data). Adds retail MSPs to the addressable segment. Full mapping in [Technical/COMPLIANCE.md](Technical/COMPLIANCE.md). |
| 2026-05-15 | Ubiquiti ToS + EULA — residual risk accepted; proceed with current architecture | Close reading of both documents reframed the legal position. The main ToS ("personal use") governs Ubiquiti's cloud surfaces (`ui.com`, `unifi.ui.com`, Site Manager) — not the controller-local REST API RunState polls. The EULA at [ui.com/eula](https://www.ui.com/eula/) governs the controller software, and its operative test is "owned or controlled by You or Your business organization" — which MSPs satisfy. The agent architecture isolates RunState from the ToS surface entirely. Five residual risks identified (Content distribution, undocumented-endpoint reverse-engineering language, write-path semantics, human-centred Authorised User definition, unilateral firmware/injunction/modification levers). Founder accepts risks 1–4 as interpretive frictions workable through design partner phase; risk 5 is structural and mitigated only by commercial authorisation (LIC-02). Original "pre-launch blocker" framing of LIC-01/LIC-02 dropped. Board agenda item logged for first board meeting — Conor McNair to decide on paid external legal review. Brief: [Legal/UBIQUITI-LICENSING-BRIEF.md](Legal/UBIQUITI-LICENSING-BRIEF.md). |
| 2026-05-17 | Marketing site hosts on Cloudflare Pages — per-surface deviation from §Architecture Azure SWA lock | The locked Azure SWA architecture in §Architecture applies to the **product dashboard** where data residency + Entra integration matter. The **marketing site** is a low-sensitivity public surface — Cloudflare wins on cost (unlimited bandwidth on free tier), speed (faster global CDN at Melbourne edge), and simplicity (DNS already on Cloudflare). Result: `runstate-one/marketing-site` (Astro + Tailwind 4 + TypeScript) deployed to Cloudflare Pages free tier; custom domain `stage.runstate.one` bound; form delivery via Web3Forms free tier to `accounts@runstate.one`; Ubiquiti trademark disclaimer in footer per [Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) §3. Product dashboard remains on Azure (Sprint 5 item 6 — Azure Container Apps re-stand-up). Total marketing-site infrastructure cost: $0/mo. Plan: [Planning/PLAN-marketing-site-v1.md](Planning/PLAN-marketing-site-v1.md). |
| 2026-05-17 | GitHub migration via rename-swap: `RunState` user account → `runstate-accounts` (dormant); `runstate-one` org → `RunState`; `PotatoFarmerBoat/unifi-config-guard` → `RunState/runstate`; VM 108 `/home/zac/unifi-config-guard/` → `/home/zac/runstate/` | GitHub removed the self-service "Transform user account into organization" feature (still possible via Support ticket, but slow). Rename-swap achieved the same brand-clean end state in self-service: free the bare `RunState` name on one side, claim it on the other. Repo transfer + rename done in one GitHub operation; one disruption window. Cloudflare Pages integration on `marketing-site` survived the org rename automatically (keyed by repo ID, not URL string); verified via empty test commit `7de24bb`. End state: org `RunState` owns `RunState/runstate` (the monorepo, formerly `unifi-config-guard`) and `RunState/marketing-site`. `PotatoFarmerBoat` retains its own personal repos (GTM-Library, cleaning-landing-page) and is an Owner of `RunState`. Closes OI-19 and OI-59. Resolves D1 (repo name = `runstate`) and D4 (working dir = `/home/zac/runstate/`) from [Planning/PLAN-rebrand-rename.md](Planning/PLAN-rebrand-rename.md) Phase 1; remaining phases (Azure resource rename, npm scope rename, CI/CD, broader doc sweep, agent config) still pending. |
| 2026-05-17 | Sprint 5 closed (branding push achieved); Sprint 7 opens (Onboard Antony); Sprint 8 queued (pre-public-launch readiness). Items 3–6 of old Sprint 5 redistributed. | Sprint 5's stated theme was "clear the brand work that has to land before any external eyes touch the product" — achieved (marketing site live, repo brand-clean). Items 3–6 were explicitly "queued behind" not in-scope, so moving them out matches original intent. New structure: **Sprint 7** = Onboard Antony (agent UX OI-47 + restore test OI-64). Antony is a friendly first tester (serious home user with rich config, not commercial MSP) — scope tightened: "Antony installs without hand-holding," not "all AUS MSPs solved." Bundles agent deployability with first real feature exercise. **Sprint 8** = Pre-public-launch readiness (invite-code OI-25 + Azure re-stand-up OI-65 + Rebrand Phases 2–6). Triggers: Antony pilot proven + first commercial design partner reaching pilot intent. **Note:** Gate 0 (Pty Ltd board pack) per OI-09 does NOT fire on Antony — he's not a paying customer. Gate triggers stay aimed at first $ from a commercial MSP. |
| 2026-05-18 | Sprint 11 close — IA Migration Phase B.2 complete. Agent token format + ingest URL duplication closed across 5 sites + 2 masters. New `packages/agent/src/constants.ts` (URL paths, agent-side). Extended `packages/dashboard/src/lib/agent.ts` (B.1 master) with token format constants (32 bytes / hex / SHA-256). Real Principle #9 violation in `packages/agent/src/poll.ts` (regex-derived command result URL — silent break risk) eliminated; path swap now uses constants. Functions package routes carry pointer comments (esbuild-bundled — import would inflate bundle). tsc --noEmit clean across agent + dashboard + functions; 90/90 tests pass. Memo §Phase B B.2 amended in-place during /gw-discuss with refined site list (memo's original `install.sh, agent config, onboarding UI, CLAUDE.md` was speculative; reality was different). | Second Phase B sprint validates the per-package master pattern. Cross-package SSoT enforcement uses pointer comments at the function-route definitions, not workspace imports. tsc --noEmit proved its value mid-build: caught 2 type issues (ESM `.js` extension + BinaryToTextEncoding narrowing) before they shipped. Pattern proven for B.3-B.7. |
| 2026-05-18 | Sprint 10 close — IA Migration Phase B.1 complete. Originating Principle #9 violation (agent install command duplicated across 4 places, 2026-05-18 npm publish) fully closed. Master at `packages/dashboard/src/lib/agent.ts` (already existed from commit `7694a48` earlier 2026-05-18); 3 derivation sites converted (commits `d48b231` in runstate + `b669eff` in marketing-site). v0.1.0 → v0.1.1 README drift fixed — textbook proof of why partial SSoT migrations are dangerous. Spec §SSoT Posture rules 1+2 + §Tooling anti-pattern 1 + §Variety Violation 2 mitigation marked resolved with commit refs. 90 tests passed (workspace-root substitution for plan's dashboard-only verification — direction-equivalent, no test surface in dashboard package). Approach: pointer + manual sync. Auto-generation deferred as Phase D candidate. | First Phase B sprint validates the pattern: small bounded sprints fix specific violations, spec language updated post-fix, cross-repo work coordinated (marketing-site got its own commit b669eff). Sprint pattern proven for B.2 through B.7 follow-on sprints. |
| 2026-05-18 | Sprint 9 close — IA Migration Phase A complete. `specs/INFORMATION-ARCHITECTURE.md` v1 written (590 lines) modelled on VG v2 (snapshot 2026-05-18). RunState's information system named: 10 stocks, 6 flows, 8 loops, 7 controllers, 4 variety violations, full posture set + §Tooling catalog (9 current + 10 planned). First documented VG divergence: 1Password (RunState vault) is the canonical credential store, not Vaultwarden — VG runs in simandl.co homelab; RunState is a SaaS venture with no homelab dependency. Cross-venture pointer mechanics applied: 6 snapshot headers, 0 live `../Venture Groundwork/` links. Phase B/C/D/E queue for follow-on sprints. OI-72/73/74 logged for GTM automation umbrella + cost actuals reconciliation + compliance framework change monitoring. | RunState predates VG; rather than retroactively migrating to VG's CxO taxonomy or framework structure, RunState adopts VG's framework content (stocks/flows/postures/routing rules) while keeping its own document, OI numbering, sprint cadence. The umbrella migration memo (`Operations/MEMO-2026-05-18-ia-migration.md`) sequences this; Phase A produces the diagnostic spec; Phases B-E follow. |
| 2026-05-18 | Custom domains `api.runstate.one` + `app.runstate.one` bound with Azure managed SSL | `api.runstate.one` → Function App (`rs-dev-functions`); `app.runstate.one` → Container App dashboard. Both use Azure managed certs (GeoTrust/DigiCert, auto-renewing, free). DNS set to grey cloud (DNS-only) in Cloudflare — required for Azure cert validation. `NEXTAUTH_URL` updated to `https://app.runstate.one` on Container App env var and in `infra/main.bicep`. Entra External ID app registration updated with `https://app.runstate.one/api/auth/callback/azure-ad` redirect URI. Ingest URL hardcoded in agent at `https://api.runstate.one/api/agent/ingest`. |
| 2026-05-17 | Staging/UAT environment for dashboard deferred — not built now | Built/standing pattern decision. Container Apps revisions support traffic-splitting blue/green within a single environment, giving safe deploys without a separate staging RG. Cost of provisioning idle staging now: ~$5–15 AUD/month for ACR Basic + blob at rest + Container Apps Env baseline. Cost of NOT having staging at current scale: zero — there's no production traffic to protect (platform offline by design, 0 customers, 0 design partners on the platform). **Trigger to build:** first commercial design partner producing real config data AND a deploy Zac is nervous about, OR a second deployer joining. Tracked as **OI-66**. Until then: stand up `rs-dev` only via OI-65, use Container Apps revisions for any safe-deploy concerns. |
| 2026-05-18 | Agent-everywhere is the canonical architecture; cloud-direct is legacy | Surfaced during Sprint 7 retro: every confirmed design partner needs an agent anyway (UDM behind NAT), so the cloud-direct path adds code without adding customers. Wins: one code path (delete configPoller, drop username/password_enc columns, no decryption in cloud), no customer credentials in cloud DB, no outbound from Azure into customer networks (cleaner compliance + PCI story for retail MSPs, cleaner Essential Eight story for gov), and at 1000+ controllers ~$190 AUD/month bandwidth savings (Azure outbound vs free inbound). Cloud-direct stays operational for Antony pilot and any prior cloud-direct customers (currently 0). New customers default to agent. Full deprecation of cloud-direct after Antony pilot stabilises + 2-3 sprints. Tracked as OI-70. |
| 2026-05-17 | Sprint 7 item 1 scope expansion -- rebrand Phases 2/3/4/6 folded into Azure re-stand-up | Original [Planning/PLAN-rebrand-rename.md](Planning/PLAN-rebrand-rename.md) Phase 2 assumed an existing Azure environment that needed blob migration + cutover + decommission. We tore the env down 2026-05-13 to save cost -- greenfield. Creating new resources with new names is no harder than creating with old names. Phase 3 (npm scope `@unifi-config-guard/*` -> `@runstate/*`) is heavier work but pairs naturally because the same packages get built and deployed in the same sprint; doing the rename now means CI never builds `@unifi-config-guard/*` artefacts again. Phase 4 (CI/CD refs) and Phase 6 (agent default ingest URL) are cheap to include. Sprint 8 item 3 reduced to **Phase 5 only** (broader doc sweep). Locked decisions in [Planning/PLAN-azure-re-stand-up.md](Planning/PLAN-azure-re-stand-up.md): (1) Phase 3 npm rename executes first (biggest blast radius + best regression test via 90-test suite); (2) $20 AUD/month budget threshold as circuit breaker (3-4x expected pilot cost); (3) subscription rename `unifi-config-guard` -> `RunState` in this plan window (cosmetic). Surprises encountered + fixed inline: AZURE_CREDENTIALS GitHub Secret embedded a non-existent subscription ID (rotated SP credential, updated secret); fresh subscription had no resource providers registered (registered Microsoft.Web/Storage/App/ContainerRegistry); `infra/main.bicep` lines 46-47 still hardcode `ucg` prefix in Storage Account + ACR uniqueString naming (functional but cosmetic; tracked for Phase 5). |

---

## Open Items

| ID | Item | Priority | Owner | Status |
|---|---|---|---|---|
| OI-01 | Employment contract IP clause — lawyer review | ✅ Resolved | Zac | Resolved May 2026 — Conor McNair reviewed Veeam contract informally. No IP conflicts with current scope. Gate moved to Pty Ltd incorporation before first paying customer. **When engaging external lawyer, consolidate with LIC-01 (Ubiquiti API ToS review) in the same engagement.** |
| OI-02 | Product name & domain registration | ✅ Resolved | Zac | Resolved 2026-05-06 — Company: RunState. Products: Config Alert (detection + alerting) and Config Recover (versioned history + restore). Domain: RunState.one registered. |
| OI-03 | 5 MSP design partner conversations | 🟠 High | Zac | Open |
| OI-04 | Azure tenant setup (Australia East region) | ✅ Resolved | Claude Code | Resolved 2026-05-04, updated 2026-05-17 — Subscription: `RunState` (ID `23b5a5f0-089c-4822-9666-3fe5b5e76f72`, Tenant simandl.com.au `eacfbeed-137c-4c54-b22d-272be2dcd630`). Active resource group: `rs-dev`, Australia East. Resource providers registered: Microsoft.Web, Microsoft.ContainerRegistry, Microsoft.Storage, Microsoft.App. Service principal `ucg-github-deploy` (appId `78cca68f-706d-4140-8e51-e41ce90c7fb6`) has Contributor on rs-dev; secret rotated 2026-05-17 and stored as GitHub Secret `AZURE_CREDENTIALS` on RunState/runstate. Prior subscription `unifi-config-guard` (`cb0274bf-...`) decommissioned. |
| OI-13 | Azure subscription hardening | 🟠 High | Claude Code | Backlog — do before any real data or MSP credentials touch the environment. Covers: budget alert (~$50 AUD/mo dev cap), no-owner-for-daily-work (create a contributor service principal), MFA enforced on subscription, resource locks on storage/DB, Azure Policy to restrict to Australia East only, activity log alerts for privilege escalation. |
| OI-05 | UDM Pro (~$300–500 AUD secondhand) | 🟡 Medium | Zac | Open — UDM sufficient for Phase 1 |
| OI-06 | Pricing validation with MSP design partners | 🟠 High | Zac | Open |
| OI-07 | Part-time developer from network | 🟡 Medium | Zac | Open |
| OI-08 | Failing SSD (zfs-ssd pool suspended, VM 104 offline) | 🔴 Critical | Zac | Active — SSD in transit |
| OI-09 | Gate 0 — Board pack drafted and presented to Conor McNair re: Pty Ltd incorporation | 🟠 High | Zac | Open — triggered before first paying customer, not before MSP outreach |
| OI-11 | Conor McNair IP clause review — completed informally | ✅ Resolved | Zac | Resolved May 2026 — no IP conflicts with current scope |
| LIC-01 | Paid external legal review of Ubiquiti ToS + EULA position | 🟡 Board decision | Conor McNair | **Founder-accepted risk 2026-05-15.** Brief: [Legal/UBIQUITI-LICENSING-BRIEF.md](Legal/UBIQUITI-LICENSING-BRIEF.md). Board agenda item at first board meeting — Conor decides whether to commission paid review now, defer to a gate (e.g. first $100k ARR), or proceed on documented risk acceptance. Founder recommendation: defer. |
| LIC-02 | Ubiquiti commercial authorisation — contact via Leader Systems (preferred) or legal@ui.com. Frame inside EULA's "owned or controlled" scope, not as a request to extend it | 🟠 High | Zac | Open. Desirable, not gating launch. Durable mitigation for residual risk 5 (unilateral firmware / injunction / ToS-EULA modification levers). Pursue via Leader Systems combined with OI-12 conversation. **Bundle three asks in one engagement** per [Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) §4: (1) commercial authorisation for REST API use, (2) trademark licence for UniFi wordmark / logotype on marketing surfaces, (3) ISV directory listing if one exists internally. |
| LIC-03 | Trademark search — RunState, Config Alert, Config Recover | ✅ Resolved | Zac | Resolved 2026-05-06 — All three terms searched on Australian Trade Marks Register (IP Australia ATS). Zero results for RunState, Config Alert, Config Recover. Clear to proceed. Formal clearance search (including phonetic variants) to be confirmed with lawyer when consolidating LIC-01/LIC-02 engagement. |
| LIC-04 | MPL-2.0 compliance procedure — only needed if go-unifi is selected; establish file-modification tracking process | ✅ Resolved | Claude Code | Resolved May 2026 — go-unifi not selected; MPL-2.0 obligation does not apply. |
| LIC-05 | Library selection — Go (go-unifi / ubiquiti-community SDK) vs Python (aiounifi) — must decide before connector build begins | ✅ Resolved | Zac + Claude Code | Resolved 2026-05-04 — pure TypeScript connector, raw HTTP. No third-party connector library. See Key Decisions Log. |
| OI-12 | Ben Klason conversation — Leader, Director of Enterprise. Validates AUS UniFi MSP count (critical gap) and opens GTM channel relationship | 🔴 Critical | Zac | In progress — LinkedIn DMs went unanswered. Ben replied 2026-05-13 directing contact to ben@leadersystems.com.au. Email sent 2026-05-13 (scheduled delivery 2026-05-18 06:00 AEST) asking for read on AUS UniFi MSP count + config management pain signal; soft 20-min call ask framed around channel growth upmarket. **Follow up after Tuesday 2026-05-19 if no reply.** Saved at [Planning/Outreach/Ben-Klason-Email-2026-05-13.md](Planning/Outreach/Ben-Klason-Email-2026-05-13.md). |
| F-01 | Excel financial model — `Finance/UCG-Financial-Model-v1.xlsx` | 🟠 High | Claude Code | Open — build deferred. PowerShell COM automation loses session state between tool calls. Two approaches for next session: (1) write complete script as single `.ps1` file; (2) use `exceljs` Node.js library on VM 108 (recommended — more reliable). Model spec: 5 sheets (Assumptions, Slow, Base, Fast, Summary), 36 months, named cells, live formulas, orange cells for unvalidated assumptions. |
| OI-14 | Auth vendor decision — Clerk vs Microsoft Entra External ID | ✅ Resolved | Zac + Claude Code | Resolved 2026-05-08. Entra External ID tenant live, MFA CA policy enabled, redirect URI registered, sign-in flow verified end-to-end in browser (zachary@simandl.com.au). Dashboard running on VM 108 via SSH tunnel. |
| OI-15 | Multi-tenant data isolation model — PostgreSQL | ✅ Resolved | Claude Code | Resolved 2026-05-04 — row-level security on msp_tenant_id. Every table carries msp_tenant_id and client_site_id as denormalised columns. Isolation at Client Site level: one Blob container per client site. Full schema in Technical/API.md. |
| OI-16 | Alert severity toggle + per-channel routing | 🟡 Medium | Claude Code | Backlog — currently hardcoded to critical+warning → Slack. Future: per-controller config in DB for which severities alert, which channel/integration receives them (Slack/email/Teams/PagerDuty). Build when second alert channel is added. |
| OI-17 | M365 tenancy migration — move RunState.one to dedicated tenancy | 🟡 Medium | Zac | Backlog — accounts@runstate.one currently a shared mailbox in simandl.com.au M365. Migrate to a dedicated runstate.one Microsoft 365 tenancy before first paying customer or Pty Ltd incorporation. Triggers: Gate 2 (first revenue) or when simandl.com.au personal/business separation becomes important. |
| OI-18 | Neon account (dev PostgreSQL) | ✅ Resolved | Zac | Resolved 2026-05-06 — Account created at neon.tech via accounts@runstate.one. Project: runstate-dev. Region: AWS US East 1. Postgres 17. Connection string in 1Password → RunState vault. |
| OI-19 | GitHub organisation | ✅ Resolved | Zac | **Resolved 2026-05-17.** Final state: org is `github.com/RunState`, repos `RunState/runstate` (was `PotatoFarmerBoat/unifi-config-guard`) and `RunState/marketing-site` (was `runstate-one/marketing-site`). Owners: `PotatoFarmerBoat` (Zac's personal account) — `runstate-accounts` user (former bare-name account) is dormant pending optional deletion. Path taken: rename-swap rather than user→org conversion (GitHub removed the self-service "Transform account" feature). See Key Decisions Log 2026-05-17. |
| OI-20 | Controller connectivity model — Phase 1 scope definition | ✅ Resolved | Zac + Claude Code | **Resolved 2026-05-13.** Agent model is the connectivity solution. Core agent is functional — polls all 8 endpoints, ships payloads to agentIngest, writes config with 600 perms, registers as Linux systemd service. Deployment requires Linux + CLI skills (see OI-47 for UX friction). api.ui.com ruled out (OI-40). Port forwarding remains a design partner workaround option. |
| OI-21 | Cost audit — all existing components | ✅ Resolved | Claude Code | Resolved 2026-05-07 — Full component audit in `Finance/COSTS.md`. Per-component cost drivers documented for Functions, Blob Storage, PostgreSQL, Service Bus, Entra. Derived from actual poller code (2,880 invocations/controller/month, 23,040 blob ops, 8 DB inserts per poll). |
| OI-22 | COGS model | ✅ Resolved | Claude Code | Resolved 2026-05-07 — COGS model in `Finance/COSTS.md`. Per-controller cost: $65.48 at 1 controller, $6.89 at 10, $1.68 at 50, $1.03 at 100. PostgreSQL ($65/mo fixed) dominates at low volume; blob ($0.38/controller/mo) is the variable driver. Functions free through ~108 controllers. Gross margin ~86–98% at $50/controller (illustrative — OI-06 required for final pricing). |
| OI-23 | Licensing / entitlement service — grant dashboard access to paying users | 🟡 Medium | Claude Code | Backlog. When a user pays, their account must be granted access to the dashboard. Needs: a licence record in PostgreSQL (msp_tenant_id, plan, controller_limit, valid_from, valid_until), a check on every authenticated request (middleware), and an admin path to provision/revoke licences. Integrate with billing (Stripe or equivalent) when billing is added. Build after first design partner onboarding flow. |
| OI-25 | Invite-code gate on onboarding — restrict signups to invited MSPs only | 🟡 Medium | Claude Code | Backlog. Before public launch, add an invite code field to Step 1 of the onboarding wizard. Codes stored in a DB table (invite_codes: code, created_by, used_by, used_at). Onboarding profile API rejects requests with invalid/already-used codes. Lets Zac control who can register during design partner phase. Build before any public-facing marketing. |
| OI-24 | GTM channel model evaluation — direct vs distributor vs reseller | 🟠 High | Zac | Backlog. Before scaling sales, evaluate go-to-market channel options: (1) Direct to MSP — highest margin, full control, slower reach; (2) Distributor model (e.g. Leader Systems) — leverages existing MSP relationships, faster reach, margin compression, dependency risk; (3) Reseller/referral program — MSPs white-label or refer, incentive design complexity. Key questions: does Leader (or equivalent) carry SaaS? What margin do they expect? Does channel conflict with direct outreach to design partners? OI-12 (Ben Klason / Leader conversation) is the natural place to pressure-test this. Document decision in GTM.md before first commercial conversation. |
| OI-27 | Slack webhook URL — make configurable per client site | 🔴 Critical | Claude Code | Backlog. Currently hardcoded as SLACK_WEBHOOK_URL Azure env var. Spec (ALERTS.md) requires per-client-site webhook URL stored in DB. MSPs cannot configure alerting themselves. Blocks any multi-MSP deployment. Build before first paying customer: add slack_webhook_url column to client_sites, UI field in onboarding/settings, read from DB in poller instead of env var. |
| OI-28 | Email delivery channel | 🟠 High | Claude Code | Backlog. ALERTS.md lists email as a Phase 1 delivery channel alongside Slack. Not built. Required for MSPs without Slack. Implement via SendGrid or SMTP. Per-client-site config stored in DB alongside slack_webhook_url. |
| OI-29 | Per-client-site alert severity threshold | 🟡 Medium | Claude Code | Backlog. ALERTS.md spec: MSPs can set a minimum severity threshold per client site (e.g. critical only). Currently hardcoded to critical+warning globally. Add alert_min_severity column to client_sites; poller reads it before dispatching. |
| OI-30 | Azure Service Bus — decouple alerts from poller | 🟡 Medium | Claude Code | Backlog. Architecture decision: alerts dispatched via Service Bus, not inline from poller. Current implementation fires Slack alerts synchronously inside pollSingleController(). Works but violates the intended architecture: a failed alert dispatch can mask a successful poll, and alert channels cannot be added without modifying the poller. Introduce Service Bus when adding the second alert channel (OI-28). |
| OI-31 | Object-level restore | 🟠 High | Claude Code | Backlog. BACKUP.md Phase 2 item. Current restore is endpoint-level (full section overwrite). Object restore targets a single named item matched by object_name, not _id. Powers the true undo button for a single change event. Build after design partner feedback on endpoint restore. |
| OI-32 | Snapshot browser | 🟠 High | Claude Code | Backlog. Currently restore is only accessible via the alerts table (snapshot_before_id). MSPs have no way to browse all snapshots for a controller and pick an arbitrary restore point. Build a per-controller snapshot history view: list all snapshots with endpoint, captured_at, snapshot_type; click any to open RestoreModal. |
| OI-33 | Azure Blob immutability policy | 🔴 Critical | Claude Code | Backlog. BACKUP.md compliance requirement. Blob containers must have an immutability policy set matching client_sites.retention_days. Without it, snapshots can be deleted — compliance evidence is not tamper-evident. Enable on container creation during onboarding. Blocks any compliance-sensitive customer. |
| OI-34 | Retention period UI | 🟡 Medium | Claude Code | Backlog. retention_days column exists on client_sites table (default 90). No UI for MSPs to view or change it. Add to controller/site settings page. Tier minimums defined in BACKUP.md must be enforced (Starter=30, Growth/Pro=90, Scale=365). |
| OI-35 | Brand identity — logo and colour scheme | 🟡 Medium | Zac + Claude Code | Backlog. Before any public-facing materials. Process: (1) Establish brand feelings and positioning — what RunState should convey emotionally (trust, precision, calm, control). (2) Research colour theory and symbology informed by those feelings and by RunState's differentiators (MSP-first, compliance-ready, restore confidence). (3) Design or commission logo using those inputs. Consider: network/config metaphors, dark-first aesthetic (UniFi-aligned), avoid clichés (shields, padlocks). Document rationale in GTM.md Brand section. |
| OI-36 | AI-generated content IP — ToS review | ✅ Resolved | Zac | Resolved 2026-05-16 — Anthropic ToS confirmed: outputs generated by Claude are owned by the user (Zac / RunState). Text, copy, design briefs, and code produced by Claude are commercially usable without restriction. Image generation tools (Midjourney, DALL-E, etc.) to be reviewed individually if commissioned — not blocking current work. Visual identity work unblocked for text and AI-assisted content. |
| OI-37 | Trade mark registration — RunState, Config Alert, Config Recover | 🟠 High | Zac | Backlog — after LIC-03 search clearance (done) and OI-36 IP review. Register all three marks with IP Australia (TM Headstart or standard application). Estimated cost: ~$250 AUD per class per mark. Three marks × one class (class 42, software services) = ~$750 AUD. Gate: consolidate with OI-01/LIC-01 external lawyer engagement — lawyer can lodge or advise on self-filing. Do not register before confirming no AI-generated logo IP issues (OI-36). |
| OI-38 | Home Lab Free Tier — product + infrastructure | 🟠 High | Claude Code | Backlog. PLG growth strategy (GTM.md). Spec: 1 controller, invite-only (OI-25 invite codes), home-use-only EULA, 60-min polling, 7-day retention, Slack+critical only, no compliance packs, restore kept (it's the wow moment). Implementation: (1) add `home` plan type to DB; (2) enforce limits in poller (poll frequency per plan) and dashboard (retention query window, alert severity filter, channel restriction); (3) EULA acceptance flow on onboarding for Home users; (4) upgrade prompts at natural limit-hit moments (retention warning, polling speed callout). Cost per home user: ~$0.38/mo blob only. Gate: OI-25 (invite codes) must be built first. Do not launch until product is stable enough for unsupported self-service onboarding. |
| OI-39 | Agent model — spec complete, build deferred | 🟠 High | Claude Code | Backlog. Full PRD at `Technical/AGENT.md`. Architecture: lightweight Node.js process (npm global install + systemd service) on MSP LAN polls controller locally, ships raw endpoint payloads to new `POST /api/agent/ingest` Azure Function via agent token (Bearer, 256-bit, stored hashed). Diff + enrichment + alerting all run in cloud (agent is dumb). Onboarding: connection type selector in Step 2, agent token generation, install command display, agent-status polling until first ingest. New DB columns: `connection_type TEXT NOT NULL DEFAULT 'cloud'`, `agent_token_hash TEXT`. Build deferred pending OI-40 (api.ui.com investigation). If api.ui.com is not viable, this is Sprint 7. Open questions before build: Q1 npm vs binary, Q2 multi-controller, Q4 offline behaviour (all provisionally answered in AGENT.md §Open Questions). |
| OI-40 | Ubiquiti api.ui.com investigation — alternative to agent model | ✅ Resolved | Claude Code | Resolved 2026-05-11. **NOT viable as agent replacement.** The Site Manager API (developer.ui.com) exposes only: `/v1/hosts`, `/v1/sites`, `/v1/devices` (basic device status + aggregated stats). All 7 of the 8 config endpoints RunState needs (firewallrule, networkconf, wlanconf, portconf, routing, user, setting) are NOT exposed in the cloud API. The API is also currently read-only — no config management writes. Ubiquiti's own docs state: "fallback to the Classic/Local Controller API is necessary for endpoints not yet exposed officially." Commercial use terms also unclear. **Decision: proceed with OI-39 agent model build. api.ui.com is a monitoring/aggregation API, not a config management API.** |
| OI-41 | Agent: token rotation from dashboard | 🟡 Medium | Claude Code | Backlog. Dashboard UI to revoke and regenerate agent token without reinstalling agent; agent polls for token state on startup. Build after design partner feedback on agent stability. Source: `Technical/AGENT.md §Authentication`. |
| OI-42 | Agent: `minAgentVersion` enforcement in ingest response | 🟢 Low | Claude Code | Backlog. Ingest returns minimum supported agent version; agent logs warning if below and continues (no forced cutoff in Phase 1). Build when versioning discipline becomes necessary. Source: `Technical/AGENT.md §Update Mechanism`. |
| OI-43 | Agent: remote poll interval control via ingest response | 🟢 Low | Claude Code | Backlog. Ingest response includes poll interval so dashboard can adjust it remotely without config file edit. Spec explicitly marks this "Future". Source: `Technical/AGENT.md §Polling Frequency`. |
| OI-44 | Agent: Windows platform support | 🟡 Medium | Claude Code | Backlog. npm package + Windows Service (node-windows or NSSM). Config at `%ProgramData%\RunState\Agent\config.json`, ACL-protected. No design partner has requested Windows install; defer until demand confirmed. Source: `Technical/AGENT.md §Target Platforms`. |
| OI-45 | Agent: Docker container image | 🟢 Low | Claude Code | Backlog. Optional delivery for MSPs already running Docker on-site. No design partner has requested it. Source: `Technical/AGENT.md §Target Platforms`. |
| OI-46 | Agent: auto-update check on startup | 🟢 Low | Claude Code | Backlog. Phase 2: agent checks for updates on startup and prints notice. Manual update (`npm update -g @runstate/agent`) is Phase 1 behaviour. Source: `Technical/AGENT.md §Update Mechanism`. |
| OI-47 | Agent deployment UX — Linux + CLI requirement is a blocker for most AUS MSPs | 🔴 Critical | Claude Code | Current install requires Linux and command-line skills. Confirmed 2026-05-13: this skill profile is rare in AUS MSP land. The agent works technically but cannot be handed to a design partner without hand-holding. Must solve before design partner onboarding can scale. Options: (1) Docker Compose one-liner (most MSPs already run Docker); (2) shell script installer that handles deps + systemd registration; (3) hosted agent on MSP's existing Linux VM with guided steps. |
| OI-48 | Marketing GIF — animated product demo for website and social | 🟠 High | Claude Code | Produce an animated GIF (or MP4/WebM) showing the core product loop: config change detected → alert fires in Slack → diff shown → restore initiated → restored confirmation. For use on the homepage hero, sales one-pager, and LinkedIn/social. Build after homepage wireframe is finalised so the UI shown in the GIF matches the live product. |
| OI-49 | Marketing site — social proof slot | 🟡 Medium | Claude Code | Backlog. Currently 0 design partner conversions (per `project-gtm-reality-2026-05-13` memory). Add page structure for logo strip / testimonials / counter when first design partner converts. **Currently no social proof exists — section omitted from v1 launch rather than shown empty.** Pre-launch must replace the imagined quote in `Brand/WEBSITE-COPY.md` §Customer Quote (sourced from `Brand/BRAND-BRIEF.md` §7) with a real design partner quote. |
| OI-50 | Marketing site — FAQ section | 🟡 Medium | Claude Code | Backlog. Common objections for technical SaaS — security model, data residency, what happens if RunState goes down, how the agent works, what's available now vs Phase 2. Compliance buyers especially expect this. Build before public launch. |
| OI-51 | Marketing site — About page | 🟡 Medium | Claude Code | Backlog. **Company + problem focus** (NOT founder-led, per Zac 2026-05-16). Tell the story of the problem (silent config changes, broken audit trails, no undo for UniFi networks) and why RunState exists to solve it. Brief founder section — 60–80 words on Zac's Veeam background — but not prominent. Sequence: problem first, RunState as the answer second, founder context as supporting credibility third. |
| OI-52 | Documentation site — getting started + technical docs | 🟠 High | Claude Code | Backlog. **Required before any design partner can self-serve onboard.** Cover: getting started (account → controller connect → first alert), agent installation guide, controller setup (cloud-direct vs agent), Slack integration setup, restore workflow walkthrough, troubleshooting, FAQ. Separate IA from marketing site — `/docs` route or `docs.runstate.one` subdomain. Static site generator (Docusaurus, Nextra, or markdown-driven Astro). |
| OI-53 | Marketing site — Integrations visual section | 🟢 Low | Claude Code | Backlog. **Deferred per Zac 2026-05-16.** Show Slack/email/Teams/PagerDuty integration logos as a visual section. Not for v1 launch. Build after first integration beyond Slack is live (see OI-28: email). |
| OI-54 | VM 108 CPU type — Proxmox `kvm64` → `host` | ✅ Resolved | Claude Code | **Resolved 2026-05-16.** VM 108 was running on Proxmox baseline `kvm64`, which lacks SSE4.2/AVX/AVX2 — broke sharp and any prebuilt-binary npm package needing modern x86 microarchitecture. Bumped to `host` via `sudo qm set 108 --cpu host` on mox1 (zac@192.168.10.2 with passwordless sudo). VM 108 now exposes Ryzen 7 5700G flags (`sse4_2`, `avx`, `avx2`, `sha_ni`). Brief reboot required; SSH host key reused. |
| OI-55 | `favicon.ico` regeneration from `mark.svg` | ✅ Resolved | Claude Code | **Resolved 2026-05-16.** Previously deferred from Task 3 of `Planning/PLAN-marketing-site-v1.md` because sharp couldn't load (see OI-54). After OI-54 fix, installed ImageMagick 6 (`sudo apt install imagemagick`) on VM 108 and ran `convert public/mark.svg -resize 32x32 public/favicon.ico` — produces a valid 32×32 32-bit ICO (4286 bytes). Deployed to `stage.runstate.one`. |
| OI-56 | Bitwarden sweep for accidental `accounts@runstate.com` signups | 🟠 High | Zac | Open. On 2026-05-16, Zac discovered he'd created the Cloudflare account using `accounts@runstate.com` (a typo — `.com` not `.one`). The `runstate.com` domain is owned by an unrelated US party with active MX records pointing at wizmail.org — any verification emails for RunState venture signups using that typo landed in a stranger's inbox. The Cloudflare account was salvaged by changing the email to `accounts@runstate.one` before verification expired. **Audit needed:** search Bitwarden / signup history for any other places `accounts@runstate.com` was used (especially anything financial, anything holding RunState IP). Each one needs to be either email-changed to `.one` or re-registered. |
| OI-57 | Lighthouse Performance verification on `stage.runstate.one` | 🟡 Medium | Claude Code | Open. `Planning/PLAN-marketing-site-v1.md` verification criterion ("Homepage built: no Lighthouse Performance score below 95 mobile + desktop") not yet measured. PageSpeed Insights API requires a Google Cloud project + API key (default unauthenticated quota is 0); Chromium install on Ubuntu 24.04 redirects to snap with known headless issues. **Two paths to close:** (1) manually run `https://pagespeed.web.dev/?url=https%3A%2F%2Fstage.runstate.one%2F` and record the score; (2) install Chromium via Playwright (`npx playwright install chromium`) on VM 108 + run lighthouse CLI. Confidence the score is ≥95 is high (pure static Astro + Cloudflare CDN Melbourne edge) but formal measurement is still pending. |
| OI-58 | Marketing site — OG / canonical URL handling on stage vs apex | 🟢 Low | Claude Code | Backlog. `Layout.astro` defaults `canonical = "https://runstate.one"` (apex). When `stage.runstate.one` is shared in channels that show OG previews (Slack, LinkedIn), the card points at apex — which currently 404s because apex isn't deployed yet. Fix: accept per-page canonical/og URL override props, or detect actual deployment URL at build via Astro env vars. Low priority — stage URL is shared via DM/email, not social. Resolves naturally when apex goes live. |
| OI-59 | "RunState" personal GitHub account → organisation conversion | ✅ Resolved | Zac | **Resolved 2026-05-17 via rename-swap (not conversion).** GitHub has removed the self-service "Transform account into organization" UI option — the only paths now are GitHub Support tickets or rename-swap. Executed the rename-swap: `RunState` user → `runstate-accounts`; `runstate-one` org → `RunState`. End state matches what conversion would have produced (bare `RunState` name held by an org), entirely self-service, reversible at every step. `runstate-accounts` user account **kept dormant** (Zac's call 2026-05-17 — no deletion). Still appears as an Owner of the `RunState` org alongside `PotatoFarmerBoat`. |
| OI-60 | Data-location ground rules — PII content audit | 🟠 High | Zac | **Progressed 2026-05-17.** Phase 6 (Information Architecture) opened in Venture Groundwork — `specs/INFORMATION-ARCHITECTURE.md` skeleton drafted, D1/D2/D3 decisions locked (conservative PII threshold + public-source exemption + synthesis IP rule; project-directory pattern with sibling non-tracked folders; tangent ventures stay in parent until commitment). Awaiting Phase 6 Sprint Item 2 (`/gw-new-project` scaffold) + OI-21 (RunState local migration to project-directory pattern). Once those land, OI-60 resolves. Full memo: [Operations/MEMO-data-location-ground-rules-2026-05-17.md](Operations/MEMO-data-location-ground-rules-2026-05-17.md). **[AUDIT 2026-05-19 — Sprint 12 / Phase B.7 — found `Planning/MSP-Prospect-Tracker.xlsx` was tracked despite `.gitignore` intent (`.gitignore` only blocks future commits, not already-tracked files). Untracked via `git rm --cached` (commit pending). File stays on disk; `.gitignore` now actually effective. History purge (3 commits contain the file) deferred to **OI-75** — needs separate decision (force-push to `main` required, breaks clones). Other PII-adjacent paths clean (Contacts/MSP-Conversations/Outreach/Discovery/Collateral all properly ignored). Structural fix (project-directory pattern move) is Phase C trigger.]** |
| OI-61 | Cross-venture index / project tracker — surface tangent roadmap items across ventures; replaces ad-hoc OneDrive+GitHub de facto tracker | 🟡 Medium | Zac | Backlog. Surfaced during Venture Groundwork Phase 6 /gw-discuss 2026-05-17. Tangent ventures (e.g. BedrockVault from RunState) live inside their parent venture as roadmap/pivot items, but a cross-venture index is needed to surface them outside the parent. Currently OneDrive folders + GitHub repos act as de facto trackers — missing a deliberate layer. Mirrored to Venture Groundwork OI-23. |
| OI-62 | Marketing site — OG image (1200×630) for social shareability | 🟡 Medium | Claude Code | Backlog. Required before apex `runstate.one` public launch. Currently no OG image set in `Layout.astro` — social previews on LinkedIn / Slack / Twitter / iMessage fall back to a default or none. Spec: 1200×630px PNG (or static JPEG); should use the brand mark + wordmark from `Brand/logos/` against a brand-coloured background per `Brand/IDENTITY.md`. Add `<meta property="og:image">` referencing it in `Layout.astro`. Spec context: [Planning/PLAN-marketing-site-v1.md](Planning/PLAN-marketing-site-v1.md) §Deferred. Surfaced by /gw-close 2026-05-17. Resolves naturally with v2 marketing-site launch. |
| OI-63 | Marketing site — Privacy policy + Terms of Service | 🟠 High | Zac | Required before public launch at apex `runstate.one` (and arguably before any externally-shared `stage.runstate.one` link to an unknown party). Currently no `/privacy` or `/terms` pages exist. `PLAN-marketing-site-v1.md` §Deferred said "fold into OI-01 / LIC-01" but neither covers this work directly (OI-01 = Veeam IP clause, resolved; LIC-01 = Ubiquiti ToS/EULA review, different scope). Action: bundle into the next external-lawyer engagement (alongside OI-01 → LIC-01 → LIC-02 → OI-37 if those consolidate). Draft baseline can be generated via templates (e.g. Termly, Iubenda) but final review by counsel before publishing. Spec context: [Planning/PLAN-marketing-site-v1.md](Planning/PLAN-marketing-site-v1.md) §Deferred. Surfaced by /gw-close 2026-05-17. |
| OI-64 | Restore write path qualification — routing + portconf endpoints | 🟡 Medium | Zac (source partner) + Claude Code (run test) | Restore preview works for `/rest/portconf` and `/rest/routing` (auth + fetch + diff confirmed 2026-05-09 during Phase 2 Sprint 1). Write path is untestable on lab UDM (0 port profiles, 0 static routes). Need design partner controller with at least one port profile or static route configured. Approach: snapshot, write via restore, verify change landed on controller, document result in [Technical/API.md](Technical/API.md) and [Planning/GTM.md](Planning/GTM.md). Candidate partners: Jason or Antony. Spec proxy for Sprint 5 item 5. Surfaced by /gw-close 2026-05-17 process gap. |
| OI-65 | Re-stand-up Azure dev environment (Functions + dashboard Container App) | 🟡 Medium | Claude Code (execute) + Zac (when-to-trigger) | Azure dev torn down 2026-05-13 to save cost while platform offline by design. Re-stand-up triggered when a design partner is ready to log in. Scope: re-provision dev RG (`rs-dev` post-rebrand, or `ucg-dev` if rebrand Phase 2 not yet shipped), deploy Function App + Container Apps env via Bicep [infra/main.bicep](infra/main.bicep), push dashboard Docker image via [.github/workflows/deploy-dashboard.yml](.github/workflows/deploy-dashboard.yml), point DNS, **re-enable the disabled Deploy CI jobs** (remove `false && ` from `if:` conditions in both `deploy-functions.yml` and `deploy-dashboard.yml`). Neon PostgreSQL is still live + seeded — no DB restore needed. GitHub secrets should still be present (verify before triggering). Estimated re-stand-up: ~30 min once triggered. Pair with [Planning/PLAN-rebrand-rename.md](Planning/PLAN-rebrand-rename.md) Phase 2 if rebrand hasn't shipped yet — do both renames in one go. Spec proxy for Sprint 8 item 2. Surfaced by /gw-close 2026-05-17 process gap. |
| OI-66 | Staging / UAT environment for dashboard | 🟢 Low | Claude Code (when triggered) | Backlog. Decision 2026-05-17: do NOT build a staging/UAT environment now. Reasoning in Key Decisions Log 2026-05-17. Container Apps revisions support traffic-splitting blue/green deploys — adequate for safe single-deployer workflow. **Trigger to build:** first commercial design partner producing real config data through the platform AND a deploy that scares Zac (i.e. genuine "I need to test this before customers see it" moment) OR second deployer joining. Estimated baseline cost when built: ~$5–15 AUD/month idle (ACR Basic + blob storage at rest + Container Apps Env baseline; Function App + Container App scale to zero). When triggered, scope is: parallel `rs-staging` RG mirroring `rs-dev`, same Bicep template with different parameters, separate Neon project (or schema) to isolate data, separate Entra External ID app registration for staging redirect URIs, CI promote-to-prod gate in `deploy-dashboard.yml`. |
| OI-67 | Agent-connected controllers — demand-poll for fresh state before restore preview | 🟡 Medium | Claude Code | Backlog. Current behaviour for agent-connected controllers: restore preview uses the latest ingested snapshot as "current state" — which may be up to one poll interval stale (default 15 min). For Antony pilot this is acceptable. For broader MSP use, a stale preview can mislead. Mechanism: cloud queues a high-priority "poll-now" command via the same channel as restore commands; agent picks up on next normal poll, executes immediately, ingests fresh state, marks command complete; dashboard waits for command completion before rendering preview. Generalises the cloud→agent command channel. Source: [Planning/PLAN-agent-side-execute.md](Planning/PLAN-agent-side-execute.md) §Deferred. |
| OI-68 | `agent_commands` expiry sweep / background cleanup | 🟢 Low | Claude Code | Backlog. `agent_commands` table has `expires_at` (default `queued_at + 24h`). Commands not picked up by the agent within that window should be auto-marked `status='expired'` so the dashboard can show "agent unreachable" rather than perpetual "queued." Phase 1: manual cleanup acceptable for Sprint 7 pilot. Phase 2: cron / Timer Function sweeping `WHERE expires_at < now() AND status IN ('queued', 'fetched')` every N minutes. Source: [Planning/PLAN-agent-side-execute.md](Planning/PLAN-agent-side-execute.md) §Deferred. |
| OI-69 | Agent telemetry — collect hardware, OS, Node.js version, firmware per poll | ✅ Resolved | Claude Code | **Resolved 2026-05-18.** Sends agentVersion, nodeVersion, platform, arch, osRelease, cpuModel, totalMemoryMb, pollIntervalSeconds on every ingest. Stored as agent_telemetry JSONB on controllers. Verified live: Intel i7-8559U, linux x64, Node v22.22.2. No dashboard UI in v1. |
| OI-70 | Deprecate cloud-direct connector path | 🟡 Medium | Claude Code | Backlog. Per 2026-05-18 decision: agent-everywhere is canonical. Tasks: (1) remove `configPoller` Function; (2) drop `username`/`password_enc` columns from `controllers` table (migration); (3) remove credential decryption code from dashboard restore routes; (4) update onboarding Step 2 to remove Direct option (or hide behind admin flag); (5) update `Technical/API.md` to document single path; (6) update `Planning/GTM.md` PHASE notes. Trigger: Antony pilot stable + any cloud-direct customers migrated. Estimated effort: half a day code, two days docs sweep. |
| OI-71 | Credential audit — RunState operational credentials vs 1Password naming convention | 🟡 Medium | Claude Code | Backlog. Phase A names the credential surface for each stock in `specs/INFORMATION-ARCHITECTURE.md §Stocks` and §Tooling (Cloudflare API token, Azure service principal, Neon connection string, Web3Forms API key, npm publish token, Entra app secret, GitHub PAT, etc.). The audit of which credentials are currently in 1Password under the documented convention vs which are still in `.env` files / Azure App Settings / GitHub Secrets without proper indirection is a separate sprint — pair with TD-17 (RunState `.env` UniFi creds) and treat as a Phase B item. Source: Operations/MEMO-2026-05-18-ia-migration.md §Phase B + §Decision points D2. |
| OI-72 | GTM Automation Roadmap — convert Zac-dependent GTM loops to software-defined | 🟠 High | Claude Code (execute) + Zac (sequencing) | Backlog. Per `specs/INFORMATION-ARCHITECTURE.md §Loops to Watch` GTM table. Surfaced as a single roadmap to avoid OI-table bloat. 7 component loops, each becomes a sub-sprint when picked: (1) Outbound outreach cadence — sequence engine + reply detection; (2) Lead nurture — automation triggered on lead capture; (3) Channel partner follow-up — calendar/CRM tasks with auto-ping; (4) Discovery call → pipeline — CRM stages + auto next-action; (5) Marketing content publishing — engagement tracking + spec-derived content; (6) Channel partner intel gathering — cron the VM 110 scraper + digest stock; (7) Form submission → CRM — webhook from web3forms once CRM is picked. Gates: §Tooling §CRM decision; PLG pivot decision (per `Planning/MEMO-2026-05-18-global-plg-pivot-sketch.md`) materially shapes which automate first. Source: `specs/INFORMATION-ARCHITECTURE.md §Loops to Watch`. |
| OI-73 | Cost actuals → cost register reconciliation automation | 🟡 Medium | Claude Code | Backlog. Per `specs/INFORMATION-ARCHITECTURE.md §Loops to Watch` — Zac manually checks Azure billing / Cloudflare / Neon / npm against `Finance/COSTS.md`. No actuals-vs-budget alerts beyond Azure's $20 AUD budget alarm. Future `gw-finance-costs` integration; per-tool billing webhook → cost register update. Source: `specs/INFORMATION-ARCHITECTURE.md §Loops to Watch`. |
| OI-74 | Compliance framework change monitoring | 🟢 Low | Claude Code | Backlog. Per `specs/INFORMATION-ARCHITECTURE.md §Loops to Watch` — frameworks (Essential Eight, PCI-DSS, IRAP) update periodically; Zac would need to re-read each. No framework-change subscription. RSS / mailing-list per framework body + scheduled review prompt. Source: `specs/INFORMATION-ARCHITECTURE.md §Loops to Watch`. |
| OI-75 | Git history purge — `Planning/MSP-Prospect-Tracker.xlsx` PII in 3 historical commits | 🟡 Medium | Zac | Backlog. Surfaced 2026-05-19 during Sprint 12 / Phase B.7 PII audit. File untracked in commit `f26bc00` (Sprint 12 G5) — `.gitignore` now effective forward. But the file still exists in 3 historical commits (`597e503` add; `17fa1cb` update; `f8e0e3d` re-add via planning docs sweep) on `RunState/runstate`. Repo is private; clone surface is currently Zac + VM 108. Options: (a) Leave as-is — accept the historical privacy posture given private repo + small clone surface; (b) `git filter-repo --invert-paths --path Planning/MSP-Prospect-Tracker.xlsx` to rewrite history + force-push `main` (rewrites commit hashes upstream of those 3 commits; breaks any existing clones — they need re-clone or hard reset; CI/CD continues fine since `main` HEAD is what deploys). Decision needs to factor: legal/compliance weight (Aus Privacy Act applies even on private repos); operational cost of force-push; whether repo ever goes public. Recommend: keep as-is until repo posture changes (e.g. public release / open-source) OR a contractual obligation surfaces; if either fires, run filter-repo + force-push as a planned exercise. Source: Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.7); Operations/MEMO-data-location-ground-rules-2026-05-17.md. |
| OI-76 | Complete B.4 pricing pointer coverage — Finance + Planning specs | 🟢 Low | Claude Code | Backlog. Sprint 12 / Phase B.4 closed the memo's literal scope (`Planning/GTM.md` + `Operations/OPS.md`) but T18 grep surfaced 3 additional files mentioning `$599` Scale tier pricing: `Finance/UNIT-ECONOMICS.md` (financial model — uses tier rates for LTV/CAC calculations), `Finance/MARKET.md` (market sizing — uses rates for TAM), `Planning/PRODUCT.md` (roadmap — references pricing strategy). Each is a thin reference, not a full table duplication, but Principle #9 wants ALL pricing mentions to derive from `Technical/PRICING.md`. Fix: add pointer comments + brief summary where each file mentions tier rates. Each is ~5 min of edits. Source: Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.4); discovered at Sprint 12 T18 verification. |

---

## Household Governance

> This project operates under the Household Entrepreneurial Governance framework (v1.0).
> The board member is Conor McNair. Her role is defined in that document.

### Gate Events

A gate is triggered when any of the following occur:
- Capital commitment above $500 AUD from personal funds
- Legal or structural decision affecting the household
- Phase transition (e.g. design partner → paying customer)
- First revenue event
- Pivot or kill decision

When a gate is approaching, Claude Code must flag it at the start of the session:
"⚠️ GATE APPROACHING: [gate name]. A board pack is required before proceeding.
See Household Entrepreneurial Governance v1.0 for the board pack template."

### Opportunity Cost Reference

All capital figures in board packs must include an opportunity cost translation.
Reference benchmark: globally diversified factor-weighted low-cost index fund.
Secondary benchmark: leveraged residential property, Australian market.

### Board Member Professional Contribution

Conor McNair holds a practicing certificate in employment law. She will:
- Review how external legal questions are briefed to lawyers
- Assess whether legal advice output answers the question asked
- She does not provide independent legal advice or draft contracts
- Engage her on OI-01 before briefing any external lawyer

---

## Working Protocols

### Planning (for non-trivial tasks)
Before starting any task larger than a single file change, write a plan to `Planning/PLAN-[task-name].md` covering: what will be built, which files will change, and how we'll know it works. Show it to Zac and get confirmation before writing any code.

### Execution
Execute one task at a time. Do not move to the next task until the current one is confirmed working. Use sub-agents for isolated execution steps where tasks are independent.

### Debugging
When debugging: (1) reproduce the problem first, (2) state the suspected root cause before touching code, (3) fix, (4) verify the fix and check nothing adjacent broke. Do not patch symptoms.

### Verification
Before ticking a sprint item as complete, state: what was tested, how it was tested, and that it meets the original requirement. "It runs" is not sufficient — confirm the behaviour matches what was asked.

### Cost Discipline
Every technical decision that incurs recurring cost must be declared before it is made. This applies to: cloud services, database tiers, API call volumes, storage, auth MAUs, compute, and any third-party SaaS. The declaration format is:

> "This choice costs approximately $X AUD/month at dev scale and $Y AUD/month at [N controllers / N MSPs]. Logged in `Finance/COSTS.md`."

**Rules:**
- No new billable resource is created without a cost declaration in the same session
- When a cheaper alternative exists and the tradeoff is acceptable, prefer it and state why
- All costs are recorded in `Finance/COSTS.md` — the authoritative register for every recurring cost in the platform
- At the end of every session where a new cost was introduced, update `Finance/COSTS.md` before committing

---

## How Claude Code Maintains This File

At the **end of every session**, before closing:

1. Tick completed items in Current Sprint
2. Add any new decisions to the Decision Log (date, decision, rationale)
3. Update Open Items (mark resolved with date, add new items)
4. Update the relevant Module file if decisions were made in that domain
5. Commit all changed files: `git add -A && git commit -m "docs: session end update — [brief description]"`
6. Push to GitHub: `git push origin main`
7. Ask Zac: *"I've updated CLAUDE.md and [module]. Here's what changed — does this look right?"*

**Never update silently. Always show Zac what changed and get confirmation.**

### Gate Behaviour

| Situation | Claude Code action |
|---|---|
| A gate trigger is approaching (e.g. Azure spend about to exceed $500) | Flag at session start: "⚠️ GATE APPROACHING: Gate 2 — First revenue. A board pack is required before proceeding. See Governance Gates in OPS.md." |
| Zachary asks to proceed past a gate without a board pack | Decline and explain. Do not build features, write outreach, or make commitments that cross the gate threshold until the pack is approved. |
| OI-01 is resolved — GTM and sales help is unblocked | Proceed normally. Remind Zachary that the next gate trigger is Pty Ltd incorporation before first paying customer. |
| A gate board pack is being drafted | Claude Code may assist with content, structure, and opportunity cost calculations. It must not produce the pack autonomously — Zachary owns the pack. |
| A gate has been approved | Record the approval in CLAUDE.md Open Items with date. Update the Governance Gates table in OPS.md. Proceed normally. |
| A gate has been vetoed | Record the veto in CLAUDE.md with date and scope. Do not proceed past the gate. Treat the veto as a hard blocker equivalent to a critical open item. |
