# PLAN: Semantic Diff Layer

> Status: Approved — 2026-05-06

---

## What will be built

`packages/diff-engine/src/semantic.ts` — enriches a `DiffResult` with human-readable descriptions
and severity classifications. Produces a `SemanticDiffResult` ready for alert dispatch and
storage in `change_events.semantic_description` and `change_events.severity`.

---

## Design decisions

- Per-endpoint schemas define: object type label, severity, sensitive fields (masked in output),
  and an optional filter function (used on /stat/device to suppress volatile stat noise)
- /stat/device only generates changes for config fields: name, hostname, adopted, version,
  disabled, ip, model, type, config_network — all other fields (uptime, bytes, stats) are suppressed
- Sensitive fields (x_passphrase) produce "field changed" — never expose credential values in descriptions
- Field summary in modified descriptions capped at 3 fields for readability ("+N more" appended)
- Default schema (Info / "Object") handles any future endpoint not yet in the registry
- enrichWithSemantics() is a pure function — takes DiffResult, returns SemanticDiffResult

---

## Severity model

| Endpoint | Severity |
|---|---|
| /rest/firewallrule | Critical |
| /rest/firewallgroup | Critical |
| /rest/wlanconf | Warning |
| /rest/networkconf | Warning |
| /rest/routing | Warning |
| /rest/portconf | Warning |
| /rest/setting | Warning |
| /stat/device | Info |
| Unknown | Info |

---

## Files that change

| File | Action |
|---|---|
| `packages/diff-engine/src/semantic.ts` | Create |
| `packages/diff-engine/src/types.ts` | Edit — add SemanticChange, SemanticEndpointDiff, SemanticDiffResult |
| `packages/diff-engine/src/index.ts` | Edit — export semantic types and function |
| `packages/diff-engine/src/__tests__/semantic.test.ts` | Create |
| `packages/functions/src/functions/poller.ts` | Edit — log semantic description + severity |

---

## How we'll know it works

1. `npm test --workspace=packages/diff-engine` — all tests pass including semantic suite
2. Poller logs include human-readable descriptions e.g.:
   `CHANGE [warning] SSID 'Guest WiFi' — enabled: true → false`
3. /stat/device stat changes produce no log output (suppressed by filter)
