# RunState Agent — Installation Guide

The RunState agent is a lightweight process you install on your local network. It polls your UniFi controller locally and sends data outbound to RunState cloud — no inbound firewall rules required on your network.

Use this path when your controller is a **Dream Machine, UDM-Pro, or any controller on a private IP** with no public URL.

---

## Prerequisites

- A Linux machine with network access to your UniFi controller (Ubuntu 20.04+ or Debian 11+ recommended)
- Node.js 18 or later
- `systemd` (standard on Ubuntu/Debian)
- Root or sudo access

**Installing Node.js:**
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version   # should print v18.x or higher
```

---

## Step 1 — Get your install package and token from RunState

RunState will provide you with:
- A `.tgz` install package (e.g. `runstate-agent-0.1.0.tgz`)
- An agent token, generated specifically for your controller — **shown once only**

> **Note:** Once the agent is available on the public npm registry, Step 2 will simplify to a single `npm install -g @runstate/agent` command. For now, install from the provided `.tgz` file.

---

## Step 2 — Install the agent

Copy the `.tgz` file to your local machine, then run:

```bash
sudo npm install -g ./runstate-agent-0.1.0.tgz
```

Verify the install worked:
```bash
runstate-agent --version
```

---

## Step 3 — Run the install command

```bash
sudo runstate-agent install \
  --token <your-token-from-runstate> \
  --controller https://192.168.1.1 \
  --username <unifi-username> \
  --password <unifi-password>
```

Replace `192.168.1.1` with your controller's actual local IP or hostname, and use your UniFi controller login credentials.

The install command will:
1. Connect to your UniFi controller and verify credentials
2. Write an encrypted config file to `/etc/runstate-agent/config.json` (readable by root only)
3. Register a systemd service that starts automatically on boot
4. Perform an initial poll and send your first snapshot to RunState

A successful install looks like:
```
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
Ingest:     https://ucg-dev-functions.azurewebsites.net/api/agent/ingest  ← offline until Azure redeployed

Check status with: systemctl status runstate-agent
```

---

## Step 4 — Verify it's running

```bash
systemctl status runstate-agent
```

You should see `Active: active (running)`. The RunState dashboard will show the controller as connected within 30 seconds of the first poll completing.

---

## Checking logs

```bash
journalctl -u runstate-agent -f
```

The agent logs each poll cycle and any errors. A healthy agent looks like:
```
[runstate-agent] Starting poll loop — interval 900s
[runstate-agent] Poll complete — changeCount: 0
```

---

## Troubleshooting

**"UniFi login failed: HTTP 400 / 401"**
Check your username and password. The account needs at least read-only access to the controller.

**"UniFi login failed: HTTP 500 / connection refused"**
The `--controller` URL can't be reached from this machine. Check the IP and confirm the machine is on the same network as the controller. Try `curl -k https://192.168.1.1` to test connectivity.

**Service shows "failed" in systemctl**
Run `journalctl -u runstate-agent --no-pager -n 50` to see the full error. The most common cause is a credentials problem — re-run the install command with corrected credentials.

**Token already used / invalid token**
Each token is permanent for polling once installed. If you see a 401 error in logs after a previously working install, contact RunState — the token may need rotation.

---

## Security notes

- Your controller credentials are encrypted at rest using AES-256-GCM. The encryption key is derived from your agent token — the token is the only secret you handle.
- The config file at `/etc/runstate-agent/config.json` is readable by root only (mode 600).
- The agent only makes outbound HTTPS connections. No inbound ports are opened on your network.
- Each agent token is scoped to a single controller — compromising one token affects only that controller's data.

---

## Uninstalling

```bash
sudo systemctl disable --now runstate-agent
sudo rm /etc/systemd/system/runstate-agent.service
sudo rm -rf /etc/runstate-agent
sudo systemctl daemon-reload
sudo npm uninstall -g @runstate/agent
```

---

## Updating

When RunState provides a new version:
```bash
sudo npm install -g ./runstate-agent-<new-version>.tgz
sudo systemctl restart runstate-agent
```

---

## What gets polled

The agent polls these UniFi configuration endpoints every 15 minutes:

| Endpoint | What it covers |
|---|---|
| Firewall rules | All LAN/WAN firewall rules |
| Network configuration | VLANs, DHCP, routing |
| Wireless networks | SSIDs, security settings |
| Port forwarding | NAT rules |
| Static routes | Custom routing entries |
| Switch port profiles | Port configurations |
| SMTP settings | Email relay configuration |
| Device status | Connected device inventory |

All data is sent to RunState cloud where diffs, alerts, and snapshots are processed. The agent does not compute diffs or store data locally.
