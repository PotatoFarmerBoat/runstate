# PLAN — Sprint 9 / IA Migration Phase A — Diagnose

> Spec source: [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md) §Phase A — Diagnose
> Decomposed via `/gw-discuss` 2026-05-18
> Planned via `/gw-plan` 2026-05-18

---

## Objective

A complete v1 of `specs/INFORMATION-ARCHITECTURE.md` exists in the RunState repo, modelled on Venture Groundwork's v2 (snapshot 2026-05-18). RunState's information system is named explicitly: 10 stocks, 6 named flows, loops with software-defined vs Zac-dependent labels, controllers with failure modes, named Ashby's Law violations, routing rules + Secure-by-Design Posture + Single-Source-of-Truth Posture (copied-with-attribution from VG), a §Tooling catalog (current + planned), and §Project Directory Pattern as Phase C's target state. Cross-venture pointers are copied-with-attribution + dated throughout — no live `../Venture Groundwork/...` links.

**1Password (RunState vault) is RunState's canonical credential store** — first documented divergence from VG (VG defaults to Vaultwarden because VG runs in the simandl.co homelab; RunState is a SaaS venture with no homelab dependency for its venture credentials). Vaultwarden is intentionally omitted from §Stocks — it's simandl.co homelab infrastructure, cross-referenced in §Related rather than duplicated as a RunState stock.

---

## Tasks

