# MEMO — Information Architecture Migration: adopt VG's flow model + Single Source of Truth posture

**Date:** 2026-05-18
**Author:** Claude (drafted at Zac's request)
**For:** RunState — input document for `/gw-discuss` on the IA migration sprint
**Status:** Proposal — read this cold and run `/gw-discuss` against Phase A only

---

## What this memo is

A brief for a multi-sprint migration that adopts Venture Groundwork's information-architecture framework into RunState. The framework was finalised in VG Phase 8 (2026-05-18): a systems-thinking flow model (stocks / flows / loops / controllers / variety) plus Design Principle #9 (Single Source of Truth — content lives once, derived everywhere else).

This memo is the umbrella plan. Each phase below is its own RunState sprint, run through the normal `/gw-discuss` → `/gw-plan` → `/gw-build` → `/gw-verify` → `/gw-close` loop. Phase A produces RunState's own `specs/INFORMATION-ARCHITECTURE.md`; subsequent phases fix concrete violations and bake the principle into unbuilt areas.

In RunState's sprint numbering, the first sprint of this migration is **Sprint 9 — IA Migration Phase A**. Subsequent phases become Sprint 10, 11, etc. — distributed alongside the existing roadmap, not in a single block.

---

## Why this is happening — what surfaced the gap

Two concrete failure modes in the last 48 hours, both with the same root cause: no write-time mechanism prevents duplication or drift, and memory-as-controller fails.

1. **2026-05-17 — PII drift to GitHub.** During an OneDrive → VM 108 → GitHub sync, ~18 files had drifted between OneDrive and the GitHub-tracked repo. Several contained prospect PII (`Planning/Contacts.md`, `Planning/MSP-Prospect-Tracker.xlsx`, `Planning/MSP-Conversations.md`, `Planning/Outreach/`). The PII crossed the OneDrive→GitHub boundary without a controller closing the loop. Source: [`Operations/MEMO-data-location-ground-rules-2026-05-17.md`](MEMO-data-location-ground-rules-2026-05-17.md). Currently tracked as OI-60.

2. **2026-05-18 — npm publish duplication.** When the agent install method changed from a hosted tgz to npm, the same install information had to be updated in four places: `scripts/install-agent.sh`, `marketing-site/public/install.sh`, `packages/dashboard/src/app/onboarding/steps/ConnectControllerStep.tsx`, `packages/agent/README.md`. Source: [`Operations/MEMO-single-source-of-truth-2026-05-18.md`](MEMO-single-source-of-truth-2026-05-18.md).

Both incidents were caught by accident — one by Zac noticing during a sync, one by an audit forced by `npm publish`. Without a framework filter at write-time, neither was visible until it bit. The duplication problem also surfaces in `Technical/API.md` ↔ diff-engine schema ↔ connector ↔ onboarding copy, in pricing scattered across `Planning/GTM.md` + `Operations/OPS.md` + future pricing page + dashboard enforcement, and in compliance framework mappings.

VG's Phase 8 codified the systems-level reasoning behind both incidents and produced a reusable spec. Adopting it now is cheaper than re-discovering the same patterns in RunState alone.

---

## Framework being adopted

The framework lives in the VG repo at `../Venture Groundwork/`. RunState adopts the *content* (stocks / flows / postures / routing rules), not necessarily the *project structure*. Per VG's own §Single Source of Truth Posture rule #4: **cross-venture references are copied-with-attribution + dated, not live links.** RunState's IA spec, once written, is RunState's own canonical document — it can deliberately diverge from VG with documented reasoning.

The four reference artifacts, with snapshot dates:

| Artifact | Snapshot date | Why it matters |
|---|---|---|
| VG `CLAUDE.md` Design Principles 1–9 | 2026-05-18 | Principle #9 (Single Source of Truth) joins #6 (Externalise), #7 (Secure by design), #8 (Trademark-clean) as the variety-shaping family |
| VG `specs/INFORMATION-ARCHITECTURE.md` v2 | 2026-05-18 | The systems-thinking flow model; the master RunState's spec will mirror |
| VG `Memos/MEMO-2026-05-18-single-source-of-truth.md` | 2026-05-18 | The Phase 8 proposal — includes §Anticipated problems with mitigations |
| VG `Memos/MEMO-2026-05-17-ia-as-flow-model.md` | 2026-05-17 | Precedent for the systems-thinking rewrite |

Key concepts RunState's IA spec will instantiate:

- **Stocks** — every store the venture touches, with role / source / sensitivity / operator / typical content
- **Flows** — content movement between stocks, with trigger / controller / delay / reliability
- **Loops** — feedback closures, labelled software-defined (SD) or Zac-dependent (ZD)
- **Controllers** — software + human, with authority / audit surface / failure modes
- **Variety** — concrete Ashby's Law violations RunState currently exhibits
- **Routing rules** — including no-overlap, PII threshold, derived-copy clause
- **Secure by Design Posture** — credentials never enter content stocks
- **Single Source of Truth Posture** — pointer syntax + cross-venture rule
- **Tooling** — RunState's master tooling catalog (current + planned)
- **Per-Venture Scaffolding** — project-directory pattern

---

## Cross-venture pointer mechanics

Per VG Principle #9 rule #4: RunState's IA spec **does not write live pointers to VG**. When restating VG content, the format is:

```
> From Venture Groundwork specs/INFORMATION-ARCHITECTURE.md §<section>, as of 2026-05-18:
> [snapshot of content]
```

VG's spec evolves independently. The snapshot date is RunState's consent point. RunState owns the snapshot; the cost of currency is explicit at the boundary. When VG's spec changes, RunState decides per-section whether to refresh (D5 below).

---

## Proposed migration plan — Phases A through E

Approximately 6–9 RunState sprints, distributed alongside the existing roadmap. Each phase is independently shippable. Sprint 7 (Antony pilot) closes off normally; Antony's feedback comes in via a separate mechanism, not by pausing this migration.

### Phase A — Diagnose (1–2 sprints, gates everything below) — Sprint 9

Write `specs/INFORMATION-ARCHITECTURE.md` for RunState, modelled on VG's v2. Specific stocks to name: GitHub (runstate + marketing-site), M365 OneDrive, M365 Outlook, Vaultwarden (homelab), dev VMs (VM 108 + VM 110), Cloudflare, Azure (Functions + Container Apps + Entra), Neon, web3forms.

Specific flows to name (minimum): agent install (npm → install.sh → user box), code deploy (commit → CI → Azure), onboarding (signup → connect → first poll), prospect capture (form → web3forms → Outlook → Zac-dependent gap), pricing → enforcement (currently scattered), compliance evidence (currently scattered).

Apply VG routing rules + postures with RunState-specific examples. Include `§ Tooling` for RunState's stack (current + planned: CRM, payments, etc.). **Phase A is the gate — B/C/D are blind without it.**

### Phase B — Fix known violations (3–5 small sprints, one each) — Sprint 10+

Each as its own sprint, prioritised by which bites next:

- **B.1** — npm install constants file (`packages/dashboard/src/lib/agent.ts`; covers `AGENT_INSTALL_URL`, `AGENT_NPM_PACKAGE`, `AGENT_VERSION`). Code-level proof of Principle #9.
- **B.2** — Agent token format / ingest URL. **Refined 2026-05-18 (Sprint 11 survey):** the original `install.sh, agent config, onboarding UI, CLAUDE.md` site list was speculative. Actual duplication surface: (1) `packages/agent/src/install.ts` (`INGEST_URL` constant); (2) `packages/agent/src/poll.ts` (regex-derived command result URL — real Principle #9 violation, breaks silently if ingest path changes); (3) `packages/functions/src/functions/agentIngest.ts` route `agent/ingest`; (4) `packages/functions/src/functions/agentCommandResult.ts` route `agent/commands/result`; (5) `packages/dashboard/src/app/api/onboarding/add-controller/route.ts` (token format: `randomBytes(32).toString("hex")` + SHA-256). Approach: new `packages/agent/src/constants.ts` master (URL paths, agent-side) + extend `packages/dashboard/src/lib/agent.ts` (B.1 master) with token format constants. Functions package carries pointer comments rather than cross-workspace import (esbuild-bundled — import would inflate bundle).
- **B.3** — Supported endpoints (`Technical/API.md`, diff-engine schema, connector, onboarding copy)
- **B.4** — Pricing / plan limits (`Planning/GTM.md`, `Operations/OPS.md`, future pricing page, dashboard enforcement)
- **B.5** — Compliance framework mappings (`Technical/COMPLIANCE.md`, future evidence packs, marketing copy)
- **B.6** — UniFi pre-install steps (onboarding UI, Antony's email, future docs site)
- **B.7** — PII repatriation audit (any data still in repo from 2026-05-17; closes OI-60)

### Phase C — Directory restructure (1 sprint)

RunState's equivalent of VG OI-21. Move `OneDrive/RunState/` to project-directory pattern: `<repo>/` sub-folder + sibling `PII/`, `Outreach/`, `Discovery/`, `Reference/`. Audit OneDrive content, classify each, move accordingly. Update VSCode workspace paths and local automation. Mechanical once Phase A's diagnostic is complete.

**Recommended timing:** **early — between Phase B.1 and B.2.** Rationale: the OneDrive↔VM 108 sync hazard is the same drift surface that produced the PII incident, and Phase B.7 (PII repatriation) is much cleaner with the sibling-folder pattern already in place. Doing C early lets B.7 land into the correct structure rather than retrofitting it later. Late-C only makes sense if the directory restructure surfaces unexpected breakage in VSCode / local automation — surface and decide at the time.

### Phase D — Bake into unbuilt areas (distributed, no extra sprints)

Build each unbuilt area single-source-of-truth-clean from day one. The "thank god some areas are incomplete" leverage — don't retrofit if you can build right the first time.

- Docs site (OI-52) — derived from `Technical/*.md` masters with pointers
- Marketing copy — derived from product specs
- Pricing page — derived from a `Technical/PRICING.md` master (or constants file)
- Compliance evidence pack templates — derived from `Technical/COMPLIANCE.md`
- CRM choice — picked from RunState's `§ Tooling §CRM`
- Customer-facing docs — derived from internal masters

### Phase E — Final audit + close (1 sprint)

Sweep: remaining duplicates without pointers, no PII in repo (mechanical grep + manual review), every named flow has a named controller, every Zac-dependent loop has an OI (variety expansion candidate).

---

## What this migration is NOT

- Not a redesign of the product or its architecture — the Azure / Neon / TypeScript stack is unchanged
- Not a pause on Sprint 7 (Antony pilot) — Sprint 7 closes off normally; Antony feedback comes via another mechanism
- Not a wholesale adoption of VG's project structure — RunState's CLAUDE.md layout, OI conventions, and sprint cadence are preserved
- Not retroactive — existing duplicated content is grandfathered until next touched; the principle prevents new drift, not all drift
- Not a one-shot — this is multi-week, multi-sprint work, distributed across the existing roadmap

---

## Constraints

- **One sprint at a time.** Do not bundle Phase A + B. Do not start B before A is verified and closed.
- **`gw-` commands are mandatory.** Every sprint runs `/gw-discuss` → `/gw-plan` → `/gw-build` → `/gw-verify` → `/gw-close`. No exceptions.
- **No live cross-venture pointers.** Snapshot-with-date only.
- **VG's spec is read-only from RunState's session.** Do not modify VG files from here.
- **Scope creep is surfaced, not absorbed.** New scope discovered during build → `/gw-defer`, not silent expansion.
- **RunState process takes precedence on conflict.** If the migration conflicts with how RunState already works (CLAUDE.md structure, OI conventions, sprint cadence), surface the conflict — do not silently impose VG patterns.

### Terminology note

The originating brief used VG's phase numbering ("Phase 8 sprint item"). In RunState's terminology this migration is a sequence of **sprints** (Sprint 9 onwards) with internal **phases A–E**. RunState's CLAUDE.md sprint structure is preserved; VG's phase numbers are not imported.

---

## Inputs the Phase A session should read

- This memo (the umbrella plan)
- VG `CLAUDE.md` Design Principles 1–9 (snapshot 2026-05-18)
- VG `specs/INFORMATION-ARCHITECTURE.md` v2 (snapshot 2026-05-18) — full read
- VG `Memos/MEMO-2026-05-18-single-source-of-truth.md` (snapshot 2026-05-18)
- VG `Memos/MEMO-2026-05-17-ia-as-flow-model.md` (snapshot 2026-05-17)
- RunState `Operations/MEMO-data-location-ground-rules-2026-05-17.md` (originating PII incident)
- RunState `Operations/MEMO-single-source-of-truth-2026-05-18.md` (originating npm duplication memo)
- RunState `CLAUDE.md` Module Map (the existing Technical/Planning/Operations/Finance/Legal modules — each one will appear as a content surface in Phase A's flow model)

---

## Decision points Zac will need to make

Surface and wait at each:

| ID | Phase | Decision | Status |
|---|---|---|---|
| D1 | A start | Confirm Phase A scope — which stocks / flows / loops are in scope; which are deferred to a later spec version | Open — surface at `/gw-discuss` for Sprint 9 |
| D2 | B sequencing | Which violation to fix first | Recommendation: B.1 (npm constants) — smallest blast radius, highest information-per-effort ratio |
| D3 | C timing | When directory restructure happens | **Recommended: early — between B.1 and B.2.** See Phase C above for reasoning. Revisit if VSCode / local automation breaks unexpectedly. |
| D4 | D, per area | Each unbuilt area's first SSoT-clean build is a design decision worth surfacing | Open — per area |
| D5 | Cross-venture refresh | Eventually VG's IA spec will change; RunState chooses whether to refresh the snapshot, per-section | Confirmed 2026-05-18: per-section refresh, not blanket |

---

## Decision requested

| Option | Description | Recommendation |
|---|---|---|
| A | Run Phase A as Sprint 9 — the next sprint after Sprint 7 closes off. Phases B/C/D follow individually. | **Recommended and selected 2026-05-18.** |
| B | Bundle Phase A + B.1 (npm constants) in one sprint. | Rejected — violates "one sprint at a time". |
| C | Defer entirely until Sprint 8 also completes. | Rejected — more violations accumulate; Phase D leverage drops. |
| D | Tier-1-only adoption: copy VG Principle #9 text into RunState `CLAUDE.md`, defer the spec. | Rejected — two failure modes already surfaced; Tier-1-alone doesn't intercept the next one at write-time. |

---

## Related

- VG `CLAUDE.md` Design Principles section (1–9)
- VG `PRD.md` Design Principles section
- VG `specs/INFORMATION-ARCHITECTURE.md` v2
- VG `Memos/MEMO-2026-05-18-single-source-of-truth.md` (Principle #9 proposal)
- VG `Memos/MEMO-2026-05-17-ia-as-flow-model.md` (systems-thinking rewrite precedent)
- VG `Memos/MEMO-2026-05-17-secure-by-design.md` (Principle #7 — same shape as Principle #9 rollout)
- RunState `Operations/MEMO-data-location-ground-rules-2026-05-17.md` (PII incident, OI-60)
- RunState `Operations/MEMO-single-source-of-truth-2026-05-18.md` (npm duplication, originating product-side memo)
- RunState OI-60 (PII drift to GitHub — closes via Phase B.7 + Phase C)
