# RunState

Network configuration management for MSPs running UniFi infrastructure.

**Config Alert** detects configuration changes across managed controllers and alerts in real time (Slack, email) with human-readable diffs and compliance evidence.

**Config Recover** versions complete configuration history and enables rapid restore to any previous state.

> Design partner access: [app.runstate.one](https://ucg-dev-dashboard.gentlebush-a36b3acd.australiaeast.azurecontainerapps.io) — invite only.

---

## Repository Structure

```
packages/
  agent/        @runstate/agent — local polling agent for NAT-constrained controllers
  alerts/       Slack alert dispatch
  connector/    UniFi API client (cookie auth, 8 endpoints)
  dashboard/    Next.js web application (Azure Container Apps)
  diff-engine/  Raw and semantic diff engine
  functions/    Azure Functions (configPoller, agentIngest, restorePreview, restoreApply)
  restore/      Restore preview and apply engine
  storage/      PostgreSQL + Azure Blob Storage helpers

infra/          Azure Bicep infrastructure
Planning/       Sprint plans and decisions
Technical/      Module specs (API, alerts, backup, compliance)
```

---

## Agent Install Guide

MSPs whose controllers are behind NAT (Dream Machine, UDM-Pro) use the RunState agent — a lightweight process installed on the local network that polls the controller and ships data outbound to RunState cloud. No inbound firewall rules required.

**[→ Agent installation guide](packages/agent/README.md)**

---

## Development Setup

Requirements: Node.js 22, Docker (for Azurite), PostgreSQL client.

```bash
git clone https://github.com/PotatoFarmerBoat/unifi-config-guard
cd unifi-config-guard
npm install
```

Copy `.env.local` into `packages/dashboard/` and `packages/functions/local.settings.json` — ask Zac for values.

```bash
# Run dashboard locally (SSH tunnel required for Entra redirect)
npm run dev --workspace=packages/dashboard

# Run Azure Functions locally
cd packages/functions && func start
```

See `Technical/SOFTWARE.md` for full dev workflow, CI/CD, and deployment.

---

## Architecture

| Layer | Technology |
|---|---|
| Compute | Azure Functions (Node.js 22) |
| Config storage | Azure Blob Storage |
| Database | PostgreSQL (Neon dev / Azure Flexible Server production) |
| Auth | Microsoft Entra External ID |
| Frontend | Next.js → Azure Container Apps |
| Region | Australia East |
