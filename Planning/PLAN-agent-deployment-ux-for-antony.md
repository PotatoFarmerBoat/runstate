# PLAN — Agent deployment UX for Antony

> **Active 2026-05-18.** Confirmed task list locked via /gw-discuss + /gw-plan. Sprint 7 item 2. Spec proxy: OI-47.

## Objective

Antony can run a single `curl | sudo bash` one-liner, supply his UniFi credentials interactively, and have the RunState agent installed, registered as a systemd service, and connected — without screen-share or CLI expertise.

## Secure-by-design note (confirmed 2026-05-18)

`--password` as a CLI flag lands the UniFi controller password in shell history and `ps aux` output. Tasks 2 and 3 close this: `install.sh` collects password via `/dev/tty` (no-echo, works through a curl pipe), and the Node.js CLI also prompts interactively when the flag is absent. Password never appears on the command line. `--token` is left as a positional flag (generated credential, not a reused password — lower risk, in scope per spec).

## Tasks

- [ ] **Task 1 — Publish runstate-agent-0.1.0.tgz to GitHub Releases**
  - Tag: `agent-v0.1.0`, title RunState Agent v0.1.0
  - Asset: `/home/zac/runstate/runstate-agent-0.1.0.tgz`
  - Must happen **after Task 3** (rebuild + repack produces the final tgz)
  - Command: `gh release create agent-v0.1.0 --title RunState Agent v0.1.0 --notes First agent release for design partner onboarding. runstate-agent-0.1.0.tgz`

- [ ] **Task 2 — Write `scripts/install-agent.sh`** (independent of Task 3)
  - Accepts `--token <TOKEN>` and `--controller <URL>` as named flags
  - Checks Node.js ≥18; if absent, installs via NodeSource LTS setup script
  - Downloads `runstate-agent-0.1.0.tgz` from the GitHub Release asset URL
  - `sudo npm install -g ./runstate-agent-0.1.0.tgz`
  - Prompts for UniFi username and password via `/dev/tty` (no-echo for password; works even when stdin is a pipe)
  - Calls `sudo runstate-agent install --token $TOKEN --controller $CONTROLLER --username $USERNAME --password $PASSWORD`
  - Primary user-facing command:
    ```
    curl -fsSL https://stage.runstate.one/install.sh | sudo bash -s -- --token <TOKEN> --controller <URL>
    ```

- [ ] **Task 3 — Update `runstate-agent install` CLI for interactive prompting** (independent of Task 2)
  - `packages/agent/src/index.ts`: change `--username` and `--password` from `.requiredOption()` to `.option()`
  - Add `promptIfMissing()` helper: readline `question` for username; manual no-echo read via `process.stdin.setRawMode` for password (so it never appears in terminal output)
  - If either absent at runtime, prompt before calling `install()`
  - Rebuild: `npm run build --workspace=packages/agent`
  - Repack: `npm pack --workspace=packages/agent` (new `runstate-agent-0.1.0.tgz` at repo root)

- [ ] **Task 4 — Update `packages/agent/README.md`** (independent)
  - Replace Steps 1–3 manual `.tgz` path with curl-pipe-bash as primary install path
  - Add pre-install section: Create a dedicated UniFi user with Site Admin role (don't use admin credentials)
  - Keep manual `.tgz` path as Advanced / offline install section
  - Update success output block to match interactive flow (no `--password` on the command line)

- [ ] **Task 5 — Host install.sh at stage.runstate.one/install.sh** (depends on Task 2)
  - Copy `scripts/install-agent.sh` to `/home/zac/marketing-site/public/install.sh`
  - Commit + push in `RunState/marketing-site` repo
  - Verify: `curl -fsSL https://stage.runstate.one/install.sh | head -5` returns shebang + opening comment

## Files

| File | Repo | Change |
|---|---|---|
| `packages/agent/src/index.ts` | `RunState/runstate` | `--username`/`--password` → optional; add interactive prompt |
| `packages/agent/README.md` | `RunState/runstate` | curl-pipe-bash primary path; pre-install steps; advanced section |
| `scripts/install-agent.sh` (new) | `RunState/runstate` | curl-pipe-bash installer |
| `public/install.sh` (new) | `RunState/marketing-site` | Copy of install-agent.sh served at stage.runstate.one/install.sh |
| GitHub Release `agent-v0.1.0` | `RunState/runstate` | `.tgz` asset published |

## Order of operations

Tasks 2, 3, and 4 are independent — can be done in any order or in parallel. Task 1 must happen after Task 3 (publish the rebuilt tgz). Task 5 depends on Task 2 (install.sh must exist before it is copied).

## Verification

- **Task 1:** `gh release view agent-v0.1.0 --repo RunState/runstate` shows release; asset download URL resolves
- **Task 2:** `bash -n scripts/install-agent.sh` exits 0; dry-run with no TTY produces usage error (not a crash)
- **Task 3:** `runstate-agent install --token X --controller Y` (no `--username`/`--password`) prompts for username then password with no echo; password does not appear in `ps aux`
- **Task 4:** README primary path is the one-liner; Advanced / offline install section present; pre-install UniFi user steps present
- **Task 5:** `curl -fsSL https://stage.runstate.one/install.sh | head -3` returns the shebang line within 5 seconds

## Deferred

- `--token` interactive prompting — generated credential, lower shell-history risk, out of spec scope
- Windows support (OI-44 — no demand confirmed)
- Docker image (OI-45 — no demand confirmed)
