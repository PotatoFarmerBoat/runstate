# PLAN — Agent-side execute mechanism (cloud → agent command channel)

> **Active 2026-05-17.** Zac signed off on architectural decisions: **A + X** (separate `agentCommandResult` endpoint for fast result reporting; dumb-agent that executes pre-computed HTTP requests from cloud). Rationale recorded in chat 2026-05-17.

> **Why this exists:** `Technical/AGENT.md` §Architecture states "Cloud → agent is blocked by NAT. All commands flow agent → cloud as polled state; nothing flows back." That makes restore (and any future cloud-initiated write) impossible against agent-connected controllers. Surfaced 2026-05-17 during /gw-discuss on OI-47 (Antony pilot blocker). This plan adds a minimal command channel by piggybacking on the existing `agentIngest` endpoint — no new infrastructure, generalises to all future MSPs.

## Objective
Cloud can initiate writes (restore, future commands) against agent-connected controllers. Agent executes locally using its stored credentials; result reported back. End-to-end latency = agent's poll interval (default 15 min, configurable).

## Design (one paragraph)
Cloud queues commands in a new `agent_commands` table keyed by `controller_id`. The existing `agentIngest` Function fetches any queued commands during a normal poll, marks them `fetched`, returns them in the response body. Agent's poll loop processes each command — for `restore` type, executes the pre-computed HTTP operations sent in the payload against the controller using the locally-decrypted credentials. Agent posts execution outcome to a new `agentCommandResult` Function, which marks the command `completed` or `failed` and stores the result. Dashboard's restore-apply route detects `connection_type='agent'` and switches from synchronous direct write to queue-and-poll. **Restore logic stays in the cloud** (`packages/restore` is unchanged); agent is a dumb HTTP executor — cloud sends the exact list of `{ method, path, body }` requests; agent runs them in order and reports results. No restore code duplication.

## Tasks

### Schema
- [ ] Write `packages/storage/migrate-004.sql` — create `agent_commands` table with: `id` (UUID PK), `controller_id` (FK), `msp_tenant_id` (UUID), `command_type` (TEXT), `payload` (JSONB), `queued_at`, `fetched_at`, `completed_at`, `status` (queued/fetched/completed/failed/expired), `result` (JSONB), `expires_at` (default now() + 24h). Index on `(controller_id, status) WHERE status='queued'`.

### Cloud side — Functions
- [ ] Extend `agentIngest` Function: after successful ingest processing, query `agent_commands` for `status='queued' AND controller_id=X`, mark fetched (UPDATE status, fetched_at), return `{ received: true, changeCount: N, commands: [{ id, type, payload }] }` instead of current `{ received: true, changeCount: N }`. Existing agent versions ignore the new field — backwards-compatible.
- [ ] New Function `agentCommandResult` (POST `/api/agent/commands/result`): Bearer auth (same token resolver as agentIngest), body `{ commandId, success, errors?, result? }`, verifies command belongs to controller_id resolved from token, UPDATE `agent_commands` SET status='completed'|'failed', completed_at=now(), result=$.

### Cloud side — restore orchestration
- [ ] Extend `packages/restore` or add new helper in `packages/dashboard/src/lib/`: when `controller.connection_type='agent'`, instead of calling `applyEndpointRestore()` directly, compute the same delete/update/create operations BUT serialize them as `{ method, path, body }` HTTP request descriptors and insert into `agent_commands` with `command_type='restore'`. Return `{ status: 'queued', commandId }` from API.
- [ ] Update `packages/dashboard/src/app/api/restore/apply/route.ts`: branch on `connection_type`. Cloud path unchanged. Agent path: queue command, return queued status with commandId.
- [ ] New dashboard API route `GET /api/restore/status?commandId=X`: returns current state of the agent_command (queued/fetched/completed/failed + result).
- [ ] Update `packages/dashboard/src/components/RestoreModal.tsx`: when API returns `queued`, switch to a polling state — poll `/api/restore/status?commandId=X` every 30s until status terminal, then render result. Display "Waiting for agent to pick up command (next poll cycle, up to N minutes)" so user understands the wait.

### Agent side
- [ ] Extend `packages/agent/src/poll.ts` `runPoll()`: read response body (currently discards). Parse `{ received, changeCount, commands? }`. If `commands.length > 0`, iterate and call `executeCommand(cmd, config)` for each.
- [ ] New file `packages/agent/src/execute.ts` — `executeCommand(cmd, config)`: switch on `cmd.type`. For `'restore'`: re-use authenticated session from poll (or establish new), iterate `payload.requests`, make each HTTP call against `config.controllerUrl`, collect outcomes. Return `{ success, errors?, requestResults }`.
- [ ] Extend `packages/agent/src/poll.ts`: after `executeCommand` returns, POST result to new `agentCommandResult` endpoint with `{ commandId, success, errors, result }`.
- [ ] Agent never decrypts twice — credentials decrypted once at start of `runPoll()`, used for both polling and command execution within that cycle.

