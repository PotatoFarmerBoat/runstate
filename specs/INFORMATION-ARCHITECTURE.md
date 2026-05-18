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
Mitigation path: §Single Source of Truth Posture below + Phase B fixes (constants file, pointer convention in derived docs; the SSoT filter step in `/gw-discuss` and `/gw-plan` is tracked VG-side as OI-39 + OI-40). **[Phase B.1 (constants file + pointer headers on 3 derivation sites) resolved 2026-05-18 — commits `d48b231` (runstate) + `b669eff` (marketing-site). Sprint 10.]** **[Phase B.3-B.6 resolved 2026-05-19 (Sprint 12): endpoints master designated + agent aligned (`1f74db6`); pricing master `Technical/PRICING.md` created (`b36be31`); compliance master marker on `Technical/COMPLIANCE.md` + 3 marketing-site source-file pointers (`2e571ec` + marketing-site `9010e13`); pre-install steps pointer in onboarding UI (`packages/agent/README.md` §Pre-install is master). Antony onboarding email skipped per point-in-time rationale — already sent, not an ongoing duplication surface.]**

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

---

## Routing Rules

> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Routing Rules, as of 2026-05-18:
>
> When content could fit multiple stocks, route by these rules in order:
>
> **1. One canonical stock per content type — no co-canonical state.** Each content type has exactly one stock where it is authoritative from the moment it is created. Derived caches and ephemeral working copies are permitted but must not be treated as canonical. The OneDrive→GitHub draft-promotion pattern is rejected. **Derived artifacts carry an explicit pointer to their source** in the canonical syntax: `> Source of truth: X §Y. Derived — update there first.`
>
> **2. PII tipping point — conservative.** Any document containing a real external person's email address, phone number, or name is PII-restricted and does not enter GitHub or any shareable store outside the designated PII stock (M365 OneDrive `/PII/` sibling folder). A single external identifier triggers restriction, even without surrounding context. **Public-source exemption:** identifiers sourced from public documents or the public internet are exempt.
>
> **3. IP / Synthesis.** Content combining multiple public sources into new insight, analysis, framework, or strategic framing is Zac's IP — independent of PII status. Default placement is private. Public release is an explicit, opt-in decision per document — never automatic.
>
> **4. Multi-venture content.** Tangent ventures live inside the parent venture's repo as roadmap or pivot items. They graduate to their own repo only on the commitment threshold: paying customer, MVP shipped, external collaborator, or funding raised.
>
> **5. Public surface area.** Anything intended for public consumption moves to a public repo when stable. Until stable, private.
>
> **6. Credentials and secrets.** Never in repos, never in OneDrive files, never in chat. Canonical credential store only. Reference by entry name in docs.
>
> **7. Binary or signing-required artefacts.** M365 OneDrive/SharePoint — signed PDFs, board decks with embedded media, legally attestable documents.

**RunState-specific examples per rule:**

- **Rule 1** — the canonical example for RunState is the 2026-05-17 PII drift: prospect data lived "in OneDrive sometimes, in GitHub sometimes" with Zac as the human controller closing the loop. The OneDrive→GitHub draft-promotion pattern is rejected here for the same reason VG rejects it. The 2026-05-18 npm publish duplication is the canonical example for the derived-artifacts clause: install command appeared in 4 places without pointers, and drifted invisibly. Phase B.1 (`packages/dashboard/src/lib/agent.ts` constants file) is the fix that makes one canonical home.
- **Rule 2** — RunState's PII stock is `OneDrive/RunState/PII/` once Phase C executes the directory restructure (today the PII files sit one-level deep in `Planning/` and are git-ignored as a temporary mitigation per OI-60). Public-source identifiers — public LinkedIn profile names of MSPs we research — are exempt.
- **Rule 3** — RunState IP includes anything synthesised from public Veeam / UniFi / MSP-market sources combined with Zac's commercial experience. Default-private (`RunState/runstate` is a private repo); promote to `RunState/marketing-site` (public) only after an explicit publish decision. Example: the strategic feasibility analysis in `Finance/FEASIBILITY.md` is private; the website copy derived from it (`Brand/WEBSITE-COPY.md` → deployed to `stage.runstate.one`) is public.
- **Rule 4** — RunState's tangent venture is BedrockVault (the AI-agent-platforms exploration). Currently in `Finance/MARKET-BedrockVault.md`, `Finance/UNIT-ECONOMICS-BedrockVault.md`, `Finance/FEASIBILITY-BedrockVault.md`. Stays in RunState until commitment threshold (none reached).
- **Rule 5** — `RunState/marketing-site` is the public public-when-stable repo. Future `RunState/docs` (OI-52) likewise. `RunState/runstate` (the monorepo) stays private until product is OSS-ready.
- **Rule 6** — RunState's canonical credential store is **1Password (RunState vault)**, not Vaultwarden. This is the first documented divergence from VG defaults — Vaultwarden is simandl.co homelab infrastructure; RunState as a SaaS venture has no homelab credential dependency. Naming convention: bare service name in the RunState vault (`Cloudflare`, `Neon`, `Npmjs`); em-dash qualifier when disambiguation is required (`Entra External ID — RunState Dashboard`). See §Decision Log for the divergence record.
- **Rule 7** — board packs, signed contracts, audit attestation evidence go to M365 OneDrive. Currently no signed contracts exist; first will be Pty Ltd incorporation documents (Gate 0, OI-09).

