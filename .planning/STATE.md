# Project State — UniFi Config Guard

> This file tracks in-flight decisions, active blockers, and work in progress.
> It is the short-term memory between sessions — distinct from CHANGELOG.md (history) and CLAUDE.md (strategy).
> Updated by `/session-end` at the close of every session.

---

## Current Status

**Phase:** Phase 1 — Diff & Alert MVP  
**Last updated:** 2026-05-03  
**Active feature:** None — planning stage

---

## In Progress

_Nothing currently in execution. Next: start `/plan-feature poller`._

---

## Active Blockers

| Blocker | Affects | Resolution path |
|---|---|---|
| LIC-05 — library selection not decided (Go vs Python/aiounifi) | Connector build | Zac decision — aiounifi (MIT) is recommended in CLAUDE.md |
| OI-04 — Azure tenant not set up | Storage, alerts, deployment | Zac action item |
| LIC-02 — Ubiquiti API ToS commercial authorisation | Pre-launch | Contact Leader Systems (Ben Klason) or legal@ui.com |

---

## Recent Decisions

| Date | Decision | Rationale |
|---|---|---|
| 2026-05-03 | Added `.claude/commands/` workflow commands | GSD-style execution workflow without replacing venture ontology |
| 2026-05-03 | Added `.planning/` directory | Feature-level spec storage; prevents context rot as project grows |

---

## Completed Features

_None yet — connector auth is working but not formalised as a feature plan._

---

## Notes for Next Session

- First feature to plan: `poller` — the Azure Timer Function that orchestrates config fetching
- Read `Technical/API.md` before planning the poller — endpoint list and polling architecture is defined there
- LIC-05 (library selection) should be resolved before the connector build continues
