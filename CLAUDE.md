This document is the Venture Ontology for RunState.

A venture ontology is the formal specification of a venture's conceptual structure: its vocabulary, architectural commitments, decision frameworks, open questions, and the relationships between them. It is not a business plan, a product roadmap, or an operating manual. It is the prior artifact — the shared epistemic foundation that any agent (human or AI) must hold before reasoning about or acting on the business. Every session begins here. Every significant decision is recorded here. Every term used in this venture has its authoritative definition here. The venture ontology is the thing that makes continuity of reasoning possible across sessions, across agents, and across time.

---

## RunState — Master Project Context

> **READ THIS FILE FIRST. Every session. No exceptions.**
> Then read the module file(s) relevant to today's work before touching anything.
> Last updated: 2026-05-13 | Update this file at the end of every session.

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
3. Produces compliance evidence packs (Essential Eight, APRA CPS 234, SOCI, ISO 27001)

**Config Recover** — versioned history and restore:
1. Versions full config history with complete snapshots at every change and on a schedule
2. Enables rapid restore to any previous config state (object, endpoint, or full site)
3. Cross-controller restore and point-in-time state queries

**Naming:** "for UniFi networks" is the acceptable descriptor under Ubiquiti guidelines. Do not use "UniFi" as part of the product name.

**Target customer:** Australian MSPs managing 5–100 UniFi controllers for SMB / healthcare / education / government clients.  
**Phase 1 platform:** UniFi only.  
**Phase 3:** Add Meraki. Phase 4: Multi-vendor platform.  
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

**Code lives at:** `/home/zac/unifi-config-guard/` on VM 108  
**GitHub remote:** https://github.com/PotatoFarmerBoat/unifi-config-guard (personal account — migrate to github.com/RunState org before design partner onboarding)  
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
**Before introducing any new billable resource** → read O2 (COSTS.md) and declare the cost

---

## Current Sprint

> **Update this section at the start of every session.**
>
> **⚠️ STANDING FOLLOW-UPS — check every session:**
> - OI-26: Liam Dougherty (ADITS) — has he responded re: intro to decision-maker? If not, follow up.
> - OI-12: Ben Klason (Leader) — has he responded? Follow up if no reply by 2026-05-11 (Monday afternoon).

**Phase:** Phase 2 Sprint 2 — Design partner onboarding  
**Active task:** Complete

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
- [x] Azure deployment (dev environment) — 2026-05-06. Function App: ucg-dev-functions.azurewebsites.net (Australia East). Storage: ucgcxinnkab22zly. CI/CD: GitHub Actions green. Neon schema migrated. All tests passing (63 tests across connector/diff-engine/storage/alerts). **Torn down 2026-05-13 — no active design partners yet. Rebuild: `git push origin main`.**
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
**Phase 2 Sprint 5 — Complete:**
- [x] Deploy dashboard to Azure Container Apps (scale-to-zero, ~$0) — Complete 2026-05-10. **Azure torn down 2026-05-13 to eliminate costs — rebuild via `git push origin main`.**
  - [x] Decision: Container Apps over SWA (warm up timeout) and Vercel (security breach May 2026) and App Service (Container Apps more cost-efficient at scale with on-demand warm-up for demos)
  - [x] Update SOFTWARE.md §Dashboard Deployment — replaced SWA spec with Container Apps
  - [x] Update COSTS.md — ACR Basic (~$8 AUD/mo) + Container Apps scale-to-zero (~$0)
  - [x] `next.config.js`: `output: 'standalone'` + `outputFileTracingRoot` for monorepo dep tracing
  - [x] `packages/dashboard/Dockerfile`: standalone build → `node packages/dashboard/server.js` (monorepo path mirrors in standalone output)
  - [x] `infra/main.bicep`: SWA removed; ACR Basic + Container Apps env + Container App with all env vars + image-tag preservation across Bicep redeployments
  - [x] `.github/workflows/deploy-dashboard.yml`: docker build → push to ACR → `az containerapp update`
  - [x] Register Container App URL as Entra redirect URI; removed retired SWA redirect URI
  - [x] Smoke test passed 2026-05-10: app loaded, sign-in with zachary@simandl.com.au succeeded, dashboard rendered with controllers + alerts, onboarding reachable
  - [x] Smoke test 4 passed 2026-05-11: restore modal opened, preview loaded from Azure blob via serveo tunnel, showed Will remove (1) — confirmed full restore path works end-to-end
  - [x] Azure Functions bundle fix: CJS format + staged @azure/functions + transitive deps — all 3 functions (configPoller, restorePreview, restoreApply) now register correctly
  - [x] Confirmed agent model is prerequisite for design partner connectivity — all target MSPs use Dream Machines behind NAT (OI-20 resolved)


