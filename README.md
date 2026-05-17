# RunState

Network configuration management for UniFi networks. Detects every config change, alerts in real time, and lets you restore any previous state.

---

## Installing the RunState Agent

The agent runs on a Linux machine on your local network. It polls your UniFi controller and sends data outbound to RunState — no inbound firewall rules required.

### Before you start

**1. Get your agent token and controller URL from Zac.**

Zac will send you:
- An **agent token** — a long string that authenticates your agent
- Your **controller URL** — usually `https://192.168.1.1` or `https://192.168.0.1` (the local IP of your Dream Machine)

**2. Create a dedicated UniFi read-only account.**

Log into your UniFi controller:
1. Go to **Settings → Admins & Users → Invite Admin**
2. Create a local account (not UniFi SSO) — username something like `runstate`
3. Set **Role: Site Admin**
4. Note the username and password — you'll enter them during installation

> Use a dedicated account, not your personal admin login. The agent only needs read access.

---

### Install

Run this on any Linux machine that can reach your UniFi controller (Ubuntu 20.04+ or Debian 11+):

```bash
curl -fsSL https://stage.runstate.one/install.sh | sudo bash -s -- \
  --token YOUR_TOKEN_HERE \
  --controller https://192.168.1.1
```

Replace:
- `YOUR_TOKEN_HERE` with the token Zac sent you
- `https://192.168.1.1` with your controller's actual local IP

The installer will prompt for your UniFi username and password interactively. The password is not echoed and never saved to your shell history.

**What the installer does:**
1. Installs Node.js if not already present
2. Downloads and installs the RunState agent
3. Prompts for your UniFi credentials
4. Tests the connection to your controller
5. Writes an encrypted config to `/etc/runstate-agent/config.json` (root-only)
6. Registers a systemd service that starts automatically on boot
7. Runs a first poll

**Expected output:**

```
UniFi username: runstate
UniFi password:

==> Installing RunState Agent v0.1.0

==> Node.js v22.x.x ready.
==> Downloading runstate-agent-0.1.0.tgz...
==> Installing agent globally...
==> Configuring agent...
1/4  Verifying controller connection…
     Connected to UniFi controller.
2/4  Writing config to /etc/runstate-agent/config.json…
     Config written (mode 600).
3/4  Registering systemd service…
     Service registered and started.
4/4  Performing first poll…
     First poll complete.

RunState agent installed successfully.
Controller: https://192.168.1.1
Ingest:     https://rs-dev-functions.azurewebsites.net/api/agent/ingest

Check status with: systemctl status runstate-agent
```

---

### Verify it's running

```bash
systemctl status runstate-agent
```

You should see `Active: active (running)`. Tell Zac when you see this — he'll confirm the first snapshot landed in the dashboard.

---

### Check logs

```bash
journalctl -u runstate-agent -f
```

A healthy agent looks like:

```
[runstate-agent] Starting poll loop — interval 900s
[runstate-agent] Poll complete — changeCount: 0
```

It polls every 15 minutes. After the first poll you'll start seeing alerts in the RunState dashboard when your UniFi config changes.

---

### Troubleshooting

**"UniFi login failed: HTTP 400 / 401"**  
Username or password is wrong. Re-run the installer with corrected credentials.

**"connection refused" or can't reach controller**  
The `--controller` URL isn't reachable from this machine. Check the IP — try `curl -k https://192.168.1.1` to test reachability. The machine running the agent must be on the same network as the controller.

**Service shows "failed" in systemctl**  
```bash
journalctl -u runstate-agent --no-pager -n 50
```
The most common cause is a credentials problem — re-run the installer.

**Something else broken?**  
Message Zac with the output of `journalctl -u runstate-agent --no-pager -n 50`.

---

### Uninstalling

```bash
sudo systemctl disable --now runstate-agent
sudo rm /etc/systemd/system/runstate-agent.service
sudo rm -rf /etc/runstate-agent
sudo systemctl daemon-reload
sudo npm uninstall -g @runstate/agent
```

---

## Repository Structure (for developers)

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

## Development Setup

Requirements: Node.js 22, Docker (for Azurite), PostgreSQL client.

```bash
git clone https://github.com/RunState/runstate
cd runstate
npm install
```

Copy `.env.local` into `packages/dashboard/` and `packages/functions/local.settings.json` — ask Zac for values.

```bash
# Run dashboard
npm run dev --workspace=packages/dashboard

# Run Azure Functions locally
cd packages/functions && func start

# Run all tests
npm test --workspaces
```

See `Technical/SOFTWARE.md` for full dev workflow, CI/CD, and deployment.

## Architecture

| Layer | Technology |
|---|---|
| Compute | Azure Functions (Node.js 22) |
| Config storage | Azure Blob Storage |
| Database | PostgreSQL (Neon dev / Azure Flexible Server production) |
| Auth | Microsoft Entra External ID |
| Frontend | Next.js → Azure Container Apps |
| Region | Australia East |
