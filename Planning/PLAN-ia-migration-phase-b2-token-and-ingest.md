# PLAN — Sprint 11 / IA Migration Phase B.2 — agent token format + ingest URL

> Spec source: [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md) §Phase B (B.2) — amended 2026-05-18 with refined site list
> Decomposed via inline /gw-discuss 2026-05-18 (Zac's "accept your changes" pre-authorisation)
> Planned via /gw-plan 2026-05-18
> Predecessor: Sprint 10 (Phase B.1) — `packages/dashboard/src/lib/agent.ts` master

---

## Objective

Agent token format + ingest URL live at exactly **two** masters (not duplicated):

- **`packages/agent/src/constants.ts`** (NEW, agent-side) — URL path constants (`AGENT_INGEST_PATH`, `AGENT_COMMAND_RESULT_PATH`, `AGENT_DEFAULT_INGEST_URL`)
- **`packages/dashboard/src/lib/agent.ts`** (extended from B.1) — token format constants (`AGENT_TOKEN_BYTES = 32`, `AGENT_TOKEN_ENCODING = "hex"`, `AGENT_TOKEN_HASH_ALGORITHM = "sha256"`)

The previously-hidden Principle #9 violation in `packages/agent/src/poll.ts` (regex-derives command result URL from ingest URL — silent break risk if path changes) is eliminated. Functions package routes carry pointer comments referring to the agent-side master.

Approach: import where same-package (`packages/agent` internal imports + `packages/dashboard` internal imports), pointer + manual sync for cross-package boundaries (functions ↔ agent — esbuild-bundled, avoids inflating the deploy bundle).

---

## Tasks

- [x] **T01** — Create `packages/agent/src/constants.ts` exporting `AGENT_INGEST_PATH = "/api/agent/ingest"`, `AGENT_COMMAND_RESULT_PATH = "/api/agent/commands/result"`, `AGENT_DEFAULT_INGEST_BASE_URL = "https://api.runstate.one"`, `AGENT_DEFAULT_INGEST_URL = "https://api.runstate.one/api/agent/ingest"` (composed)
- [x] **T02** — Refactor `packages/agent/src/install.ts` to `import { AGENT_DEFAULT_INGEST_URL } from "./constants"` and use it in place of the hardcoded `INGEST_URL` constant on line 9
- [x] **T03** — Refactor `packages/agent/src/poll.ts` to `import { AGENT_COMMAND_RESULT_PATH } from "./constants"` and compose the result URL by replacing `/api/agent/ingest` with `AGENT_COMMAND_RESULT_PATH` (or — better — store both paths in config and use them directly). Eliminate the regex-based derivation on line 95.
- [x] **T04** — Add pointer comment to `packages/functions/src/functions/agentIngest.ts` at the route definition: `// Source of truth: packages/agent/src/constants.ts AGENT_INGEST_PATH. Derived — update there first.` Verify `route: "agent/ingest"` matches `AGENT_INGEST_PATH` (note: Azure Functions framework prepends `/api/`, so the route literal is `"agent/ingest"` not `"/api/agent/ingest"`).
- [x] **T05** — Add pointer comment to `packages/functions/src/functions/agentCommandResult.ts` route definition: same format. Verify `route: "agent/commands/result"` matches `AGENT_COMMAND_RESULT_PATH`.
- [x] **T06** — Extend `packages/dashboard/src/lib/agent.ts` with `AGENT_TOKEN_BYTES = 32`, `AGENT_TOKEN_ENCODING: BufferEncoding = "hex"`, `AGENT_TOKEN_HASH_ALGORITHM = "sha256"`. Preserves existing exports (B.1 work — `AGENT_INSTALL_URL`, `AGENT_NPM_PACKAGE`, `AGENT_VERSION`, `buildAgentInstallCommand`).
- [x] **T07** — Refactor `packages/dashboard/src/app/api/onboarding/add-controller/route.ts` lines 45-46 to use the token format constants: `randomBytes(AGENT_TOKEN_BYTES).toString(AGENT_TOKEN_ENCODING)` and `createHash(AGENT_TOKEN_HASH_ALGORITHM).update(agentToken).digest(AGENT_TOKEN_ENCODING)`.
- [x] **T08** — Verification: (a) `tsc --noEmit` clean across `packages/agent`, `packages/dashboard`, `packages/functions`; (b) grep verify zero hardcoded `INGEST_URL` / `/api/agent/ingest` / `/api/agent/commands/result` strings remain outside the master + functions route definitions + spec docs; (c) grep verify no hardcoded `32`/`"hex"`/`"sha256"` magic numbers in add-controller route; (d) workspace-root `npm test` — 90 tests pass (regression baseline)

---

## Files

| File | Change | Repo |
|---|---|---|
| `packages/agent/src/constants.ts` | CREATE | runstate |
| `packages/agent/src/install.ts` | EDIT — replace hardcoded INGEST_URL with import | runstate |
| `packages/agent/src/poll.ts` | EDIT — eliminate regex; use path constant directly | runstate |
| `packages/functions/src/functions/agentIngest.ts` | EDIT — add pointer comment at route definition | runstate |
| `packages/functions/src/functions/agentCommandResult.ts` | EDIT — add pointer comment at route definition | runstate |
| `packages/dashboard/src/lib/agent.ts` | EDIT — extend B.1 master with 3 token format constants | runstate |
| `packages/dashboard/src/app/api/onboarding/add-controller/route.ts` | EDIT — replace magic numbers with constant imports | runstate |
| `Planning/PLAN-ia-migration-phase-b2-token-and-ingest.md` | CREATE — this plan | runstate |

---

## Verification

| Task | Verification |
|---|---|
| T01 | `packages/agent/src/constants.ts` exists; exports 4 constants; `tsc --noEmit` clean for agent package |
| T02 | `grep -n "INGEST_URL" packages/agent/src/install.ts` shows import + usage, no hardcoded URL string. `tsc --noEmit` clean. |
| T03 | `grep -n "replace(" packages/agent/src/poll.ts` returns no hits on the URL-derivation pattern. `grep AGENT_COMMAND_RESULT_PATH packages/agent/src/poll.ts` shows import + usage. `tsc --noEmit` clean. |
| T04 | `head -35 packages/functions/src/functions/agentIngest.ts` shows pointer comment near `app.http("agentIngest", ...)` route. Route value `"agent/ingest"` matches `AGENT_INGEST_PATH` minus the `/api/` framework prefix. |
| T05 | Same as T04 for `agentCommandResult.ts` + `AGENT_COMMAND_RESULT_PATH`. |
| T06 | `cat packages/dashboard/src/lib/agent.ts` shows 3 new exports. B.1 exports (`AGENT_INSTALL_URL`, `AGENT_NPM_PACKAGE`, `AGENT_VERSION`, `buildAgentInstallCommand`) still present. `tsc --noEmit` clean for dashboard. |
| T07 | `grep -nE "randomBytes\(32\)\|createHash\(\"sha256\"\)" packages/dashboard/src/app/api/onboarding/add-controller/route.ts` returns no hits. Imports of `AGENT_TOKEN_*` constants present. `tsc --noEmit` clean. |
| T08 | (a) 3× tsc clean; (b) grep returns no stray URLs/paths in agent or dashboard code; (c) no magic numbers in add-controller route; (d) `npm test` from workspace root exits 0 with 90 tests passed |

---

## Build-time decisions to surface

| Decision | When |
|---|---|
| Functions route format — does Azure Functions runtime want the leading `/` or not? Survey showed `route: "agent/ingest"` (no leading slash); agent-side path is `/api/agent/ingest` (full path). Pointer comment notes this asymmetry. | At start of T04 |
| poll.ts ingest URL config storage — currently `config.ingestUrl` is the full URL written by install.ts; poll.ts derives result URL by regex. After T03, options: (a) keep `config.ingestUrl` as base, compose paths at call-time; (b) extend config to store baseUrl + paths separately. (a) is smaller change. | At start of T03 |

---

## Deferred

No new OIs needed from this plan. Already-deferred items remain:

- **OI-71** — Credential audit (Phase B credential audit; not this sprint)
- **Auto-generation of pointer-comment derivation** — same deferral rationale as B.1: pointer + manual sync is sufficient at current scale. Phase D candidate.
- **Cross-package `packages/shared/` workspace** — surfaced in /gw-discuss as architectural cleanup; deferred because pointer comments in functions package are simpler. Promote to OI if a 3rd cross-package fact emerges.

---

## Estimated effort

~1.5–2 hours. Smaller than B.1 (single repo, no cross-repo work). 5 in-package refactors + 2 cross-package pointer comments + 1 tsc-plus-grep-plus-test verification.