**Phase 2 Sprint 6 — Complete:**
- [x] Agent model — lightweight process installed on MSP network, polls controller locally, ships snapshots/diffs outbound to Azure. Prerequisite for all design partner connections (Jason + Antony — all use Dream Machines behind NAT). Built 2026-05-11. `Spec: Technical/AGENT.md`

**Phase 2 Sprint 7 — Next:**
- [ ] Invite-code gate on onboarding (OI-25) — before any public-facing marketing
- [ ] Confirm routing/portconf restore write path on a controller with those objects configured (design partner qualification) `Spec: Technical/BACKUP.md §Restore Granularity`
- [ ] Onboard first design partner (Jason / Antony) — test full agent install flow end-to-end on a real MSP network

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
| 2026-05-11 | Agent model confirmed as prerequisite — not Phase 2 optional | All target MSPs (Jason, Antony) use Dream Machines behind NAT. Azure Functions cannot initiate connections to private-IP controllers. Agent model (lightweight process on MSP network, outbound-only comms to Azure) is the only viable architecture for the target market. |
| 2026-05-13 | DNS migrated from M365 to Cloudflare | All runstate.one DNS records (MX, SPF, autodiscover, enterpriseenrollment, enterpriseregistration, mscid verification) migrated to Cloudflare free tier. M365 nameservers replaced at Ventra IP with Cloudflare nameservers. Email keeps working (MX still points to outlook.com). DMARC TXT record added 2026-05-13 in monitor-only mode (p=none, rua=accounts@runstate.one). Future runstate.one records (api, app, www) managed in Cloudflare. Cost: $0. |
| 2026-05-13 | Marketing website on Cloudflare Pages, separate repo | runstate.one and www.runstate.one will serve a static marketing site (Astro stack, reused from CleanClick experience). Hosted on Cloudflare Pages — $0 forever, integrates with DNS already in Cloudflare. Separate GitHub repo from the platform repo for different release cadence and audience. Build deferred until design partner phase needs public-facing copy. |
| 2026-05-13 | Azure dashboard cost is for the app, not the website | The ~$10/mo Azure infrastructure (ACR Basic + Container Apps environment) hosts the Next.js dashboard at app.runstate.one — the authenticated MSP application. It does NOT host the marketing website. Marketing site is $0 on Cloudflare Pages, completely independent of Azure. Tier 2 (Functions only, ~$0.50/mo) supports api.runstate.one agent ingest without the dashboard. |
| 2026-05-13 | Repo stays in personal GitHub account (private) | Decision to keep github.com/PotatoFarmerBoat/unifi-config-guard as the canonical repo, private. github.com/RunState org does not exist (earlier OI-19 assumption was wrong). Design partners get tarballs not GitHub access. Revisit only if hiring collaborators or publishing public packages on npm. |
| 2026-05-13 | VM 108 git sync cron — 8-hourly fast-forward pull | VM 108 working copy at /home/zac/unifi-config-guard/ is pulled from origin/main every 8 hours via `/home/zac/git-sync-runstate.sh` (cron: `0 */8 * * *`). Fast-forward-only so local changes are never overwritten. Log at /var/log/git-sync-runstate.log. Ensures the daily Veeam backup on mox1 captures the latest GitHub state — protects against catastrophic GitHub loss. |
| 2026-05-10 | Azure Container Apps for dashboard hosting over SWA, Vercel, and App Service | SWA: managed Next.js functions timed out at 583s consistently. Vercel: security breach disclosed May 2026. App Service: ~$13/month flat. Container Apps: ~$0 scale-to-zero, ~$1.50/day when warmed for demos. |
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

