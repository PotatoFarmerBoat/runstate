# Pre-Code Setup Tasks

> Tasks to complete before writing application code.
> Goal: get the development environment working on all devices, to Zac's abilities and constraints.
> Update this file as tasks are completed or added.

---

## Status Legend
- ✅ Done
- 🔄 In progress
- ⬜ Not started

---

## Source Control

| # | Task | Status | Notes |
|---|---|---|---|
| S-01 | Install GitHub CLI (`gh`) on Gaming PC | ✅ Done | v2.92.0 installed via winget |
| S-02 | Authenticate `gh` CLI with PotatoFarmerBoat account | ✅ Done | |
| S-03 | Create private GitHub repo `unifi-config-guard` | ✅ Done | github.com/PotatoFarmerBoat/unifi-config-guard |
| S-04 | Initialise git in project folder, initial commit, push to GitHub | ✅ Done | All strategy docs committed to `main` |
| S-05 | Clone repo onto VM 108 (`~/unifi-config-guard`) | ✅ Done | VM 108 is the active working copy |
| S-06 | SSH key for VM 108 → GitHub registered | ✅ Done | Key: `unifi-config-guard-vm108` (ed25519) |

---

## VM 108 (Dev Node)

| # | Task | Status | Notes |
|---|---|---|---|
| V-01 | Rename VM 108 from `admin` to `dev` in Proxmox | ✅ Done | |
| V-02 | Change hostname inside VM to `dev` | ✅ Done | `hostnamectl` + cloud-init template updated |
| V-03 | Update home lab CLAUDE.md and Config Guard CLAUDE.md | ✅ Done | Both docs reflect new name |
| V-04 | Install Node.js 20 LTS on VM 108 | ✅ Done | v20.20.2 — already installed |
| V-05 | Install npm and verify monorepo tooling works | ✅ Done | npm 10.8.2 — packages/ monorepo structure confirmed |

---

## Multi-Device Access

| # | Task | Status | Notes |
|---|---|---|---|
| M-01 | Gaming PC → VM 108 SSH working | ✅ Done | Already configured via VSCode |
| M-02 | Install VSCode on personal laptop | ⬜ Not started | |
| M-03 | Install Claude Code extension on personal laptop | ⬜ Not started | |
| M-04 | Configure SSH on personal laptop → VM 108 | ⬜ Not started | Copy or generate SSH key, add to VM 108 `~/.ssh/authorized_keys` |
| M-05 | Open `~/unifi-config-guard` via VSCode Remote SSH on laptop | ⬜ Not started | Verify same working copy accessible from both devices |
| M-06 | Test round-trip: edit on laptop → commit → push → pull on Gaming PC | ⬜ Not started | Confirms multi-device workflow is clean |

---

## Session Protocol

| # | Task | Status | Notes |
|---|---|---|---|
| P-01 | Update CLAUDE.md session end protocol to commit + push to GitHub | ✅ Done | Steps 5–6 added: git add -A && git commit, then git push origin main |
| P-02 | Confirm Claude Code working directory points to VM 108 clone | ⬜ Not started | VSCode SSH workspace should open `~/unifi-config-guard` not OneDrive folder |

---

## Notes

- **Active working copy:** `zac@192.168.10.108:~/unifi-config-guard`
- **GitHub remote:** `git@github.com:PotatoFarmerBoat/unifi-config-guard.git`
- **OneDrive folder** (`C:\Users\User\OneDrive - Simandl\UniFi Config Guard\`) — initial source only. Do not use for active editing going forward.
- All future sessions should open via VSCode SSH → VM 108 → `~/unifi-config-guard`
