# Technical/AGENT.md — RunState Agent

> Module T6. Last updated: 2026-05-11.
> Status: **Spec — not yet built.**
> Read alongside T1 (SOFTWARE.md), T2 (API.md), T5 (BACKUP.md).

---

## Why the Agent Exists

Azure Functions cannot initiate connections to controllers behind NAT. All confirmed design partners (and the majority of AUS MSPs) run Dream Machines or other UDM-family hardware at client sites — private IPs, no public endpoint. The agent is the only viable architecture for this market.

The agent is a lightweight process installed on the MSP's local network (or directly on a device with LAN access to the controller). It polls the controller locally and ships data outbound to the RunState cloud. No inbound firewall rules are required on the MSP's network.

---

## Architecture

```
[MSP Network]                          [RunState Cloud — Azure]
  UDM / Dream Machine
        ↓  (HTTPS, LAN, private IP)
  [RunState Agent]
        ↓  (HTTPS outbound, agent token)
  Azure Function: agentIngest ←————→  Blob Storage + PostgreSQL
```

The agent replaces the cloud-side `configPoller` Azure Function for NAT-constrained controllers. The ingest Function is a new endpoint that accepts agent-submitted snapshots and diffs — it does not connect to the controller.

Controllers are flagged in the DB as either `connection_type: "cloud"` (current behaviour — Functions poll directly) or `connection_type: "agent"` (agent polls locally, ships to cloud). The poller skips agent-type controllers; the ingest endpoint accepts their data.

---

## Agent–Cloud Protocol

### Authentication

Each controller registration generates a unique **agent token** (256-bit random hex, stored hashed in the DB alongside the controller record). The agent presents this token as a Bearer token on every ingest call:

```
Authorization: Bearer <agent_token>
```

The ingest Function resolves the token to a `controller_id`, `client_site_id`, and `msp_tenant_id` — the agent itself never sees these UUIDs.

Tokens are single-controller scoped. Compromising one token affects only one controller's data. Tokens can be rotated from the dashboard without reinstalling the agent (agent polls for its token state on startup).

### Ingest Endpoint

`POST /api/agent/ingest` (new Azure Function)

Request body:

```json
{
  "polledAt": "ISO8601",
  "endpoints": {
    "/rest/firewallrule": { "data": [...] },
    "/rest/networkconf":  { "data": [...] }
  }
}
```

The ingest Function:
1. Validates the agent token → resolves controller
2. Loads the previous snapshot per endpoint from Blob Storage
3. Runs the same diff + semantic enrichment pipeline as the current cloud poller
4. Writes new snapshot blobs to Blob Storage
5. Writes `snapshot_metadata` and `change_events` rows
6. Dispatches alerts if changes detected (same `sendSlackAlert` path)
7. Returns `{ received: true, changeCount: N }`

The agent does not compute diffs locally — it ships raw endpoint payloads. All diff logic lives in the cloud.

### Polling Frequency

The agent polls on a configurable interval (default: 15 minutes, matching the current cloud poller). The interval is set in the agent's local config file at install time. Future: pull interval from the ingest response so the dashboard can control it remotely.

---

## Installation

### Target Platforms (Phase 1)

| Platform | Delivery | Notes |
|---|---|---|
| Linux (Ubuntu 20.04+, Debian 11+) | npm package + systemd service | Primary target — most MSPs run a small Linux VM or NUC on-site |
| Windows | npm package + Windows Service via `node-windows` | Secondary — some MSPs use a Windows management box |
| Docker | Container image | Optional — for MSPs already running Docker on-site |

macOS is not a target (not a server OS in MSP environments).

### Install Flow

```bash
# On MSP's local machine with LAN access to the controller
npm install -g @runstate/agent
runstate-agent install --token <agent_token> --controller https://192.168.1.1
```

The `install` command:
1. Writes config to `/etc/runstate-agent/config.json` (Linux) or `%ProgramData%\RunState\Agent\config.json` (Windows)
2. Registers as a systemd service (Linux) or Windows Service
3. Performs an immediate first poll to verify connectivity
4. Prints success or a diagnostic error

### Config File

```json
{
  "agentToken": "<token>",
  "controllerUrl": "https://192.168.1.1",
  "controllerUsername": "backup",
  "controllerPasswordEnc": "<AES-256-GCM encrypted, key derived from token>",
  "ingestUrl": "https://ucg-dev-functions.azurewebsites.net/api/agent/ingest",
  "pollIntervalSeconds": 900
}
```

Controller credentials are encrypted at rest using a key derived from the agent token. The agent token itself is the only secret the MSP operator handles.

---

## Onboarding UI Changes

The existing onboarding wizard Step 2 ("Connect your controller") gains a **connection type selector**:

- **Direct** — controller is publicly reachable (public VPS). Existing flow unchanged.
- **Agent** *(new)* — controller is behind NAT. Generates agent token, displays install command.

For agent-type controllers:
1. Dashboard generates an agent token and displays the install command with the token pre-filled
2. Dashboard polls `/api/onboarding/agent-status?controllerId=X` until the agent makes its first ingest call (timeout: 5 minutes)
3. On first ingest, controller status flips to `connected` and the wizard advances to the success screen

The `controllers` table gains two new columns:
- `connection_type TEXT NOT NULL DEFAULT 'cloud'` — `'cloud'` or `'agent'`
- `agent_token_hash TEXT` — SHA-256 of the agent token (token itself is never stored)

---

## Security Model

| Concern | Mitigation |
|---|---|
| Token interception in transit | TLS (HTTPS) on all agent → cloud comms |
| Token at rest on MSP machine | Stored in config file, file permissions `600` (Linux) / ACL (Windows). Token has no value without the matching DB record. |
| Controller credentials at rest | AES-256-GCM encrypted in config, key derived from agent token |
| Token compromise | Per-controller scope — rotate from dashboard, agent picks up new token on next poll |
| Replay attacks | Ingest endpoint is idempotent — duplicate payloads produce duplicate snapshots (no harm, minor waste) |
| Agent submitting data for wrong controller | Token is bound to controller in DB — cannot forge another controller's data |

---

## Update Mechanism

Phase 1: manual. MSP operator runs `npm update -g @runstate/agent` to update. The ingest endpoint returns a `minAgentVersion` field — if the agent is below it, it logs a warning and continues (no forced cutoff in Phase 1).

Phase 2: agent checks for updates on startup and prints a notice. Auto-update is deferred — MSPs are conservative about auto-updating production tooling.

---

## Open Questions (resolve before build)

| # | Question | Impact |
|---|---|---|
| Q1 | npm global install vs. single binary (pkg/nexe/Go)? | Distribution complexity vs. Node.js dependency on MSP machine |
| Q2 | Should the agent support multiple controllers per install (one process, N controllers)? | Scope. Phase 1: one agent per controller is simpler. |
| Q3 | Windows Service registration — `node-windows` or NSSM? | Installer complexity |
| Q4 | What happens when the agent can't reach the cloud? | Buffer locally and retry, or drop and wait for next poll? |
