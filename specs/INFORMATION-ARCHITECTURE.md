# Information Architecture

> Cross-cutting spec. Governs where each type of RunState content lives and how it moves across the venture's information system.
> Status: **v1** — written 2026-05-18.
> Origin: adopts Venture Groundwork's information-architecture framework (snapshot 2026-05-18) per [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md).

---

## Purpose

RunState is an information system. Content is produced across multiple domains (engineering, product, GTM, finance, brand, operations, legal, compliance), stored across multiple platforms, and moved between them by a mix of software automations and human decisions. When the system is well-designed — stocks are unambiguous, flows are reliable, controllers have requisite variety — content is where it should be, visible to the people and tools that need it. When it isn't, content drifts: PII lands in the wrong store (2026-05-17 incident, OI-60), the same install command exists in four places and drifts silently (2026-05-18 npm publish duplication, surfaced in [`Operations/MEMO-single-source-of-truth-2026-05-18.md`](../Operations/MEMO-single-source-of-truth-2026-05-18.md)), prospect data accumulates in Zac's inbox without routing.

This spec models RunState's information system explicitly: stocks, flows, loops, controllers, and variety mismatches. It governs every routing and authoring decision — where content goes when it's created, how derived appearances reference their master, what credential surface each integration adds, and how RunState's content boundaries reconcile with Venture Groundwork's framework conventions.

**Cross-venture relationship.** RunState adopts VG's framework *content* (stocks/flows/postures/routing rules) but maintains its own canonical document. Cross-venture references are copied-with-attribution + dated, not live links — VG's spec evolves independently; the snapshot date is RunState's consent point.

**Sprint origin.** This spec is the deliverable of Phase A of the IA migration. Phase B fixes known duplication violations (npm constants, agent token format, supported endpoints, pricing, compliance mappings, UniFi install steps, PII repatriation). Phase C executes the directory restructure described in §Project Directory Pattern. Phase D bakes the principle into unbuilt areas (docs site, marketing copy, pricing page, evidence pack templates, CRM choice). Phase E is the final audit.

---

## Operating Definition

> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Operating Definition, as of 2026-05-18:
>
> An **efficient venture** is one with:
>
> - **Short feedback loops** — outcomes are observable quickly enough for the controller to correct course before drift becomes expensive.
> - **Requisite variety in controllers** — following Ashby's Law, software handles high-frequency, high-volume, rule-governed decisions; humans handle low-frequency, high-judgment decisions. A one-tired-human-at-a-keyboard controller cannot reliably handle a high-variety input space.
> - **Appropriately distributed decision-making** — decisions are not all routed through the founder. The founder is the highest-cost, most failure-prone controller in the system; the venture should route around this bottleneck wherever possible.
>
> Deming's contribution: most variation in outputs is caused by the system, not the individuals operating it. Optimising the system beats optimising the operator.

**RunState framing.** The SaaS architecture handles compute variety (Azure Functions scale to zero, blob storage scales horizontally, Neon scales vertically). The GTM and operational layers do not. Zac is a single human controller in front of multiple high-variety input spaces: prospect channels, social channels, support inboxes, code reviews, accounting, legal correspondence, content authoring. Phase A of this spec names where the variety mismatches are; subsequent phases collapse them.

---

## The Venture as an Information System

### Stocks

A *stock* is a store — a place where information sits at rest. The list below is RunState's current named set. It is extensible: new stores are added when ventures adopt tools, and undocumented stocks are the primary source of content drift.

**Required fields per entry:** Stock (name), Role (`canonical` / `derived-cache` / `ephemeral` / `mixed`), Source (required if Role contains `derived-cache` — names the canonical stock this derives from), Sensitivity, Operator, Typical content. `—` is used in the Source column for canonical and ephemeral entries.

