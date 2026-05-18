# PLAN — Sprint 12 / IA Migration Phase B.3-B.7 (bundled remaining violations)

> Spec source: [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md) §Phase B (B.3 + B.4 + B.5 + B.6 + B.7)
> Decomposed via inline /gw-discuss 2026-05-19 (operator's "go" pre-authorisation)
> Planned via /gw-plan 2026-05-19
> Predecessor: Sprint 11 (Phase B.2 — token + ingest URL masters)

---

## Objective

Phase B fully closed. All 5 remaining sub-phases shipped in one sprint per operator's decision to bundle (overrides umbrella memo's "each as its own sprint" recommendation; rationale logged in Key Decisions at sprint close).

**Outcomes:**

- **B.3** — 8 Phase 1 endpoints have one master (`packages/connector/src/endpoints.ts` if exists, else NEW); consumers (connector, diff-engine, Technical/API.md, onboarding copy) reference it
- **B.4** — Pricing / plan limits have one master (`Technical/PRICING.md` NEW); `Planning/GTM.md` + `Operations/OPS.md` become derived with pointers; `packages/dashboard/src/lib/pricing.ts` skeleton pre-created for future enforcement
- **B.5** — `Technical/COMPLIANCE.md` explicitly named canonical master; `RunState/marketing-site` audited
- **B.6** — `packages/agent/README.md` §Pre-install is the master for UniFi setup steps; onboarding UI derives
- **B.7** — Repo audited for PII; OI-60 marked audit-complete (structural fix = Phase C directory restructure, separate sprint)

Approach: continues pointer + manual sync pattern from B.1/B.2. No auto-generation.

---

## Tasks

(Synced 1:1 with `CLAUDE.md` Sprint 12 item 1 — 18 sub-tasks T01–T18)

- [x] **T01** — B.3 survey: list every place the 8 Phase 1 endpoints (`/rest/firewallrule`, `/rest/networkconf`, `/rest/wlanconf`, `/rest/portconf`, `/rest/routing`, `/rest/user`, `/rest/setting`, `/stat/device`) are enumerated
- [x] **T02** — B.3: designate master. Check `packages/connector/src/endpoints.ts` first; if exists, use it. Else create.
- [x] **T03** — B.3: refactor connector to use master (or confirm it already does)
- [x] **T04** — B.3: refactor `packages/diff-engine/src/...` schema to import endpoint list from master
- [x] **T05** — B.3: update `Technical/API.md` to reference master via pointer
- [x] **T06** — B.3: audit onboarding copy for endpoint mentions; add pointers if found
- [x] **T07** — B.4 survey: extract all pricing/plan-limit mentions from `Planning/GTM.md` + `Operations/OPS.md`
- [x] **T08** — B.4: create `Technical/PRICING.md` (NEW master); pre-create `packages/dashboard/src/lib/pricing.ts` skeleton for future enforcement code
- [x] **T09** — B.4: move authoritative pricing content from GTM.md + OPS.md into PRICING.md
- [x] **T10** — B.4: replace pricing sections in GTM.md + OPS.md with `> Source of truth: Technical/PRICING.md. Derived — update there first.` pointers
- [x] **T11** — B.5: verify `Technical/COMPLIANCE.md` is canonical; add explicit "**Master**" header marker stating evidence pack templates + marketing copy derive from this file
- [x] **T12** — B.5: audit `RunState/marketing-site` for compliance claims (Essential Eight, APRA, IRAP, etc.); add pointer comments to source files if found
- [x] **T13** — B.6 survey: find pre-install step duplication across `packages/dashboard/src/app/onboarding/` + `packages/agent/README.md`
- [x] **T14** — B.6: designate `packages/agent/README.md` §Pre-install as master (it was just touched in B.1, already canonical for install flow); refactor onboarding UI to link or carry pointer
- [x] **T15** — B.6: note Antony's email as historical artefact in `specs/INFORMATION-ARCHITECTURE.md` §Tooling anti-pattern record (or skip if point-in-time, not ongoing duplication)
- [ ] **T16** — B.7: grep repo for PII-shaped strings (emails, phone numbers, names from prior outreach); verify `.gitignore` coverage of all PII-adjacent paths
- [ ] **T17** — B.7: spot-check git history for committed PII; mark OI-60 audit-complete (structural fix = Phase C directory restructure, separate sprint)
- [ ] **T18** — Final verification: `tsc --noEmit` clean across agent + dashboard + functions + connector + diff-engine packages; workspace `npm test` passes 90+ tests; grep audit confirms B.3 endpoint paths only in master + pointers, B.4 pricing only in PRICING.md + pointers, B.6 pre-install steps in master + onboarding-UI pointer; spec §SSoT examples + §Variety Violation 2 carry Phase B resolution tags

---

## Files

