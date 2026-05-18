# PLAN — Sprint 10 / IA Migration Phase B.1 — npm install constants file completion

> Spec source: [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md) §Phase B (B.1)
> Decomposed via `/gw-discuss` 2026-05-18
> Planned via `/gw-plan` 2026-05-18
> Predecessor: Sprint 9 (IA Migration Phase A) — [`specs/INFORMATION-ARCHITECTURE.md`](../specs/INFORMATION-ARCHITECTURE.md) v1

---

## Objective

The originating Principle #9 violation is fully closed. Agent install command lives at exactly one master location (`packages/dashboard/src/lib/agent.ts`); all 4 derivation sites are either code-level imports (1) or pointer-carrying derivatives (3) with values matching the master. The 0.1.0 → 0.1.1 version drift in `packages/agent/README.md` is fixed (the textbook proof that Phase B.1 was needed). Spec §SSoT Posture + §Variety Violation 2 + §Tooling anti-pattern record updated from forward-looking to historical language. Cross-repo work in `RunState/marketing-site` lands as part of this sprint.

Approach: pointer + manual sync (auto-generation deferred — current scale doesn't justify build-pipeline derivation).

---

## Tasks

- [x] **T01** — Audit current state of all 4 derivation sites; confirm version drift in `packages/agent/README.md` (0.1.0 → 0.1.1); capture findings as verification baseline
- [x] **T02** — Add pointer header to `scripts/install-agent.sh` (line after shebang); verify `AGENT_VERSION="0.1.1"` matches master
- [x] **T03** — Fix `packages/agent/README.md`: sync v0.1.0 → v0.1.1 in the "Installing RunState Agent v..." sample output (and any other version mention); add pointer header as markdown blockquote at top
- [x] **T04** — Clone or update `RunState/marketing-site` checkout on VM 108; add pointer header to `public/install.sh`; sync `AGENT_VERSION` + install URL + package name to master values; commit + push marketing-site; verify `https://stage.runstate.one/install.sh` reflects the change
- [x] **T05** — Update `specs/INFORMATION-ARCHITECTURE.md` §SSoT Posture rules 1 + 2 examples: change forward-looking "once Phase B.1 ships" / "Phase B.1 designates" language to historical "Phase B.1 shipped 2026-05-18 (commit `<refs>`)"; update §Tooling anti-pattern record entry 1 to mark resolved (still recorded as the violation that motivated the principle, but with resolution noted)
- [x] **T06** — Update `specs/INFORMATION-ARCHITECTURE.md` §Variety Violation 2 mitigation path: mark Phase B.1 as resolved with date + commit references
- [ ] **T07** — Verification: grep all 4 sites confirm (a) pointer headers present in 3 derivation sites, (b) onboarding TSX imports from master, (c) all 4 reference values match `agent.ts` master, (d) no inline `0.1.0` strings remaining
- [ ] **T08** — Run dashboard test suite (`npm test` in `packages/dashboard`) — confirm no regression. Existing test suite should pass unchanged.

---

## Files

| File | Change | Repo |
|---|---|---|
| `scripts/install-agent.sh` | EDIT — add pointer header comment line after shebang | `RunState/runstate` |
| `packages/agent/README.md` | EDIT — sync version (0.1.0 → 0.1.1) + add pointer header (blockquote at top) | `RunState/runstate` |
| `marketing-site/public/install.sh` | EDIT — add pointer header + sync values to master | **`RunState/marketing-site` (cross-repo)** |
| `specs/INFORMATION-ARCHITECTURE.md` | EDIT — §SSoT Posture rules 1+2 examples (forward → historical) + §Tooling anti-pattern 1 (mark resolved) + §Variety Violation 2 mitigation path | `RunState/runstate` |
| `Planning/PLAN-ia-migration-phase-b1-npm-constants.md` | CREATE — this plan | `RunState/runstate` |

---

## Pointer header standard

Same content, different syntax per file format:

**Shell scripts (`.sh`):**

```bash
#!/usr/bin/env bash
# Source of truth: packages/dashboard/src/lib/agent.ts. Derived — update there first.
# RunState Agent installer — curl-pipe-bash
...
```

**Markdown (README):**

```markdown
# @runstate/agent

> Source of truth: `packages/dashboard/src/lib/agent.ts`. Derived — update there first.

The RunState agent is a lightweight process...
```

**TypeScript onboarding TSX:** already done via `import { buildAgentInstallCommand } from "@/lib/agent";` (code-level derivation, no pointer comment needed).

---

## Verification

| Task | Verification |
|---|---|
| T01 | Audit complete; README drift confirmed (`grep "v0.1.0" packages/agent/README.md` returns >0 BEFORE; will be 0 after T03) |
| T02 | `head -3 scripts/install-agent.sh` shows pointer header on line 2 (after shebang); `grep AGENT_VERSION scripts/install-agent.sh` returns `AGENT_VERSION="0.1.1"` |
| T03 | `head -5 packages/agent/README.md` shows pointer blockquote; `grep -c "v0.1.0" packages/agent/README.md` returns 0; `grep -c "v0.1.1" packages/agent/README.md` returns ≥1 |
| T04 | `marketing-site/public/install.sh` on VM 108 checkout has pointer header at top + values match master; git log on marketing-site shows new commit pushed; `curl -fsSL https://stage.runstate.one/install.sh \| head -3` reflects new pointer header (or, if Cloudflare Pages cache lags, manual verification deferred to Antony's next install) |
| T05 | spec §SSoT Posture Rule 1 + Rule 2 example text no longer contains "once Phase B.1 ships" or "Phase B.1 designates"; now contains "Phase B.1 shipped 2026-05-18"; §Tooling anti-pattern entry 1 contains "Resolved by Phase B.1 (Sprint 10, 2026-05-18, commit `<ref>`)" |
| T06 | spec §Variety Violation 2 mitigation path text contains "Phase B.1 resolved 2026-05-18" or equivalent |
| T07 | `grep -l "Source of truth: packages/dashboard/src/lib/agent.ts" scripts/install-agent.sh packages/agent/README.md` returns both files; cross-repo: same grep on marketing-site checkout returns the install.sh. `grep -E "0\.1\.0" packages/agent/README.md scripts/install-agent.sh` returns no hits (all on 0.1.1) |
| T08 | `cd packages/dashboard && npm test` exits 0; test count ≥ existing baseline |

---

## Build-time decisions to surface

Captured here so the build session knows what to ask Zac when it starts:

| Decision | When |
|---|---|
| `RunState/marketing-site` checkout location on VM 108 — is there an existing checkout, or clone fresh into `/home/zac/marketing-site/`? | At start of T04 |
| `stage.runstate.one` Cloudflare Pages cache TTL — should we manually purge after the marketing-site push, or trust auto-revalidation? | At end of T04 |
| Pointer wording in spec resolution — keep the original violation description intact and ADD a "Resolved YYYY-MM-DD" tag, or rewrite the example to past-tense throughout? | At start of T05 — affects readability of historical record |

---

## Deferred

No new OIs needed from this plan. Already-deferred items remain:

- **OI-71** — Credential audit (Phase B credential audit; not this sprint)
- **Auto-generation of `.sh` files from `agent.ts`** — deferred to Phase D candidate (no OI; would be premature at 3 constants × 3 sites). Promote to an OI only if (a) the constants list grows past ~10 or (b) auto-generation is needed for another reason.

---

## Estimated effort

~2–3 hours. Cross-repo marketing-site work is the largest single chunk (clone or update + edit + commit + push). Each in-repo edit is minutes. Verification is mechanical greps + a test run.