| Stock | Role | Source | Sensitivity | Operator | Typical content |
|---|---|---|---|---|---|
| **GitHub (`RunState/runstate` + `RunState/marketing-site`)** | Canonical — source code, specs, ADRs, structured strategic + planning docs, machine-readable content | — | Low to medium (code/specs); high never enters the repo (PII threshold per §Routing Rules #2) | Software (CI/CD, Claude Code) + Human (Zac commits) | Source code, `Technical/*.md` specs, `Planning/PLAN-*.md` files, ADRs, `Finance/*.md` analytical work, ops runbooks |
| **M365 OneDrive / SharePoint** | Canonical — live working files, board materials, binary attachments, signed documents | — | Low to high (depends on content) | Human (Zac) + Software (M365 sync) | Working drafts (where they don't belong in GitHub), bootstrap workbook, signed contracts, board packs, reference PDFs |
| **M365 Outlook** | Canonical — all email correspondence | — | Medium to high (most prospect/customer correspondence is high) | Human (Zac) | Vendor + customer + prospect correspondence, form submission relays (via web3forms), Microsoft + GitHub + Azure billing |
| **1Password (RunState vault)** | Canonical — all venture credentials | — | High | Human (Zac only) | API keys (Cloudflare, Neon, Npmjs, web3forms), service principal secrets (Azure, Entra), Postgres connection strings, GitHub PATs, npm publish tokens, account credentials |
| **dev VM 108** | Ephemeral — active working tree, runtime surfaces, build artefacts | — | Medium | Human (Zac) + Software (Claude Code operations, Docker containers, systemd services) | Checked-out repo working tree at `/home/zac/runstate/`, Docker containers, Vaultwarden (homelab — not a RunState stock), `runstate-agent.service`, Azurite, dev SSE for homelab-mcp |
| **dev VM 110** | Ephemeral — GTM Library scraper runtime | — | Low to medium | Human (Zac) + Software (scraper when wired to cron) | `~/GTM-Library/` working tree, `articles.json`, `scrape_log.json`, Python venv |
| **Cloudflare** | Derived-cache — live DNS + edge config; serves traffic but not the source of truth | GitHub (via dashboard config; IaC not yet adopted) | Low to medium | Software (Pages deploy) + Human (DNS records via dashboard) | DNS records (`runstate.one`, `stage.runstate.one`, `api.runstate.one`, `app.runstate.one`), Pages deployment for `RunState/marketing-site`, edge rules |
| **Azure (Functions / Container Apps / Entra External ID)** | Mixed — Functions + Container Apps are derived-cache from GitHub IaC (Bicep); Entra (tenant + app registrations + redirect URIs) is canonical (configured in Azure portal) | GitHub `infra/main.bicep` for Functions/Container Apps; — for Entra | Medium | Software (deploy pipelines) + Human (Entra portal) | `rs-dev-functions`, `rs-dev-dashboard` Container App, `rs-dev-env`, ACR, storage account, Entra tenant `runstate.onmicrosoft.com`, app registration `RunState Dashboard` |
| **Neon (PostgreSQL)** | Mixed — production relational data is canonical here; schema is derived-cache from GitHub migrations | — for data; GitHub `migrations/*.sql` for schema | Medium to high (customer data when present) | Software (CI migrations) + Human (Zac for ops) | Application DB (`runstate-dev`), schema versioned via `migrate-001.sql` through `migrate-004.sql`, controllers / users / agent_commands tables |
| **web3forms** | Ephemeral relay — form submissions transit here en route to Outlook | — | Medium (may include prospect PII) | Software (webhook relay) | Form submissions from `stage.runstate.one` (contact + design-partner forms) before delivery to `accounts@runstate.one` |

**Stock omissions documented.** Vaultwarden (simandl.co homelab credential store on VM 108) is intentionally NOT a RunState stock. It holds infrastructure credentials for the homelab Zac operates (mox1, mox2, VM 108 sudo, SSH keys) — those belong to the homelab operator role, not the RunState venture. RunState venture credentials live in 1Password. Cross-reference: simandl.co `Technical/SECURE-INTEGRATION.md` for the homelab credential pattern.

---

### Flows

A *flow* is a movement of content between stocks. Each flow has a trigger, a controller (what decides when it fires), a delay, and a reliability profile.

Flow types:
- **Event-driven (ED)** — fires automatically on a specific event (git push, form submit, webhook)
- **Polled (PL)** — fires on a schedule (cron, sync interval)
- **Manual (MN)** — fires when Zac does something

| Flow | Source → Sink | Trigger | Controller | Delay | Reliability |
|---|---|---|---|---|---|
| **Agent install** | npm registry + `install.sh` (Cloudflare-hosted) → user box (Linux + systemd) | MN (user invokes one-liner) | Software (install script) + Human (user runs it) | Minutes | High — Sprint 7 item 2 /gw-verify PASS 2026-05-18 |
| **Code deploy** | GitHub commit on `main` → Azure (Functions + Container App) / Cloudflare (Pages) | ED — git push | Software (GitHub Actions: `deploy-functions.yml`, `deploy-dashboard.yml`, `publish-agent.yml`, Cloudflare Pages) | Seconds to minutes | High — 90-test suite gates deploy |
| **Onboarding** | Dashboard signup → Entra auth → `controllers` row in Neon → first ingest from agent | ED — user action | Software (NextAuth + API routes + Entra + agent ingest endpoint) | Minutes (signup to first ingest) | High — verified end-to-end (Sprint 5) |
| **Prospect capture** | Form submission / LinkedIn / cold email / in-person / referral → ??? | MN (per channel) | Human (Zac) — no automated routing for non-form channels | Hours to days | **Low** — origin of the 2026-05-17 PII drift; only the form channel (web3forms → Outlook) is reliable; the rest depend on Zac filing manually |
| **Pricing → enforcement** | `Planning/GTM.md` (pricing intent) + (future) `Technical/PRICING.md` master → dashboard plan-limit enforcement code → invoice generation (when payments wired) | MN | Human (Zac codes the enforcement; Principle #9 violation tracked at Phase B.4) | Weeks (currently absent) | **Currently absent** — planned: Phase B.4 (constants file) + Phase D (pricing page derived from master) |
| **Compliance evidence** | `Technical/COMPLIANCE.md` (framework mappings: Essential Eight, APRA CPS 234, SOCI, ISO 27001, PCI-DSS) → (future) evidence pack templates → (future) customer-facing artefacts | MN (per audit) | Human (Zac generates packs); future controller is software (template engine derived from compliance spec) | Per customer audit | **Future** — currently the spec exists; templates + automation are Phase D / future sprint |

> **GTM callout.** Prospect capture is RunState's highest-risk flow. Every new outreach channel adds input variety without adding controller capacity. **Before planning any GTM activity** — outreach campaign, event follow-up, new channel, partnership — ask: where does prospect data land? Who is the controller? Is the controller's variety sufficient for the input volume? Add new flows to this table before starting. See §Loops to Watch for the GTM automation surface.

---

### Loops

A *loop* is a feedback closure — a flow that eventually returns to its source, correcting or reinforcing the state of a stock. Loops are labelled by controller type:

- **Software-defined (SD)** — controller is software; high requisite variety; reliable
- **Zac-dependent (ZD)** — controller is Zac; limited variety; prone to drift when attention is elsewhere

| Loop | Type | Description |
|---|---|---|
| Code deploy | SD | git push → CI test → deploy → monitor → alerts → Zac (only on failure). Entirely software-defined; Zac enters only on exception. |
| Sprint integrity | ZD → improving | `/gw-discuss` → `/gw-plan` → `/gw-build` → `/gw-verify` → `/gw-close` → CLAUDE.md updated. gw- commands reduce variety demand on Zac (they structure each step) but Zac still initiates every gate. Hybrid until initiation is automated. |
| Prospect capture | ZD | Prospect identified → data captured somewhere → pipeline updated → follow-up actioned. All steps Zac-initiated, no software assistance for non-form channels. Highest drift risk in the system. |
| npm install duplication | ZD → SD planned | Install method changes → memory check across 4 places (`scripts/install-agent.sh`, `marketing-site/public/install.sh`, dashboard onboarding step, agent README) → manual update of each → publish. Phase B.1 constants file collapses this to SD. |
| Secret lifecycle | ZD | Credential created → stored in 1Password → referenced in service → rotation needed → updated in 1Password → service reference updated. Rotation trigger is Zac's memory; no automated reminder. Credentials age silently. |
| Sales material refresh | ZD | One-pager / pricing / demo content as product evolves → freshness check (currently Zac-only) → updates → publish. No drift detection mechanism today. |
| Agent ingest health | SD | Agent polls UniFi → POSTs to ingest → diff + alerts → dashboard reflects state. Uptime monitor (homelab) closes the loop when ingest stops; alerts fire automatically. SD verified Sprint 7. |
| Knowledge scrape | ZD → could be SD | GTM Library scraper (VM 110) → scrapes sources → `articles.json` → informs GTM decisions. Manually triggered today; cron would make SD. |

---

### Controllers

A *controller* is what decides when a flow fires and what it does. Controllers are characterised by their authority (what they can decide), audit surface (how their actions are visible), and failure modes (what breaks when they fail).

| Controller | Type | Authority | Audit surface | Failure modes |
|---|---|---|---|---|
| **CI/CD pipeline** (GitHub Actions: `deploy-functions.yml`, `deploy-dashboard.yml`, `publish-agent.yml`, Cloudflare Pages) | Software | Code deployment, test gating, infrastructure provisioning (Bicep), npm publishing (Trusted Publishing OIDC) | Build logs, deployment history, npm publish receipts | Pipeline misconfiguration; silent failure if alerting is not wired; secret rotation gaps; dependency drift |
| **VG gw- commands** | Software (Claude Code) | Sprint decomposition (`/gw-discuss`), plan generation (`/gw-plan`), build (`/gw-build`), verification gating (`/gw-verify`), sprint close (`/gw-close`) | Claude Code transcript, CLAUDE.md sub-task ticks, plan files, OI entries | Zac must initiate; cold-session context loss; commands only as good as the spec they check against |
| **M365 sync** | Software | File sync across Zac's devices (Gaming PC, laptop, mobile) | Sync activity logs, version history | Sync conflicts; offline edits not resolved; **no content-routing intelligence** — the OneDrive↔VM 108 boundary needs separate discipline (memory: `feedback-onedrive-vm108-sync`) |
| **web3forms relay** | Software | Form-to-email routing for `stage.runstate.one` forms | Form submission log (web3forms dashboard); `accounts@runstate.one` inbox | Missed submissions if relay is misconfigured; **relay ends at Outlook** — no CRM integration means the next routing step is Zac's filing |
| **Azure Application Insights / Entra audit logs** | Software | Application telemetry, identity event logs | Azure portal + Log Analytics workspace | Telemetry sampling can lose events; cost grows with volume |
| **Uptime Kuma** (homelab, on `192.168.10.108`) | Software | Liveness checks for homelab-mcp + future RunState surfaces | Kuma dashboard, push alerts to Slack | Single-instance, no HA; falls over if VM 108 falls over (same blast radius) |
| **Zac (operator)** | Human | All decisions not handled by software; all credential access; all content filing decisions; all venture strategy; all GTM execution | Git commit history, Claude Code transcript, email sent items, 1Password access log | **Memory and attention (primary failure mode).** Single point of failure for all ZD loops. Variety bottleneck across all venture activities simultaneously. |

---

### Variety

Ashby's Law: a controller must have at least as much variety (capacity to respond to distinct states) as the system it controls. When it doesn't, the excess variety shows up as drift, missed inputs, or inconsistent outputs.

The following are concrete, named Ashby's Law violations in RunState's current system:

**Violation 1 — Prospect data capture (2026-05-17 incident, OI-60)**
Input variety: N channels (email, LinkedIn, form, in-person, referral, event follow-up) × M time slots × P prospect types.
Controller variety: 1 human (Zac), serial, from memory.
Observed outcome: PII filed late or not at all; during the 2026-05-17 sync, prospect PII landed in GitHub (origin incident for this spec, OI-60). Every new prospect channel adds input variety without adding controller variety.
Mitigation path: §Loops to Watch (GTM loops) names the per-channel automation candidates; first execution in a dedicated GTM-automation sprint post-Phase A.

**Violation 2 — Operational content duplication (2026-05-18 incident)**
Input variety: same operational fact (install command, API endpoint, package name, pricing, compliance mapping, install pre-step) is relevant in code + UI + docs + scripts + marketing copy — N appearances per fact.
Controller variety: 1 human (Zac) at write-time, holding every "is this referenced elsewhere?" check in working memory.
Observed outcome: agent install command appeared in 4 places at npm publish time (2026-05-18). Drift was caught by an audit forced by `npm publish`, not by any framework filter.
Mitigation path: §Single Source of Truth Posture below + Phase B fixes (constants file, pointer convention in derived docs; the SSoT filter step in `/gw-discuss` and `/gw-plan` is tracked VG-side as OI-39 + OI-40).

**Violation 3 — Secret rotation**
Input variety: N credentials (Cloudflare, Azure, Neon, npm, GitHub, Entra, web3forms) × per-credential rotation clocks.
Controller variety: 1 human (Zac) with no automated reminder + no rotation schedule.
Observed outcome (latent): credentials age indefinitely until an event surfaces them. Pattern observed in simandl.co Vaultwarden migration 2026-05-17 (3 credentials had never been rotated until a migration forced discovery).
Mitigation path: OI-71 (Phase B credential audit) + future rotation-reminder mechanism (VG tracks this pattern as OI-31).

**Violation 4 — Sprint state drift**
Input variety: every change to project state that should be reflected in CLAUDE.md (Sprint sub-task ticks, OI status flips, new decisions, last-updated line, completed/queued sprint transitions).
Controller variety: 1 human (Zac) running `/gw-close` at session end.
Observed outcome: when sessions end without `/gw-close`, CLAUDE.md drifts behind reality; next session opens with stale state. Partial mitigation in place — `/gw-close` enforces a structured update — but initiation is still Zac-dependent (no startup hook).
Mitigation path: VG tracks this pattern as OI-32 (VG-side); RunState inherits the same gap.

---

## Design Principles as Variety Expanders

> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Design Principles as Variety Expanders, as of 2026-05-18:
>
> The three most operationally significant VG Design Principles are, in systems terms, **variety expanders** — each one extends the controller's reach beyond what a single human can reliably cover.
>
> **Principle 6 — Externalise and automate by default**
> Ashby framing: replaces a Zac-dependent (ZD) loop with a software-defined (SD) one. Each time a manual process is automated, the venture adds requisite variety to a loop that previously depended on Zac's memory and attention.
>
> **Principle 7 — Secure by design (secrets in reference, not in chat)**
> Ashby framing: removes an entire class of states (secret-in-chat, secret-in-repo) that the controller would otherwise have to police. The framework makes that state unreachable by design.
>
> **Principle 8 — Trademark-clean names from day one**
> Ashby framing: prevents a future state transition (rebrand) that would consume catastrophic variety at the worst possible moment. The filter applies at naming time to prevent the variety explosion event from ever entering the system.
>
> **Principle 9 — Single source of truth (added 2026-05-18 in VG Phase 8)**
> Ashby framing: removes "silent duplicate" as a possible state; makes derived state inspectable via pointers. The state class (duplicate-without-pointer) is excluded by the framework at write-time rather than detected at audit-time. Closest structural sibling to Principle 7 (both remove a state class the controller would otherwise police).
>
> ### Predicted adjacent principles
>
> - **Domain-clean** — identity-linked handles (domain names, email addresses) are checked for conflicts and portability before being committed to.
> - **Compliance-clean** — regulatory boundaries (EU prospect data, US payment processor, regulated industry vertical) are flagged before the flow is designed, not after.
> - **Reversibility-clean** — prefer state transitions that can be undone. Vendor lock-in collapses future variety by removing options from the controller.

**RunState applicability.** All four principles apply directly. RunState has already encountered all four root causes:

- **Principle 6** — every GTM automation candidate in §Loops to Watch is a Principle 6 application
- **Principle 7** — RunState's adoption of 1Password (this spec, §Secure by Design Posture) is the Principle 7 application; the originating near-miss is documented in VG's `Memos/MEMO-2026-05-17-secure-by-design.md`
- **Principle 8** — RunState lived this when "UniFi Config Guard" was retired in favour of "RunState" (May 2026) — would have been a high-cost rebrand if not caught early
- **Principle 9** — the 2026-05-18 npm publish duplication is the originating Principle 9 violation (this spec is the response)