### Lab smoke test (before Antony)
- [ ] Add lab UDM as a fake "agent-connected" controller in the dev DB (toggle connection_type='agent', stash a matching agent token, ignore the no-actual-agent reality). Test the queue+fetch+complete lifecycle by running the agent CLI manually against the lab UDM. Verify: restore initiated from dashboard → queued → agent's manual poll picks it up → executes → result lands → dashboard reflects outcome.

## Files

| File | Change |
|---|---|
| `packages/storage/migrate-004.sql` | NEW — create `agent_commands` table + index |
| `packages/functions/src/functions/agentIngest.ts` | Extend response body to include queued commands; mark fetched |
| `packages/functions/src/functions/agentCommandResult.ts` | NEW — receives execution outcomes |
| `packages/functions/src/agentCommandsDb.ts` | NEW — db helpers (fetchQueued, markFetched, completeCommand, queueCommand) |
| `packages/dashboard/src/app/api/restore/apply/route.ts` | Branch on connection_type; queue for agent path |
| `packages/dashboard/src/app/api/restore/status/route.ts` | NEW — return command status by ID |
| `packages/dashboard/src/components/RestoreModal.tsx` | Handle `queued` status; poll for completion |
| `packages/dashboard/src/lib/agentCommands.ts` | NEW — helper to serialise restore operations as HTTP request descriptors and queue |
| `packages/agent/src/poll.ts` | Read response body; iterate commands; post results |
| `packages/agent/src/execute.ts` | NEW — `executeCommand()` HTTP runner |
| `packages/agent/src/index.ts` | No change (CLI surface unchanged) |
| `Technical/AGENT.md` | Update §Architecture (drop "nothing flows back"); add §Commands section documenting the channel |
| `infra/main.bicep` | No change (no new resources) |

## Verification

- **Migration:** `migrate-004.sql` applied to Neon dev DB; `\d agent_commands` shows columns + index; insert/select works.
- **agentIngest extension:** unit test — insert a queued command, call ingest with valid token, response body contains the command, DB row shows `status='fetched'`. Backwards-compat test — old-format response parsing still works for clients that don't read the new field.
- **agentCommandResult:** unit test — POST with valid commandId + token, command moves to `completed`. Mismatched token → 403. Unknown commandId → 404.
- **Dashboard restore branching:** integration test — set lab UDM `connection_type='agent'` in test DB, call POST /api/restore/apply, assert response is `{ status: 'queued', commandId }`, assert DB row exists in `agent_commands`.
- **Status polling:** GET /api/restore/status?commandId=X returns correct state across queued → fetched → completed transitions.
- **RestoreModal:** browser test — initiate restore on agent controller, modal shows "Waiting for agent…", polls every 30s, transitions to result when command completes.
- **Agent execute:** unit test of `executeCommand()` with mocked HTTP — verify it makes exactly the requests in the payload, collects outcomes.
- **End-to-end lab smoke** (the big one): lab UDM toggled to `connection_type='agent'`, agent CLI run manually with a token bound to lab UDM, dashboard initiates restore of a sacrificial firewall rule. Verify: rule deleted on actual lab UDM, `agent_commands.status='completed'`, RestoreModal shows success. (Same sacrificial-rule pattern as 2026-05-09 Phase 2 Sprint 3 verification.)

## Deferred (logged as OIs when /gw-discuss returns)

- **Demand-poll** (cloud signals agent to poll-now for fresher state before showing preview) — current behaviour uses latest ingested snapshot as "current state" for preview, which may be up to poll-interval stale. Acceptable for Antony pilot.
- **Latency optimisation** — agent polls more frequently when commands are queued. Future iteration.
- **Command types beyond restore** — manual poll trigger, config push, agent diagnostic dump. Out of scope for Phase 1; the channel design supports them with new `command_type` values.
- **Command expiry handling** — `expires_at` default 24h; a queued command not picked up within that window is auto-marked `expired`. Cron / background sweep deferred — manual cleanup acceptable for Sprint 7.

## Cost
**$0 AUD/month additional.** No new Azure resources. Function App invocations grow marginally (1 extra DB query per ingest + 1 new endpoint with low traffic — well within Consumption free grant). PostgreSQL: one new table, negligible storage. No external services introduced.

## Architecture decisions (resolved 2026-05-17)

1. **Endpoint count: separate `agentCommandResult` endpoint.** Chosen for fast result reporting (seconds vs up-to-15-min via piggyback) and cleaner semantics (`ingest` = state sync, `commandResult` = action outcome). Alternative considered: fold results into next `agentIngest` call (endpoint minimalism, but worst-case 30 min "click → see result" latency). Rejected.

2. **Cloud pre-computes HTTP requests; agent is a dumb runner.** Cloud sends `{ method, path, body }` descriptors in `command.payload.requests`; agent iterates and executes against the controller using its locally-decrypted credentials. Chosen because: restore logic stays single-source-of-truth in `packages/restore`; agent stays small + easy to update; no version skew between agent and dashboard; pattern generalises to future cloud-initiated commands (config push, manual poll, diagnostic dumps) without redesign. Alternative considered: agent re-implements restore semantics locally with `{ snapshotId, endpoint }` payload (smaller wire payload, richer error messages, but doubles restore logic locations). Rejected.
