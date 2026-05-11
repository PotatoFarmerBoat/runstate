# PLAN — Build Agent Model

> Created: 2026-05-11. Spec: `Technical/AGENT.md`. Sprint: Phase 2 Sprint 6.

## Objective

A local agent process can be installed on an MSP's LAN, poll their UniFi controller, and ship raw payloads to a new Azure ingest Function — enabling RunState to monitor NAT-constrained controllers without inbound firewall rules.

---

## Tasks

- [x] Task 1: DB migration — `migrate-003.sql`: add `connection_type TEXT NOT NULL DEFAULT 'cloud'` and `agent_token_hash TEXT` to `controllers`
- [x] Task 2: `pollerDb.ts` — add `AND c.connection_type = 'cloud'` filter to `getActiveControllers()`; add `migrate-003.sql` to CI workflow
- [x] Task 3: `agentDb.ts` (new) — `resolveAgentToken(hash)` queries controller by token hash; `updateAgentLastPolledAt()` stamps `last_polled_at`
- [x] Task 4: `agentIngest` Azure Function (new) — `POST /api/agent/ingest`: Bearer token → SHA-256 → resolve controller; run full diff + enrichment + blob + DB + alerts pipeline; return `{ received: true, changeCount: N }`; register in `index.ts`
- [ ] **Deploy gate:** Push Tasks 1–4 through CI/CD to Azure before proceeding. The agent (Tasks 8a–8c) has nowhere to POST without the live ingest endpoint.
- [ ] Task 5: Onboarding UI — add Direct / Agent toggle to `ConnectControllerStep.tsx`; Agent path displays pre-filled `runstate-agent install` command with generated token
- [ ] Task 6: `add-controller` API route — handle `connectionType: 'agent'`: generate `crypto.randomBytes(32).toString('hex')`, store `sha256(token)` in DB with `connection_type = 'agent'`, return plaintext token (one-time display, never stored)
- [ ] Task 7: `GET /api/onboarding/agent-status?controllerId=X` (new route) — returns `{ connected: boolean }` based on `last_polled_at IS NOT NULL` on an agent-type controller
- [ ] Task 8a: `packages/agent` scaffold — `package.json` (bin: `runstate-agent`), `tsconfig.json`, `src/index.ts` CLI entry; `runstate-agent install --token <t> --controller <url>` reads flags, validates presence, exits with clear error if missing
- [ ] Task 8b: Agent core — `src/connector.ts` (self-contained UniFi cookie auth + 8-endpoint fetch, no workspace deps); `src/crypto.ts` (AES-256-GCM, key = SHA-256 of token bytes); `src/config.ts` (read/write `/etc/runstate-agent/config.json`, chmod 600); `src/poll.ts` (polling loop: fetch → POST ingest URL; drop and log on cloud unreachable)
- [ ] Task 8c: Agent install — `src/systemd.ts` writes `/etc/systemd/system/runstate-agent.service`, runs `systemctl enable --now`; install command writes config → registers service → performs first poll → prints success or diagnostic error

---

## Files

| File | Change |
|---|---|
| `packages/storage/migrate-003.sql` | New — `ALTER TABLE controllers ADD COLUMN connection_type` and `agent_token_hash` |
| `.github/workflows/deploy-functions.yml` | Add `migrate-003.sql` to CI migration step |
| `packages/functions/src/pollerDb.ts` | Add `AND c.connection_type = 'cloud'` to WHERE clause |
| `packages/functions/src/agentDb.ts` | New — `resolveAgentToken()`, `updateAgentLastPolledAt()` |
| `packages/functions/src/functions/agentIngest.ts` | New — full ingest HTTP Function |
| `packages/functions/src/index.ts` | Add `import './functions/agentIngest.js'` |
| `packages/dashboard/src/app/onboarding/steps/ConnectControllerStep.tsx` | Add Direct / Agent toggle; Agent path UI |
| `packages/dashboard/src/app/api/onboarding/add-controller/route.ts` | Handle `connectionType: 'agent'` branch |
| `packages/dashboard/src/app/api/onboarding/agent-status/route.ts` | New — `{ connected: boolean }` status check |
| `packages/agent/package.json` | New — `@runstate/agent`, bin: `runstate-agent` |
| `packages/agent/tsconfig.json` | New |
| `packages/agent/src/index.ts` | CLI entry (`runstate-agent install`) |
| `packages/agent/src/config.ts` | Config read/write; chmod 600 |
| `packages/agent/src/crypto.ts` | AES-256-GCM; key = SHA-256(token bytes) |
| `packages/agent/src/connector.ts` | Self-contained UniFi connector — intentional copy of `packages/connector` logic; standalone package requirement means no workspace deps. If UniFi API changes, update both. |
| `packages/agent/src/poll.ts` | Polling loop |
| `packages/agent/src/systemd.ts` | systemd service registration |

---

## Verification

| Task | What passes |
|---|---|
| 1 | `\d controllers` in psql shows `connection_type` (TEXT, NOT NULL, default 'cloud') and `agent_token_hash` (TEXT, nullable) |
| 2 | Insert a controller with `connection_type = 'agent'`; call `getActiveControllers()`; confirm it is absent from results |
| 3 | `resolveAgentToken(sha256(validToken))` returns the correct controller record; returns null for an unknown hash |
| 4 | `POST /api/agent/ingest` with invalid Bearer → HTTP 401. Valid token with prior snapshots → `{ received: true, changeCount: N }`, blobs written, DB rows created, Slack alert fired on detected change |
| Deploy gate | GitHub Actions CI green; `agentIngest` registered and reachable on ucg-dev-functions.azurewebsites.net |
| 5 | Step 2 renders Direct / Agent toggle; Agent path shows `runstate-agent install --token <token> --controller <url>`; Direct path shows existing form unchanged |
| 6 | `POST /api/onboarding/add-controller` with `connectionType: 'agent'` creates a controller row with `connection_type = 'agent'` and `agent_token_hash` set; returns plaintext token (not stored in DB) |
| 7 | `GET /api/onboarding/agent-status?controllerId=X` returns `{ connected: false }` before any ingest; `{ connected: true }` after a successful ingest call stamps `last_polled_at` |
| 8a | `runstate-agent install` without required flags exits non-zero with a human-readable error message listing missing arguments |
| 8b | On VM 108: construct a config manually and run `poll.ts` directly against the lab UDM; confirm raw endpoint payloads POST successfully to the live ingest URL and return `{ received: true }` |
| 8c | On VM 108: `sudo runstate-agent install --token <token> --controller https://192.168.0.1` writes config to `/etc/runstate-agent/config.json` (mode 600), registers service, performs first poll; `systemctl status runstate-agent` shows active/running |

---

## Deferred (logged as OI entries)

| OI | Description |
|---|---|
| OI-41 | Token rotation from dashboard |
| OI-42 | `minAgentVersion` in ingest response |
| OI-43 | Remote poll interval control via ingest response |
| OI-44 | Windows platform support |
| OI-45 | Docker container image |
| OI-46 | Agent auto-update check on startup |