- [x] **T01** — Create `specs/` directory + `specs/INFORMATION-ARCHITECTURE.md` (v1 header + §Purpose, RunState framing)
- [ ] **T02** — §Operating Definition — copied-with-attribution from VG (snapshot 2026-05-18), short RunState framing on top
- [ ] **T03** — §Stocks table — 10 entries (GitHub runstate + marketing-site, M365 OneDrive, M365 Outlook, **1Password (RunState vault)**, VM 108, VM 110, Cloudflare, Azure (Functions/Static Web Apps/Entra), Neon, web3forms); fields Stock / Role / Source / Sensitivity / Operator / Typical content; credential surface named via 1Password item name per **existing convention (build-time check: share an example item name when this task starts so I match the pattern)**
- [ ] **T04** — §Flows table — 6 entries (agent install, code deploy, onboarding, prospect capture, pricing → enforcement, compliance evidence); fields Source→Sink / Trigger / Controller / Delay / Reliability
- [ ] **T05** — §Loops table — software-defined (SD) vs Zac-dependent (ZD) labelled; minimum loops: code deploy, sprint integrity, prospect capture, npm install duplication, secret lifecycle
- [ ] **T06** — §Controllers table — software + human; authority / audit surface / failure modes; Zac entry explicitly names "memory and attention" as primary failure mode
- [ ] **T07** — §Variety section — concrete Ashby's Law violations grounded in 2026-05-17 PII drift, 2026-05-18 npm duplication, prospect capture gap
- [ ] **T08** — §Design Principles as Variety Expanders — copied-with-attribution from VG (snapshot 2026-05-18); no rewrite
- [ ] **T09** — §Routing Rules — copied-with-attribution from VG (snapshot 2026-05-18) + RunState-specific examples (PII drift as canonical Rule #1 example; npm duplication for derived-artifacts clause)
- [ ] **T10** — §Secure by Design Posture — copied-with-attribution from VG (snapshot 2026-05-18) + adapted: canonical credential store is **1Password (RunState vault)**, not Vaultwarden (divergence documented in §Decision Log); RunState's actual credential surfaces named
- [ ] **T11** — §Single Source of Truth Posture — copied-with-attribution from VG (snapshot 2026-05-18) + npm duplication as triggering example
- [ ] **T12** — §Tooling — RunState's stack (current operational tools + named planned tools); entry template per VG §Tooling; credential reference column uses 1Password item name; replace any existing inline tooling lists in RunState docs with pointers (if found during build)
- [ ] **T13** — §Project Directory Pattern — describe Phase C target: `OneDrive/RunState/` as project root with `<repo>/` sub-folder + sibling `PII/`, `Outreach/`, `Discovery/`, `Reference/`. Phase C (a later sprint) executes the move; Phase A documents the target.
- [ ] **T14** — §Loops to Watch — RunState's drift-prone loops; each surfaced as a new OI candidate (numbers reserved post-OI-71)
- [ ] **T15** — §Decision Log — v1 locked decisions; entries: (a) "1Password as canonical credential store (divergence from VG Vaultwarden default — RunState is a SaaS venture, not a homelab tenant)"; (b) "§Content Taxonomy omitted (duplicates RunState CLAUDE.md Module Map; including both would itself be a Principle #9 violation)"; (c) any other locked decisions surfaced during build
- [ ] **T16** — §Related — VG snapshot references (with dates), RunState originating memos (PII drift + npm duplication), OI-60, OI-71, cross-reference to simandl.co `Technical/SECURE-INTEGRATION.md` for the homelab credential-handling worked example
- [ ] **T17** — Cross-venture pointer mechanics sweep — every VG restatement in T02/T08/T09/T10/T11 carries `> From VG specs/INFORMATION-ARCHITECTURE.md §<section>, as of 2026-05-18:` header; verify zero live `../Venture Groundwork/` links anywhere in the spec
- [ ] **T18** — Documentation Parity — add `S1 | Information Architecture | specs/INFORMATION-ARCHITECTURE.md | Active | Stocks/flows/loops/controllers/variety; routing rules; Secure-by-Design + Single Source of Truth postures; §Tooling catalog` row to `CLAUDE.md` Module Map; add "Before any work that touches content placement, credentials, or tooling decisions → read S1" line to the read-first list

> Sprint-close hygiene (`Last updated` line refresh, no orphan `[TODO]`/`[FIXME]` markers, parity verification) is handled by RunState's standard session-close protocol — not enumerated as a separate sprint sub-task. `/gw-verify` runs against T01–T18 only.

---

## Files

| File | Change |
|---|---|
| `specs/INFORMATION-ARCHITECTURE.md` | **CREATE** — v1 spec, target ~800–1000 lines based on VG v2 scaled to RunState's surface |
| `CLAUDE.md` | **EDIT** — Module Map row added (S1), read-first list updated, `Last updated` line refreshed |
| `Planning/PLAN-ia-migration-phase-a-diagnose.md` | **CREATE** — this plan (written before build) |

---

## Verification

Each task is testable. `/gw-verify` runs against this list.

| Task | Verification |
|---|---|
| T01 | `specs/INFORMATION-ARCHITECTURE.md` exists, opens with `# Information Architecture` heading, has `Status: v1 — written 2026-05-18`, has §Purpose |
| T02 | §Operating Definition exists; opens with `> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §Operating Definition, as of 2026-05-18:` snapshot header; followed by RunState-specific framing |
| T03 | §Stocks table has exactly 10 rows; each populates all 6 columns; every entry with `role: derived-cache` populates `Source` field; **1Password (RunState vault)** is the canonical credential store entry; **Vaultwarden NOT present** as a stock; no inline credential values (grep check: no `password=`, no API key patterns) |
| T04 | §Flows table has exactly 6 rows; each populates all 5 columns; prospect capture flow explicitly labelled `Controller: Human (Zac); Reliability: Low` |
| T05 | §Loops table present; at least one entry labelled SD; at least one labelled ZD; npm install duplication loop named |
| T06 | §Controllers table; both software and human entries present; Zac entry includes "memory and attention" as failure mode |
| T07 | §Variety; at least 3 named violations including 2026-05-17 PII drift + 2026-05-18 npm duplication |
| T08 | §DP as Variety Expanders; snapshot header present; no rewritten principle text |
| T09 | §Routing Rules; snapshot header present; at least one RunState-specific example per rule |
| T10 | §Secure by Design Posture; snapshot header present; canonical credential store reads "1Password (RunState vault)" not Vaultwarden; RunState credential surface examples present |
| T11 | §Single Source of Truth Posture; snapshot header present; npm duplication example present |
| T12 | §Tooling; table with at least 8 current entries; entries follow VG §Tooling format; every entry's credential reference is either a 1Password item name or `—` |
| T13 | §Project Directory Pattern; target structure described; explicit note "Phase C executes the move" |
| T14 | §Loops to Watch; at least 3 drift-prone loops named; each cross-references an OI (existing or proposed for Phase B+) |
| T15 | §Decision Log; both the 1Password divergence and §Content Taxonomy omission entries present with rationale |
| T16 | §Related; references to VG (with dates), the two originating memos (PII drift + npm duplication), OI-60, OI-71, simandl.co `Technical/SECURE-INTEGRATION.md` |
| T17 | grep `../Venture Groundwork` in `specs/INFORMATION-ARCHITECTURE.md` returns zero hits; grep `> From Venture Groundwork` returns at least 5 hits (one per snapshotted section: T02, T08, T09, T10, T11) |
| T18 | `CLAUDE.md` Module Map has S1 row; read-first list mentions S1 |

---

## Build-time decisions to surface

Captured here so the build session knows what to ask Zac when it starts:

| Decision | When |
|---|---|
| 1Password item naming convention — share an existing item name (e.g. how is the Entra app secret titled? the Neon connection string? the Cloudflare API token?) so T03 + T12 match the existing pattern | At start of T03 |
| Planned tooling in §Tooling — confirm which not-yet-picked categories to list (CRM, payments, ticketing, error monitoring, etc.) | At start of T12 |
| Loops surfaced beyond the named ones in T05/T14 — any RunState-specific drift loops to add | At start of T05 or T14 |

---

## Deferred

OI logged during /gw-discuss:

- **OI-71** — Credential audit (Phase B): RunState operational credentials vs 1Password naming convention. Phase A names the credential surface for each stock; the audit of which credentials are currently in 1Password under the documented convention vs which are still in `.env` files / Azure App Settings / GitHub Secrets without proper indirection is deferred to Phase B. Pair with TD-17. Source: `Operations/MEMO-2026-05-18-ia-migration.md §Phase B`.

Explicitly rejected (captured in spec's own §Decision Log, not deferred):

- VG §Content Taxonomy (CxO knowledge graphs) — omitted from RunState's spec because RunState's `CLAUDE.md` Module Map is the equivalent local taxonomy; including both would itself be a Principle #9 violation.