---

## Secure by Design Posture

> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Secure by Design Posture, as of 2026-05-18 (with RunState adaptations marked inline):
>
> Every information architecture decision runs a secure-by-design filter before routing content to any stock, wiring any integration, or accepting any credential surface into the venture system. This is a top-level Design Principle (#7) — surfaced here so it bites at every routing decision. The IA spec is the point where content routing and credential routing intersect.
>
> **Applies to every routing, scaffolding, and stock-design decision:**
>
> **1. Credentials never enter content stocks.** API tokens, passwords, private keys, and OAuth secrets are not content — they are credentials. They do not belong in any content stock (GitHub repos, OneDrive files, Neon databases, Cloudflare configs, or chat history). The canonical credential stock is ~~Vaultwarden~~ **1Password (RunState vault)** for RunState. Reference by entry name in all other stocks. Routing Rule #6 is non-negotiable.
>
> **2. Name the credential surface before the integration exists.** When a new stock, flow, or integration is added to the venture system, name its credential surface immediately — what credentials it requires, where they will live in ~~Vaultwarden~~ **1Password**, the naming convention, and who can revoke them. Undocumented credential surfaces are unmanaged credential surfaces.
>
> **3. PII routing is a security boundary, not a filing decision.** The PII tipping point in Routing Rule #2 is a security control, not a convenience heuristic. The structural separation enforced by `/gw-new-project` (PII/ outside the git working tree) is the primary enforcement mechanism — for RunState, this becomes the §Project Directory Pattern below, executed in Phase C.

**RunState's credential surfaces (as of 2026-05-18):**

| Stock / integration | Credential surface | 1Password entry | Rotation |
|---|---|---|---|
| GitHub (org `RunState`) | Personal Access Token (Zac's), org-level fine-grained tokens, deploy keys | `Runstate-accounts GitHub` (account) + future per-token entries | Per-token — not yet rotated; OI-71 covers audit |
| npm registry | Publish token (replaced by Trusted Publishing OIDC as of Sprint 7 item 4 — 2026-05-18) | `Npmjs` (account credentials) + no stored publish token (OIDC) | OIDC = no stored secret to rotate. |
| Cloudflare | Account credentials + API token (DNS edit + Pages deploy) | `Cloudflare` (account) + future API token entry | API token rotation cadence not yet set |
| Neon | DB connection string + account credentials | `Neon` (account) + connection string in entry notes / Azure App Settings | Connection-string rotation when next surfaced |
| Azure | Service principal for CI/CD (`AZURE_CREDENTIALS` GitHub Secret) + Entra app secret | TBD per OI-71 — currently in GitHub Secrets directly | SP secret rotated 2026-05-17 during re-stand-up |
| Entra External ID | Tenant + app registration secret | `Entra External ID — RunState Dashboard` | Secret rotation when next surfaced |
| web3forms | API key (form relay) | Not visible in screenshot; assume in `.env` on marketing-site (OI-71 candidate) | Rotation when audit surfaces it |
| 1Password itself | Vault access (Zac only) | Master password (off-spec; out of band) | Quarterly recommended |

**The reason for this posture (RunState framing):** Zac's memory, brain, and inclinations are not reliable. The convenient routing choice (paste a token in the repo for "just this one CI build", keep prospect contacts in OneDrive without proper PII routing, skip the naming step when wiring a new integration) is also the wrong routing choice. The IA spec compensates by making the right route the only described route.

Reference pattern: simandl.co `Technical/SECURE-INTEGRATION.md` is the canonical worked example for the homelab variant (Vaultwarden). Adapt the host/storage names; the structural pattern (item naming, anti-patterns, 10-step integration runbook) carries over directly to 1Password.

---

## Single Source of Truth Posture

> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Single Source of Truth Posture, as of 2026-05-18:
>
> Every information architecture decision runs a single-source-of-truth filter before placing any content, drafting any document, or restating any operational detail. This is a top-level Design Principle (#9). The IA spec is the natural home: Routing Rule #1 names one-canonical-stock-per-content-type, but is silent on the *derived copies* that accumulate elsewhere — the actual drift surface.
>
> **Applies to every routing, scaffolding, and authoring decision:**
>
> **1. Locate or designate the master before writing.** Any operational content (install commands, API endpoints, package names, pricing, compliance mappings, tooling lists, runbook steps) lives in exactly one canonical location. Before adding such content to any artifact, locate its existing master. If no master exists, designate one before writing. Writing first and locating later is the failure mode.
>
> **2. Derived appearances carry an explicit pointer.** Any restatement of content owned by a canonical stock includes a visible pointer at the head of the relevant section:
>    ```
>    > Source of truth: <file> §<section>. Derived — update there first.
>    ```
>    A derived artifact without a pointer is indistinguishable from a canonical one — it will drift, and the drift will be invisible.
>
> **3. Deliberate restatement is permitted with documented intent.** Security warnings (emphasis), error messages (locality), high-stakes operational steps (redundancy) — when restatement is deliberate, it carries a marker explaining why. Silent restatement is the failure mode; intentional restatement with documented intent is not.
>
> **4. Cross-venture pointers are copied-with-attribution + dated, not live.** Within a venture, a pointer to another section in the same repo is a live link. Across ventures, live pointers are fragile — a reorganisation in the source venture silently breaks references in dependent ventures. Cross-venture references are copied-with-attribution and dated:
>    ```
>    > From VG specs/INFORMATION-ARCHITECTURE.md § Tooling §CRM, as of 2026-05-18:
>    > [content snapshot]
>    ```
>
> **5. Derived-cache stocks declare their source.** §Stocks entries with `role: derived-cache` must populate a `source` field naming the canonical stock they derive from.

**RunState-specific examples per rule:**

- **Rule 1** — the canonical example is the 2026-05-18 npm publish duplication: the agent install command lived in 4 places (`scripts/install-agent.sh`, `marketing-site/public/install.sh`, `packages/dashboard/src/app/onboarding/steps/ConnectControllerStep.tsx`, `packages/agent/README.md`) with no master. Phase B.1 designates `packages/dashboard/src/lib/agent.ts` as the master (`AGENT_INSTALL_URL`, `AGENT_NPM_PACKAGE`, `AGENT_VERSION` constants) and converts the others to either auto-generated derived artifacts or pointer-carrying documents. **[Shipped 2026-05-18 — commits `d48b231` (runstate) + `b669eff` (marketing-site).]**
- **Rule 2** — once Phase B.1 ships, `scripts/install-agent.sh` and `marketing-site/public/install.sh` are either generated from the master OR carry a pointer at file top: `# Source of truth: packages/dashboard/src/lib/agent.ts. Derived — update there first.` `packages/agent/README.md` likewise. Onboarding UI imports the constants directly — no pointer needed since it's code-level derivation. **[Shipped 2026-05-18 — commits `d48b231` (runstate) + `b669eff` (marketing-site).]**
- **Rule 3** — deliberate restatement candidates in RunState: security warnings (Azure SP secret rotation reminders, web3forms API key handling), high-stakes installation steps (UniFi user pre-creation, dashboard onboarding sequence). Each restatement carries a marker like `> Intentionally restated here for emphasis — see <master> for the authoritative version.`
- **Rule 4** — every snapshot from VG in this spec (§Operating Definition, §DP as Variety Expanders, §Routing Rules, §Secure by Design Posture, §Single Source of Truth Posture) uses the cross-venture format with the 2026-05-18 date.
- **Rule 5** — Cloudflare, Azure (Functions + Container Apps), Neon (schema) in §Stocks all populate the Source field naming GitHub as the master (Bicep + migration scripts respectively).

**The reason for this posture (RunState framing):** the convenient authoring choice — restate the install command in the README because the reader is here, paste the tool name into a doc because the conversation is here, copy the pricing into a new pitch deck because it's easier — is also the wrong authoring choice. Phase A names the posture; Phase B fixes the most active duplication sites; Phase D bakes the principle into unbuilt content (docs site, marketing copy, pricing page, evidence packs).

**Reference implementation (within this spec):** the §Tooling section below is RunState's first concrete master tooling catalog. Other spec sections that need to name tools reference `§Tooling §<Function>` via canonical pointer syntax rather than restating inline. This mirrors VG's §Tooling — same pattern, snapshotted independently.

---

## Tooling

Master catalog for RunState venture tooling. Indexed by function. Each entry: tool / status / cost / access / 1Password credential reference / notes. **Credentials are never stored here** — every entry references its 1Password item by name (bare service name, em-dash qualifier where disambiguation is needed) per §Secure by Design Posture.

Other spec sections referencing tools (e.g. future `gw-finance-stack` work, evidence-pack templates, the `Planning/GTM.md` CRM mentions) point to `§Tooling §<Function>` via canonical pointer syntax rather than restating inline. This is the primary Principle #9 application within the spec — the catalog is the master; everything else is derived.

### Source control + CI/CD

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| GitHub | In use | Free (org `RunState`, public + private repos) | Org admin = `PotatoFarmerBoat` + `runstate-accounts`; collaborators per repo | `Runstate-accounts GitHub` (account); per-token entries TBD per OI-71 | Repos: `RunState/runstate`, `RunState/marketing-site`. CI: GitHub Actions (`deploy-functions.yml`, `deploy-dashboard.yml`, `publish-agent.yml`). npm publish via Trusted Publishing OIDC (no stored secret). |

### Package registry

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| npm (Npmjs) | In use | Free | Org `runstate` (npm), publish via OIDC | `Npmjs` (account credentials) | Published: `@runstate/agent`. Publishing is OIDC from GitHub Actions — no stored token. |

### Compute / hosting

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Azure | In use | ~$5–15 AUD/month dev (`rs-dev` RG, budget alert $20 AUD/month); pay-as-you-go | Subscription `RunState` (ID `23b5a5f0-089c-4822-9666-3fe5b5e76f72`); SP for CI | `AZURE_CREDENTIALS` (currently in GitHub Secrets — OI-71 candidate to move to 1Password reference) | Resources: Function App, Container App (dashboard), Container Apps Env, ACR, storage account. Region: Australia East. |

### Database

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Neon (serverless PostgreSQL) | In use | Free tier (0.5GB, scales to zero) | Account `accounts@runstate.one` | `Neon` (account) — connection string stored in entry notes / mirrored in Azure App Settings | Project: `runstate-dev`, region AWS US East 1, Postgres 17. Schema in `migrations/*.sql`. Migration to Azure PostgreSQL AUS East planned for production (IRAP/compliance). |

### Edge / DNS / static hosting

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Cloudflare | In use | Free tier | Account `accounts@runstate.one` | `Cloudflare` (account); API token for DNS/Pages TBD | DNS for `runstate.one`; Pages deployment for `marketing-site` at `stage.runstate.one`. Custom-domain SSL for `api.runstate.one` + `app.runstate.one` (DNS-only / grey cloud — Azure managed certs handle TLS). |

### Identity / Auth

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Microsoft Entra External ID | In use | Free to 50k MAU + $0.02 USD/MAU for Go-Local data residency | Tenant `runstate.onmicrosoft.com`, region Australia (Go-Local enabled) | `Entra External ID — RunState Dashboard` | App registration: RunState Dashboard. MFA Conditional Access policy enabled. IRAP PROTECTED confirmed (March 2026 Neon Cloud assessment). |

### Form relay

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| web3forms | In use | Free tier | API key in `marketing-site/.env` (OI-71 candidate) | TBD — likely needs new 1P entry; key currently in env vars | Form delivery for `stage.runstate.one` (contact + design-partner forms) → `accounts@runstate.one`. |

### Email + collaboration

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Microsoft 365 (Business Standard) | In use | Existing simandl.com.au tenancy; cost absorbed | `accounts@runstate.one` (shared mailbox in simandl.com.au M365) | Auth via Entra (no separate password); MFA on simandl.com.au tenant | OneDrive, Outlook, SharePoint, Teams. M365 tenancy migration to dedicated runstate.one tenant queued (OI-17). |

### Credential store

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| 1Password (RunState vault) | In use | Existing subscription; cost absorbed | Vault `RunState`, owner Zac | Self-referential | All RunState venture credentials. Naming convention: bare service name (`Cloudflare`, `Neon`, `Npmjs`) + em-dash qualifier when disambiguation is needed (`Entra External ID — RunState Dashboard`). |

### FinOps / cost monitoring — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Azure Cost Management + Budget Alerts | Active default | Free (native Azure) | Subscription `RunState` | — | Budget alert `rs-dev-pilot` $20 AUD/month wired to `accounts@runstate.one` at 50/80/100% thresholds. Adequate for current dev volume. |
| Vantage / Spot.io / Cloudability | Decision pending | Free tier → ~$200+ AUD/month at scale | — | — | Triggered when monthly Azure spend > $200 AUD or multi-account/multi-cloud emerges. Not before. |

### CRM — Planned

> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Tooling §CRM, as of 2026-05-18:
>
> | Tool | Status | Cost | Access | Credential reference | Notes |
> |---|---|---|---|---|---|
> | Lead Alchemy | Preferred (evaluate fit first) | No cost | Via friend (owner-grant) | — (not yet provisioned) | Owner is a friend; access granted on request. Confirm feature fit against venture sales motion before commitment. |
> | HubSpot | Candidate | Free tier available; paid tiers from ~AUD $20/user/month | Self-serve signup | — | Most common default. Free tier sufficient for early-stage ventures. |
> | Pipedrive | Candidate | Paid only, ~AUD $20/user/month | Self-serve signup | — | Sales-pipeline-focused. Lighter than HubSpot for venture-stage use. |

**RunState evaluation criteria** (independent of VG snapshot): sales motion is MSP-direct (later channel via Leader if global PLG pivot is rejected) OR self-serve PLG (if pivot is accepted, per `Planning/MEMO-2026-05-18-global-plg-pivot-sketch.md`). Decision triggered when first commercial design partner reaches pilot intent (per current Sprint 8 framing) OR self-serve readiness phase begins (per PLG pivot scope). 1Password entry will follow bare-service-name convention (`Lead Alchemy` or `HubSpot` etc.) when provisioned.

### Payments — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Stripe | Default for SaaS | Per-transaction (2.7% + $0.30 AUD typical) | Self-serve signup | — | Trigger: first paying customer commitment. Pty Ltd incorporation required first (Gate 0 / OI-09). |

### Tax MoR (Merchant of Record) — Conditional on PLG pivot

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Paddle / Lemon Squeezy / Stripe Tax | Decision pending | 5–10% of revenue (MoR fees) or per-transaction (Stripe Tax) | Self-serve signup | — | Required ONLY if global PLG pivot lands — sales to international customers means handling 30+ VAT/GST jurisdictions, which an MoR handles end-to-end. Per `Planning/MEMO-2026-05-18-global-plg-pivot-sketch.md` decision criteria. |

### Error monitoring / APM — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Azure Application Insights | Default | Free tier (5GB/month); pay-as-you-go beyond | Bundled in Azure subscription | — | Native — minimal setup, Entra-authenticated. Adequate for early stage. |
| Sentry | Candidate | Free tier (5k events/month); ~$26 USD/month for Team | Self-serve signup | — | Add when frontend error tracking needs more than App Insights' Application Map. Trigger: before public launch. |

### Transactional email delivery — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Postmark / Resend / SendGrid | Decision pending | Free tier (100–3k/day) → ~$15+ USD/month | Self-serve signup | — | Trigger: OI-28 (email alerts beyond Slack — per `Technical/ALERTS.md` Phase 1 channels). Decision criteria: deliverability + DKIM/SPF/DMARC setup ergonomics. |

### Product analytics — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| PostHog / Mixpanel | Decision pending | Free tier → $50–200+ USD/month | Self-serve signup | — | Trigger: first paying customer producing usage data, OR self-serve readiness phase if PLG pivot lands (needs funnel + activation tracking). |

### Customer support / ticketing — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Plain / Pylon / email-only | Decision pending | Free → ~$30+ USD/user/month | Self-serve signup | — | Trigger: inbound support volume exceeds Zac's inbox. Below threshold, `accounts@runstate.one` is the support address. |

### Marketing automation / nurture email — Conditional on PLG pivot

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Loops / Customer.io / ConvertKit | Decision pending | $0–$100+ USD/month | Self-serve signup | — | Trigger: global PLG pivot lands. Required for sequence-based nurture of self-serve signups. Out of scope until pivot decision. |

### Documentation site — Planned

| Tool | Status | Cost | Access | 1Password ref | Notes |
|---|---|---|---|---|---|
| Docusaurus / Mintlify / Nextra | Decision pending | Free (static) → $99+ USD/month (Mintlify) | Self-serve signup | — | Trigger: OI-52 (docs.runstate.one). Required before design partners can self-serve onboard. |

### Decision log

| Date | Decision | Rationale |
|---|---|---|
| 2026-05-18 | `§Tooling` lives as a section inside `specs/INFORMATION-ARCHITECTURE.md`, not a separate `specs/TOOLING.md` | Mirrors VG's pattern (snapshot 2026-05-18). One catalog, one master. Promote to its own file only if it outgrows the spec. |
| 2026-05-18 | Tool entries never store credentials inline — always 1Password reference by name | Co-violation of Principle #7 and #9 if credentials were inline. The catalog names the surface; 1Password holds the secret. |
| 2026-05-18 | Cross-spec references to `§Tooling` use canonical pointer syntax (`> Source of truth: § Tooling §<Function>. Derived — update there first.`) | Within-venture pointers are live links per §SSoT Posture rule #4. |
| 2026-05-18 | CRM list pointer-snapshots from VG (not restated as RunState-original) | Same candidate set, same rationale. RunState evaluation criteria added below the snapshot. |

### Anti-pattern record (RunState)

Recorded violations that motivated or surfaced through this spec, kept here to prevent recurrence:

1. **Agent install command in 4 places without pointers (2026-05-18).** The originating Principle #9 violation. Resolved by Phase B.1 (Sprint 10, shipped 2026-05-18 — commits `d48b231` (runstate) + `b669eff` (marketing-site)). Master at `packages/dashboard/src/lib/agent.ts`.
2. **Prospect PII in `Planning/Contacts.md` + `Planning/Outreach/` syncing to GitHub (2026-05-17).** Routing Rule #2 violation. Temporary mitigation: `.gitignore` entries for those paths. Phase C executes the structural fix via §Project Directory Pattern.
3. **Vaultwarden vs 1Password naming ambiguity (2026-05-18, this session).** Earlier draft of this spec proposed `RunState <Service> - <context>` convention based on VG's default. Vault inspection revealed bare-service-name convention is the established pattern. Convention locked to match existing entries.

---

## Project Directory Pattern

Target state for the `OneDrive/RunState/` project directory after Phase C executes the restructure. Phase A (this spec) documents the target; Phase C does the file moves. Current state is documented in OI-60 (the 2026-05-17 PII drift incident) — most PII files are at `Planning/<file>` one-level deep, git-ignored as a temporary mitigation.

**Target structure:**

```
OneDrive/RunState/                  ← project root (NOT a git working tree)
├── runstate/                       ← the GitHub-tracked monorepo (RunState/runstate)
│   ├── CLAUDE.md
│   ├── specs/
│   │   └── INFORMATION-ARCHITECTURE.md
│   ├── Technical/
│   ├── Planning/
│   ├── Operations/
│   ├── Finance/
│   ├── Brand/
│   ├── Legal/
│   ├── Reference/
│   ├── packages/
│   ├── infra/
│   └── scripts/
├── marketing-site/                 ← the GitHub-tracked marketing site (RunState/marketing-site)
├── PII/                            ← prospect / customer / partner contact details — NOT tracked
│   ├── MSP-Prospect-Tracker.xlsx
│   ├── Contacts.md
│   └── MSP-Conversations.md
├── Outreach/                       ← in-flight outreach drafts with named external people — NOT tracked
│   ├── Ben-Klason-Email-2026-05-13.md
│   └── Cold-Outreach-Templates.md
├── Discovery/                      ← discovery-call notes with named external people — NOT tracked
│   └── (per-call notes)
└── Reference/                      ← downloaded reference PDFs, screenshots, ad-hoc binaries
    └── UCG-Licensing-Background.md
```

**Why this layout (per VG-snapshotted §Per-Venture Scaffolding rationale, 2026-05-18):** structural separation is the primary defence against PII drift. PII never enters the repo working tree, so it cannot be `git add`-ed by accident. The OneDrive→VM 108 sync hazard (memory: `feedback-onedrive-vm108-sync`) becomes scoped — only `<repo>/` syncs to VM 108's git working tree; sibling folders stay OneDrive-only.

**Phase C scope (separate sprint):**
- Move `Planning/Contacts.md` → `PII/Contacts.md`
- Move `Planning/MSP-Conversations.md` → `PII/MSP-Conversations.md`
- Move `Planning/MSP-Prospect-Tracker.xlsx` → `PII/MSP-Prospect-Tracker.xlsx`
- Move `Planning/Outreach/` → `Outreach/`
- Move `Planning/Discovery/` → `Discovery/`
- Move `Planning/Collateral/` → `Reference/` (or `Outreach/Collateral/` depending on contents — decide at Phase C time)
- Move `Reference/UCG-Licensing-Background.md` → `Reference/` (one level up — currently inside the repo)
- Update VSCode workspace paths
- Update any local automation referencing old paths
- Remove the temporary `.gitignore` entries (no longer needed once files are outside the repo)
- Closes OI-60

**Not in Phase C scope:** the actual ingestion of historical prospect data into a CRM (that's a §Tooling §CRM decision + a separate sprint).

---

## Loops to Watch

Concrete feedback loops that are currently low-variety / drift-prone or active automation opportunities. Each is a backlog OI candidate; `/gw-close` for Sprint 9 logs the unresolved ones to the OI table.

**Already covered above** (in §Variety / §Loops — listed for completeness):

| Loop | Current state | Existing OI / candidate |
|---|---|---|
| Prospect capture | ZD; PII drift surface | OI-60 (PII incident); GTM automation candidate (TBD at /gw-close) |
| npm install duplication | ZD → SD planned | Phase B.1 — constants file |
| Secret rotation | ZD | OI-71 (Phase B credential audit) |
| Sprint state drift | ZD partial | VG-side: OI-32; RunState inherits |
| Sales material refresh | ZD | Phase B + D (pricing/one-pager pointer-derived from master) |
| Knowledge scrape (VM 110) | ZD → could be SD | VG-side: OI-33 mirror; RunState candidate |

**GTM loops — automation surface (high priority per 2026-05-18 founder signal):**

Per Zac's direction "we need to start automating GTM activities", each of the following becomes a candidate OI logged at `/gw-close` for Sprint 9. Sprint 10+ executes the first wave of automations against this list.

| Loop | Current state | Why ZD | Automation candidate |
|---|---|---|---|
| **Outbound outreach cadence** | Zac drafts → sends → manually tracks responses → follows up by memory | No sequence engine; no reply-detection automation | Marketing-automation tool (per §Tooling §Marketing automation when PLG pivot decided) with sequence + reply detection; or CRM-native sequence (per §Tooling §CRM) |
| **Lead nurture** | Absent — leads sit in inbox until Zac responds | No nurture flow exists | Marketing automation triggered on lead capture; segmented sequences per lead source |
| **Channel partner follow-up** | Zac uses Standing Follow-ups section in CLAUDE.md; manual re-check each session | Memory-based; brittle; depends on Zac running /gw-close diligently | Calendar reminders OR CRM tasks with automatic ping after N days no reply; partner-specific cadence |
| **Discovery call → pipeline** | Zac takes notes → manually files → manually creates next action | No CRM = no pipeline state; no automated next-action generation | CRM with deal stages; call notes attached; next-action auto-created on stage transition |
| **Marketing content publishing** | Zac authors → publishes manually → no engagement tracking | No analytics; no derivation from product specs | Product analytics (per §Tooling §Product analytics); content derived from product spec masters per Principle #9; engagement → CRM enrichment |
| **Channel partner intel gathering** | GTM Library scraper (VM 110) runs manually | No cron scheduling | Cron the scraper; pipe `articles.json` to a digest stock |
| **Form submission → CRM** | web3forms → Outlook → Zac files manually | No CRM connection on the form-relay path | Once a CRM is picked: web3forms → CRM webhook (or Outlook → CRM via inbox parsing); each form becomes a lead row |

**Other RunState-specific drift-prone loops:**

| Loop | Current state | Why ZD | Automation candidate |
|---|---|---|---|
| **Cost actuals → cost register reconciliation** | Zac manually checks Azure billing / Cloudflare / Neon / npm against `Finance/COSTS.md` | No actuals-vs-budget alerts beyond Azure's $20 AUD budget alarm | Future `gw-finance-costs` integration; per-tool billing webhook → cost register update |
| **Compliance framework changes** | Frameworks (Essential Eight, PCI-DSS, IRAP) update; Zac would need to re-read each periodically | No framework-change subscription | RSS / mailing-list for each framework body + scheduled review prompt |

**Forward signal:** Sprint 10+ should open a dedicated GTM-automation sprint sequence (parallel to or after Phase B fixes). The §Tooling §CRM and §Tooling §Marketing automation decisions gate the implementation of most rows above. The PLG pivot decision (per `Planning/MEMO-2026-05-18-global-plg-pivot-sketch.md`) materially shapes which loops automate first.

---

## Decision Log

### Locked (v1 — 2026-05-18)

| Decision | Resolution | Location in spec |
|---|---|---|
| **1Password as canonical credential store (RunState venture)** | RunState's canonical credential stock is 1Password (vault: `RunState`), not Vaultwarden. First documented divergence from VG defaults. Reasoning: VG runs in the simandl.co homelab ecosystem where Vaultwarden is the operational credential store; RunState is a SaaS venture with no homelab dependency for its venture credentials. Vaultwarden remains the canonical store for simandl.co homelab infrastructure (which RunState happens to run on — VM 108 sudo, mox1/mox2 SSH, etc.) but those are infrastructure-operator credentials, not RunState venture credentials. | §Stocks, §Routing Rules #6, §Secure by Design Posture |
| **§Content Taxonomy omitted (CxO knowledge graphs)** | VG's spec preserves a v1 Content Taxonomy as background (9 CxO knowledge graphs: Strategy / Finance / Engineering / Brand / Sales / People / Operations / Risk-Compliance / Legal-IP). RunState does NOT replicate this section because RunState already has an equivalent local taxonomy via the **CLAUDE.md Module Map** (T1-T5 Technical, P1-P2 Planning, O1 Operations, O2 Cost Register, L1 Legal, S1 Information Architecture — added by this sprint). Including both would itself be a Principle #9 violation. Spec sections that need a content-domain lens point to the Module Map. | §Purpose (implicit); not present as a section |
| **1Password item naming convention: bare service name + em-dash qualifier when disambiguation needed** | Examples: `Cloudflare`, `Neon`, `Npmjs` (bare); `Entra External ID — RunState Dashboard`, `Runstate-accounts GitHub` (qualified). The vault context (`RunState`) makes the venture prefix redundant. Matches existing 1Password vault contents as of 2026-05-18. | §Routing Rules #6, §Tooling (every credential reference) |
| **Cross-venture pointer mechanics: copied-with-attribution + dated, not live links** | Every restatement of VG content in this spec (§Operating Definition, §DP as Variety Expanders, §Routing Rules, §Secure by Design Posture, §SSoT Posture, the §Tooling §CRM snapshot) carries the form `> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §<section>, as of 2026-05-18:`. VG's spec evolves independently; the snapshot date is RunState's consent point. RunState chooses per-section when (or whether) to refresh. | §SSoT Posture rule #4, throughout spec |
| **No §Per-Venture Scaffolding section (VG has one; RunState does not)** | VG's §Per-Venture Scaffolding describes how `/gw-new-project` provisions venture directories. RunState is a single venture, not a venture framework — instead it has §Project Directory Pattern describing RunState's *own* project root structure (the analog, not the framework). | §Project Directory Pattern |

### Deferred (tracked as RunState OIs)

| Deferral | OI | Reason |
|---|---|---|
| Credential audit — which RunState credentials are in 1Password under documented convention vs in `.env` / Azure App Settings / GitHub Secrets | OI-71 | Phase A names credential surfaces; Phase B audits and migrates. Pair with TD-17. |
| Prospect capture automation (canonical example of the GTM automation surface) | TBD at /gw-close (new OI) | §Loops to Watch GTM table |
| Outbound outreach cadence, lead nurture, channel partner follow-up, discovery → pipeline, marketing content publishing, channel partner intel scrape, form-submission → CRM | TBD at /gw-close (new OIs per loop) | §Loops to Watch GTM table |
| Secret rotation reminder mechanism | (mirror of VG OI-31) | §Variety Violation 3 |
| CLAUDE.md state drift mitigation | (mirror of VG OI-32) | §Variety Violation 4 |
| Knowledge scrape cadence automation (VM 110) | (mirror of VG OI-33) | §Loops |

### Reference: VG decisions inherited (not relitigated)

The following VG-locked decisions apply to RunState via the snapshot pointers:

- **PII threshold conservative** (VG §Routing Rules #2) — applies as-is
- **IP / Synthesis private-by-default** (VG §Routing Rules #3) — applies as-is
- **Multi-venture content** (VG §Routing Rules #4) — applies as-is (BedrockVault stays inside RunState repo until commitment)
- **Credentials never in repos** (VG §Routing Rules #6) — applies with RunState adaptation (1Password not Vaultwarden)

---

## Related

**Venture Groundwork (cross-venture inputs — all snapshots dated 2026-05-18; deliberately referenced by name, not by live path, per §SSoT Posture rule #4):**
- VG `CLAUDE.md` Design Principles 1–9 — the constraint set
- VG `specs/INFORMATION-ARCHITECTURE.md` v2 — the framework being adopted
- VG `Memos/MEMO-2026-05-18-single-source-of-truth.md` — Principle #9 proposal
- VG `Memos/MEMO-2026-05-17-ia-as-flow-model.md` — systems-thinking rewrite precedent
- VG `Memos/MEMO-2026-05-17-secure-by-design.md` — Principle #7 precedent (same shape as Principle #9 rollout)

**RunState originating documents:**
- [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md) — umbrella migration plan (Phases A–E)
- [`Operations/MEMO-data-location-ground-rules-2026-05-17.md`](../Operations/MEMO-data-location-ground-rules-2026-05-17.md) — originating PII drift incident
- [`Operations/MEMO-single-source-of-truth-2026-05-18.md`](../Operations/MEMO-single-source-of-truth-2026-05-18.md) — originating npm publish duplication
- [`Planning/PLAN-ia-migration-phase-a-diagnose.md`](../Planning/PLAN-ia-migration-phase-a-diagnose.md) — Phase A sprint plan
- `CLAUDE.md` Module Map (top-level RunState module index — equivalent local taxonomy to VG's CxO graphs)

**RunState OIs referenced by this spec:**
- **OI-17** — M365 tenancy migration to dedicated runstate.one
- **OI-28** — Email delivery channel
- **OI-52** — Documentation site
- **OI-60** — PII drift to GitHub (closed by Phase B.7 + Phase C)
- **OI-71** — Credential audit (Phase B)

**Cross-venture reference (homelab credential pattern):**
- simandl.co `Technical/SECURE-INTEGRATION.md` — canonical worked example of the homelab credential-handling pattern (Vaultwarden variant). Adapt structural pattern to 1Password for RunState; item naming, anti-patterns, and 10-step integration runbook all carry over.