| File | Change | Sub-phase |
|---|---|---|
| `packages/connector/src/endpoints.ts` | LIKELY EXISTS — confirm at T02; refactor if needed | B.3 |
| `packages/diff-engine/src/...` (TBD per survey) | EDIT — import from connector master | B.3 |
| `Technical/API.md` | EDIT — pointer to connector master | B.3 |
| `Technical/PRICING.md` | CREATE — NEW master | B.4 |
| `packages/dashboard/src/lib/pricing.ts` | CREATE — skeleton constants for future enforcement | B.4 |
| `Planning/GTM.md` | EDIT — replace pricing content with pointer | B.4 |
| `Operations/OPS.md` | EDIT — replace pricing content with pointer | B.4 |
| `Technical/COMPLIANCE.md` | EDIT — add explicit "Master" header marker | B.5 |
| `RunState/marketing-site` files (cross-repo, if found in audit) | EDIT — pointer comments | B.5 |
| `packages/dashboard/src/app/onboarding/steps/ConnectControllerStep.tsx` | EDIT — link or pointer to README master | B.6 |
| `specs/INFORMATION-ARCHITECTURE.md` | EDIT — Phase B resolution tags on §Variety Violation 2 + §SSoT examples + §Tooling anti-pattern | B.5/B.6/B.7 |
| `CLAUDE.md` | EDIT — 18 sub-task ticks | All |
| `Planning/PLAN-ia-migration-phase-b3-b7-bundled.md` | CREATE — this plan | — |

---

## Verification

| Task | Verification |
|---|---|
| T01 | Survey produces a list of files referencing the 8 endpoints + per-file occurrence count |
| T02 | Master file path confirmed; if NEW, content is the 8 endpoint definitions exported as a typed constant |
| T03 | `grep -rn "/rest/firewallrule\|/rest/networkconf"` in `packages/connector/src/` returns matches only in the master file |
| T04 | Same grep in `packages/diff-engine/src/` returns no hardcoded paths; imports from connector |
| T05 | `Technical/API.md` has `> Source of truth:` pointer to connector master OR the endpoint list is auto-generated/included |
| T06 | onboarding copy grep clean of endpoint paths, OR pointer comment present |
| T07 | Survey output captures all pricing mentions (per-controller pricing, plan tier limits, etc.) |
| T08 | `Technical/PRICING.md` exists with the master content; `packages/dashboard/src/lib/pricing.ts` has skeleton exports (even if `undefined` placeholders) |
| T09 | Pricing content present in PRICING.md; verifiable by section/heading |
| T10 | GTM.md + OPS.md pricing-related sections show pointer comment + brief summary; no full duplication |
| T11 | `Technical/COMPLIANCE.md` has "Master" line in header (e.g. `> Master — derive evidence packs and marketing copy from this file.`) |
| T12 | Marketing-site cross-repo grep done; if claims found, file has pointer comment referencing COMPLIANCE.md |
| T13 | Survey output: pre-install steps located in 1+ places |
| T14 | Onboarding UI either links to README §Pre-install OR carries pointer comment; no full duplication of the steps |
| T15 | Anti-pattern record updated (or explicit skip rationale noted in T15 tick) |
| T16 | grep PII patterns returns no committed-and-tracked hits; `.gitignore` audit shows coverage of `Contacts.md`, `MSP-*.md`, `Outreach/`, `Discovery/`, etc. |
| T17 | `git log -p` spot-check on PII-adjacent paths shows no historical leaks (or, if found, separate decision logged); OI-60 row updated with "audit complete" status |
| T18 | (a) 5× `tsc --noEmit` clean; (b) `npm test` exits 0 with ≥90 tests; (c) grep audit per above per sub-phase clean; (d) spec resolution tags present |

---

## Build-time decisions to surface

| Decision | When |
|---|---|
| Does `packages/connector/src/endpoints.ts` already exist? Survey will answer at T01. If yes, master designation is mechanical. If no, create with the 8 endpoints. | T01-T02 |
| `packages/diff-engine` — which specific file(s) hardcode endpoints? Survey at T01 will determine. | T04 |
| B.4 master placement — `Technical/PRICING.md` (recommended, matches T-module pattern) vs extension to existing file. | T08 |
| B.4 dashboard skeleton scope — just empty placeholders or actual pricing tier constants if Zac has them locked? | T08 |
| B.6 master placement — `packages/agent/README.md` (recommended) vs separate `Technical/AGENT-INSTALL.md` master. | T14 |
| B.7 git-history scan depth — spot-check vs full `git log --all -p`. Recommend spot-check; defer full purge decision to Phase C. | T17 |

---

## Deferred

- Auto-generation of derived artifacts — Phase D candidate
- Phase C directory restructure — separate sprint after Sprint 12 (depends on B.7 audit outcome; if PII found in git history, may need `git filter-repo`)
- Future evidence pack templates (Phase D when first compliance audit triggered)
- Future docs site (OI-52)
- Pricing-enforcement code (future sprint when first paying customer in flight)
- Antony's email pointer-comment retrospective (if T15 skipped — already-sent email is point-in-time, not ongoing duplication surface)

---

## Estimated effort

~4–6 hours. B.3 + B.4 are the bigger chunks (real refactors + new files). B.5 + B.6 + B.7 are mostly survey + tagging.
