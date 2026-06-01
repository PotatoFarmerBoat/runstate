# MEMO — Single Source of Truth: Information Duplication Problem

**Date:** 2026-05-18  
**Author:** Zachary Simandl / Claude Code  
**Context:** Observed during Sprint 7 — npm publish of `@runstate/agent`

---

## The Problem

When we changed the agent install method from a hosted tgz to npm, we had to update the same information in at least four places:

- `scripts/install-agent.sh` — the installer itself
- `marketing-site/public/install.sh` — the hosted copy
- `packages/dashboard/src/app/onboarding/steps/ConnectControllerStep.tsx` — onboarding UI
- `packages/agent/README.md` — documentation

This is one instance of a broader pattern. The same information — install commands, API endpoints, package names, token formats, UniFi setup steps — is scattered across code, docs, and UI. Every time a detail changes, we hunt down all the copies. One will be missed. Drift accumulates.

## Where This Happens in RunState Today

| Information | Appears in |
|---|---|
| Install command | `install.sh`, onboarding UI, README, marketing site |
| UniFi pre-install steps (create dedicated user) | Onboarding UI, Antony's email, (soon) docs site |
| Agent token format / ingest URL | `install.sh`, agent config, onboarding UI, CLAUDE.md |
| Supported endpoints | `Technical/API.md`, diff-engine schema, connector, onboarding copy |
| Pricing / plan limits | `Planning/GTM.md`, `Operations/OPS.md`, (soon) pricing page, dashboard enforcement code |
| Compliance framework mappings | `Technical/COMPLIANCE.md`, (soon) evidence pack templates, marketing copy |

## The Principle

**Process-related information should live once, in a master document. Every downstream artifact derives from it — it does not duplicate it.**

A master document is authoritative. Derived artifacts reference or are generated from it. If a derived artifact cannot be auto-generated, it carries a pointer back to the master and a note that it may be stale.

The hierarchy for RunState:

```
Master document (spec / constant / config)
    └── Code (imports or is generated from master)
    └── UI copy (imports constants or is templated)
    └── Docs site (generated or manually synced with explicit pointer)
    └── Marketing copy (manual, pointer to master)
    └── External comms (manual, pointer to master)
```

The further right you go, the more manual the sync — but the pointer still exists so drift is visible.

## Practical Fixes (Not an Overhaul)

**Immediate (code-level):** Single constants file for anything the UI displays that also appears in docs or scripts. Start with `packages/dashboard/src/lib/agent.ts` — `AGENT_INSTALL_URL`, `AGENT_NPM_PACKAGE`, `AGENT_VERSION`. Onboarding step imports it. When these change, the UI is automatically correct.

**Near-term (docs):** Any document that contains a copy of information owned elsewhere should carry a visible pointer: `> Source of truth: Technical/AGENT.md §Installation. This section is derived — update there first.`

**Process (editorial):** When writing a new document that contains operational detail (install steps, API endpoints, pricing), ask: does this already exist in a master document? If yes, link — don't copy. If no, designate the master first, then write the derived artifact.

## What This Unlocks

- Docs site (OI-52) can be written against the master documents — not against scattered copies
- Marketing copy stays accurate without a full audit every sprint
- Antony's onboarding email, the install script, and the UI all say the same thing automatically
- Future agents (human or AI) working on this codebase have one place to update

## Relationship to OI-60 (Data Location Ground Rules)

OI-60 covers *where* information is stored (PII, project data, OneDrive vs VM). This memo covers *how many times* information is stored. They are complementary — the information architecture spec (`specs/INFORMATION-ARCHITECTURE.md` in Venture Groundwork) should eventually address both.

---

*This memo records a design principle, not a sprint item. The immediate code fix (constants file) is a two-line change. The broader principle applies to every new document or UI string written going forward.*
