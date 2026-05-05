# PLAN: Raw JSON Diff Engine

> Status: Approved — 2026-05-06

---

## What will be built

`packages/diff-engine/` — takes two PollResult snapshots (previous and current) and returns a
structured list of added, modified, and deleted objects per endpoint.

This is the read path for change detection. It feeds directly into:
- `change_events` PostgreSQL table (change_type, changed_fields, before_values, after_values)
- Semantic diff layer (next task) which converts raw changes to human-readable descriptions

**Definition of done:** `diffPollResults(prev, curr)` correctly identifies adds, modifies, and
deletes across all 8 endpoints. Unit tests cover all cases. Poller logs any changes detected
between consecutive polls.

---

## Design decisions

- Objects are matched by `_id` field (present on all UniFi REST objects)
- Fallback name extraction tries: `name` → `key` → `hostname` → `mac` (covers all 8 endpoints)
- Modification detection: JSON.stringify comparison of the full object — fast, order-sensitive
  within nested arrays (fine for config objects), no external dependency
- `changedFields`: top-level keys whose values differ between before and after
- `beforeValues` / `afterValues`: the actual values of changed fields only (for modified);
  the full object (for added/deleted) — matches change_events schema intent
- No external diff library — the logic is simple enough to own

---

## Files that change

| File | Action |
|---|---|
| `packages/diff-engine/package.json` | Create |
| `packages/diff-engine/tsconfig.json` | Create |
| `packages/diff-engine/vitest.config.ts` | Create |
| `packages/diff-engine/src/types.ts` | Create |
| `packages/diff-engine/src/differ.ts` | Create |
| `packages/diff-engine/src/index.ts` | Create |
| `packages/diff-engine/src/__tests__/differ.test.ts` | Create |
| `packages/functions/package.json` | Edit — add diff-engine dependency |
| `packages/functions/src/functions/poller.ts` | Edit — add diff after second poll |

---

## How we'll know it works

1. `npm test --workspace=packages/diff-engine` — all tests pass
2. Poller run: first invocation logs "No changes detected", a deliberate config change on the UDM
   between invocations logs the specific object and field that changed
