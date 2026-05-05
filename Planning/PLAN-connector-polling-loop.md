# PLAN: Connector Polling Loop

> Status: Approved — 2026-05-06
> Confirmed by: Zac (provided UDM credentials)

---

## What will be built

The config polling loop for Phase 1. This is the core read path: authenticate against a UniFi controller, fetch all 8 Phase 1 config endpoints, and return a structured result. Wired into the existing Azure Timer Function stub.

**Definition of done for this task:** The poller fires, fetches all 8 endpoints from the real UDM at 192.168.0.1, and logs the object count for each endpoint. No diff, no storage — connector only.

---

## Files that change

| File | Action | Notes |
|---|---|---|
| `packages/connector/src/client.ts` | **Create** | Authenticated GET wrapper — cookie + CSRF header, 200ms inter-request delay, typed errors |
| `packages/connector/src/endpoints.ts` | **Create** | Fetches all 8 Phase 1 endpoints via client.ts, returns PollResult |
| `packages/connector/src/index.ts` | **Create** | Public re-export barrel for the connector package |
| `packages/connector/src/types.ts` | **Edit** | Add UnifiApiResponse, EndpointResult, PollResult types |
| `packages/connector/package.json` | **Edit** | Add build script, main/exports fields so functions package can import it |
| `packages/connector/src/__tests__/client.test.ts` | **Create** | Unit tests for client.ts — msw mocked, no real UDM |
| `packages/connector/src/__tests__/endpoints.test.ts` | **Create** | Unit tests for endpoints.ts — msw mocked, no real UDM |
| `packages/functions/package.json` | **Edit** | Add @unifi-config-guard/connector as workspace dependency |
| `packages/functions/local.settings.json` | **Edit** | Add UNIFI_HOST, UNIFI_USERNAME, UNIFI_PASSWORD, UNIFI_SITE, NODE_TLS_REJECT_UNAUTHORIZED |
| `packages/functions/src/functions/poller.ts` | **Edit** | Replace TODO with real pollController call, log endpoint object counts |

---

## How we'll know it works

1. `npm test --workspace=packages/connector` — all unit tests pass, including new client and endpoints tests
2. `npm run dev --workspace=packages/functions` — timer fires, logs show 8 lines like `/rest/firewallrule: 14 objects` from the real UDM

---

## What this does NOT build

- Diff detection (next task)
- Snapshot storage (task after that)
- Service Bus publishing
- Azure deployment