---

## Open Items

| ID | Item | Priority | Owner | Status |
|---|---|---|---|---|
| OI-01 | Employment contract IP clause — lawyer review | ✅ Resolved | Zac | Resolved May 2026 — Conor McNair reviewed Veeam contract informally. No IP conflicts with current scope. Gate moved to Pty Ltd incorporation before first paying customer. **When engaging external lawyer, consolidate with LIC-01 (Ubiquiti API ToS review) in the same engagement.** |
| OI-02 | Product name & domain registration | ✅ Resolved | Zac | Resolved 2026-05-06 — Company: RunState. Products: Config Alert (detection + alerting) and Config Recover (versioned history + restore). Domain: RunState.one registered. |
| OI-03 | 5 MSP design partner conversations | 🟠 High | Zac | In progress. Antony agreed 2026-05-11. Jason unavailable until ~2026-05-18. |
| OI-04 | Azure tenant setup (Australia East region) | ✅ Resolved | Claude Code | Resolved 2026-05-04 — Subscription: `unifi-config-guard` (ID: cb0274bf-7967-4b63-934d-e51f0e15ded0, Tenant: simandl.com.au). Resource group: `ucg-dev`, Australia East. Azure CLI authenticated on VM 108. |
| OI-13 | Azure subscription hardening | 🟠 High | Claude Code | Backlog — do before any real data or MSP credentials touch the environment. Covers: budget alert (~$50 AUD/mo dev cap), no-owner-for-daily-work (create a contributor service principal), MFA enforced on subscription, resource locks on storage/DB, Azure Policy to restrict to Australia East only, activity log alerts for privilege escalation. |
| OI-05 | UDM Pro (~$300–500 AUD secondhand) | 🟡 Medium | Zac | Open — UDM sufficient for Phase 1 |
| OI-06 | Pricing validation with MSP design partners | 🟠 High | Zac | Open |
| OI-07 | Part-time developer from network | 🟡 Medium | Zac | Open |
| OI-08 | Failing SSD (zfs-ssd pool suspended, VM 104 offline) | 🔴 Critical | Zac | Active — SSD in transit |
| OI-09 | Gate 0 — Board pack drafted and presented to Conor McNair re: Pty Ltd incorporation | 🟠 High | Zac | Open — triggered before first paying customer, not before MSP outreach |
| OI-11 | Conor McNair IP clause review — completed informally | ✅ Resolved | Zac | Resolved May 2026 — no IP conflicts with current scope |
| LIC-01 | Lawyer review: Ubiquiti API ToS — consolidate with OI-01 employment IP review in same legal engagement | 🔴 Critical | Zac | Open — pre-launch blocker |
| LIC-02 | Ubiquiti API ToS commercial authorisation — contact via Leader Systems (preferred) or legal@ui.com. Frame as: MSP tool using MSP-owned credentials to manage MSP-managed client infrastructure | 🔴 Critical | Zac | Open — must resolve pre-launch |
| LIC-03 | Trademark search — RunState, Config Alert, Config Recover | ✅ Resolved | Zac | Resolved 2026-05-06 — All three terms searched on Australian Trade Marks Register (IP Australia ATS). Zero results for RunState, Config Alert, Config Recover. Clear to proceed. Formal clearance search (including phonetic variants) to be confirmed with lawyer when consolidating LIC-01/LIC-02 engagement. |
| LIC-04 | MPL-2.0 compliance procedure — only needed if go-unifi is selected; establish file-modification tracking process | ✅ Resolved | Claude Code | Resolved May 2026 — go-unifi not selected; MPL-2.0 obligation does not apply. |
| LIC-05 | Library selection — Go (go-unifi / ubiquiti-community SDK) vs Python (aiounifi) — must decide before connector build begins | ✅ Resolved | Zac + Claude Code | Resolved 2026-05-04 — pure TypeScript connector, raw HTTP. No third-party connector library. See Key Decisions Log. |
| OI-12 | Ben Klason conversation — Leader, Director of Enterprise. Validates AUS UniFi MSP count (critical gap) and opens GTM channel relationship | 🔴 Critical | Zac | Open — single highest-priority market action. Also closes Gap 1 and Gap 2 from financial assumptions register. |
| F-01 | Excel financial model — `Finance/UCG-Financial-Model-v1.xlsx` | 🟠 High | Claude Code | Open — build deferred. PowerShell COM automation loses session state between tool calls. Two approaches for next session: (1) write complete script as single `.ps1` file; (2) use `exceljs` Node.js library on VM 108 (recommended — more reliable). Model spec: 5 sheets (Assumptions, Slow, Base, Fast, Summary), 36 months, named cells, live formulas, orange cells for unvalidated assumptions. |
| OI-14 | Auth vendor decision — Clerk vs Microsoft Entra External ID | ✅ Resolved | Zac + Claude Code | Resolved 2026-05-08. Entra External ID tenant live, MFA CA policy enabled, redirect URI registered, sign-in flow verified end-to-end in browser (zachary@simandl.com.au). Dashboard running on VM 108 via SSH tunnel. |
| OI-15 | Multi-tenant data isolation model — PostgreSQL | ✅ Resolved | Claude Code | Resolved 2026-05-04 — row-level security on msp_tenant_id. Every table carries msp_tenant_id and client_site_id as denormalised columns. Isolation at Client Site level: one Blob container per client site. Full schema in Technical/API.md. |
| OI-16 | Alert severity toggle + per-channel routing | 🟡 Medium | Claude Code | Backlog — currently hardcoded to critical+warning → Slack. Future: per-controller config in DB for which severities alert, which channel/integration receives them (Slack/email/Teams/PagerDuty). Build when second alert channel is added. |
| OI-17 | M365 tenancy migration — move RunState.one to dedicated tenancy | 🟡 Medium | Zac | Backlog — accounts@runstate.one currently a shared mailbox in simandl.com.au M365. Migrate to a dedicated runstate.one Microsoft 365 tenancy before first paying customer or Pty Ltd incorporation. Triggers: Gate 2 (first revenue) or when simandl.com.au personal/business separation becomes important. |
| OI-18 | Neon account (dev PostgreSQL) | ✅ Resolved | Zac | Resolved 2026-05-06 — Account created at neon.tech via accounts@runstate.one. Project: runstate-dev. Region: AWS US East 1. Postgres 17. Connection string in 1Password → RunState vault. |
| OI-19 | GitHub organisation | ✅ Resolved | Zac | Resolved 2026-05-13 — Org github.com/RunState was never created (assumption in earlier session was incorrect). Decision: repo stays at github.com/PotatoFarmerBoat/unifi-config-guard, **private**. No migration needed for design partner phase since partners get tarballs, not GitHub access. Revisit only if (a) hiring collaborators, (b) making any package public on npm under @runstate scope, or (c) open-sourcing any component. |
| OI-20 | Controller connectivity — agent model | ✅ Resolved | Zac + Claude Code | Resolved 2026-05-11. All confirmed design partners (Jason, Antony) use Dream Machines behind NAT. Agent model confirmed as prerequisite — not a Phase 2 optional item. Agent = lightweight process on MSP network that polls controller locally and ships data outbound to Azure (no inbound firewall rules needed). PRD to be written before Sprint 6 build. |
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
| OI-36 | AI-generated content IP — ToS review | 🔴 Critical | Zac | Backlog — resolve before using any AI-generated asset commercially. Review ownership terms for: (1) Anthropic/Claude ToS — who owns outputs produced by Claude Code (code, copy, design briefs); (2) image generation engines (Midjourney, DALL-E, Stable Diffusion, Adobe Firefly) — each has different commercial IP ownership rules, some require paid tiers for commercial use. Determine which tools are safe for commercial brand assets. Document findings in Legal/LICENSING.md and consolidate with LIC-01/LIC-02 legal engagement if timing aligns. |
| OI-37 | Trade mark registration — RunState, Config Alert, Config Recover | 🟠 High | Zac | Backlog — after LIC-03 search clearance (done) and OI-36 IP review. Register all three marks with IP Australia (TM Headstart or standard application). Estimated cost: ~$250 AUD per class per mark. Three marks × one class (class 42, software services) = ~$750 AUD. Gate: consolidate with OI-01/LIC-01 external lawyer engagement — lawyer can lodge or advise on self-filing. Do not register before confirming no AI-generated logo IP issues (OI-36). |
| OI-38 | Home Lab Free Tier — product + infrastructure | 🟠 High | Claude Code | Backlog. PLG growth strategy (GTM.md). Spec: 1 controller, invite-only (OI-25 invite codes), home-use-only EULA, 60-min polling, 7-day retention, Slack+critical only, no compliance packs, restore kept (it's the wow moment). Implementation: (1) add `home` plan type to DB; (2) enforce limits in poller (poll frequency per plan) and dashboard (retention query window, alert severity filter, channel restriction); (3) EULA acceptance flow on onboarding for Home users; (4) upgrade prompts at natural limit-hit moments (retention warning, polling speed callout). Cost per home user: ~$0.38/mo blob only. Gate: OI-25 (invite codes) must be built first. Do not launch until product is stable enough for unsupported self-service onboarding. |
| OI-39 | Marketing website at runstate.one — Cloudflare Pages, Astro static site | 🟠 High | Zac + Claude Code | Backlog. Separate GitHub repo (github.com/RunState/website). Astro static site (reuses CleanClick experience). Hosted on Cloudflare Pages — $0 forever, integrates with DNS already in Cloudflare. Scope: landing page with positioning copy, problem statement, two-product framing (Config Alert + Config Recover), pricing teaser, **Request Early Access** form (Cloudflare Email Worker or simple submission). Build after first design partner conversation produces enough copy/positioning to base the site on. Gate: OI-35 (brand identity) recommended first so the site has consistent visual language. |
| OI-40 | DKIM enablement for accounts@runstate.one | 🟢 Low | Zac | Backlog. No DKIM records on runstate.one. **SPF + DMARC are now in place** (SPF imported from M365; DMARC `v=DMARC1; p=none; rua=mailto:accounts@runstate.one` added 2026-05-13 in monitor-only mode). DKIM is the missing third leg of email auth. Inbound email works fine without it, but DKIM improves outbound deliverability if RunState ever sends transactional email. Enable via M365 admin center → Security → Policies & rules → Threat policies → DKIM → Sign messages for runstate.one. Generates two CNAME records to add to Cloudflare DNS. Defer until first outbound transactional email is sent. |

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

### Sprint Decomposition
At the start of any sprint item with a `Spec:` field, run `/gw-discuss` before writing any code or plan. This reads the governing spec section, maps every requirement to in-scope or deferred, and produces a confirmed task list and draft OI entries. Do not begin implementation until the task list is confirmed.

### Spec Sign-off
Before ticking any sprint item complete, run `/gw-verify`. This checks every requirement in the governing spec section against what is built (completed sub-tasks) or logged (OI-IDs). Hard stop if any requirement is unaccounted for.

### Sprint Close
Before updating any sprint status to complete, run `/gw-close`. This reviews all spec sections referenced by sprint items, produces a gap list, and runs `/gw-defer` for any unlogged requirements. Sprint is not closed until the gap list is empty.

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
