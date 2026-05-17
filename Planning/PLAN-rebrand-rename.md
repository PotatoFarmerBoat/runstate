# PLAN — Rebrand cleanup: rename GitHub, VM 108, npm packages, Azure resources

> **Trigger:** Platform is in maintenance mode (no live customers, no in-flight deployments) — minimal blast radius for breaking renames. Last chance to do this cheaply before design partner onboarding adds traffic and dependencies.
>
> **Closes:** Scopes 2 and 3 from the rebrand audit on 2026-05-16. Aligns the underlying infrastructure with the "RunState" brand already established in product copy, brand brief, and visual identity.
>
> **Status update 2026-05-17:** **Phase 1 done** (GitHub + VM 108, executed via rename-swap rather than the original "user→org conversion" approach because GitHub removed self-service Transform Account). End-state target org changed from `runstate-one` to `RunState` (the bare brand name). See Key Decisions Log 2026-05-17 in [CLAUDE.md](../CLAUDE.md) for the migration narrative. **Phases 2/3/4/6 done 2026-05-17** (Azure, npm scope, CI/CD, agent config — folded into Sprint 7 item 1; see [PLAN-azure-re-stand-up.md](PLAN-azure-re-stand-up.md)). **Phase 5 remaining** — broader doc sweep, Sprint 8 item 3.

## Objective
Every piece of infrastructure, code, and documentation referencing "UniFi Config Guard" / `unifi-config-guard` / `ucg-*` is renamed to RunState equivalents. The system continues to function end-to-end (poller + dashboard + agent ingest + restore) under the new names, with zero functional regressions.

## Decisions

| # | Decision | Status | Resolved value |
|---|---|---|---|
| D1 | New GitHub repo name (app monorepo) | ✅ Resolved 2026-05-17 | `runstate` (repo now at `github.com/RunState/runstate`) |
| D2 | Azure resource naming convention | ✅ Resolved 2026-05-17 | `rs-{env}-{purpose}` (e.g. `rs-dev-functions`) |
| D3 | Azure subscription display name | ✅ Resolved 2026-05-17 | `RunState` |
| D4 | New VM 108 working path | ✅ Resolved 2026-05-17 | `/home/zac/runstate/` |
| D5 | npm package scope | ✅ Resolved 2026-05-17 | `@runstate/` |

## Sequence

Six phases, executed in order. Phases 1 and 2 can run in parallel; the rest are gated by what came before.

### Phase 1 — GitHub + VM 108 (paired) — ✅ Complete 2026-05-17

Executed via **rename-swap** (GitHub removed self-service "Transform user account into organization" — see Key Decisions Log 2026-05-17 in CLAUDE.md). Final ordering as executed:

1. ✅ Promoted `PotatoFarmerBoat` to Owner of `runstate-one` org (gave the org a non-`RunState` Owner before freeing the `RunState` user name).
2. ✅ Renamed `RunState` user account → `runstate-accounts` (freed the bare `RunState` name).
3. ✅ Renamed `runstate-one` org → `RunState` (claimed the freed name).
4. ✅ Verified Cloudflare Pages survived the org rename — empty test commit `7de24bb` deployed cleanly to `stage.runstate.one` (GitHub integration keyed by repo ID, not URL).
5. ✅ Combined transfer + rename: `PotatoFarmerBoat/unifi-config-guard` → `RunState/runstate` (one GitHub operation).
6. ✅ VM 108: `cd /home/zac && mv unifi-config-guard runstate`.
7. ✅ Updated git remote on VM 108: `git remote set-url origin git@github.com:RunState/runstate.git`. Verified pull works.

> **Other clones:** Zac's laptop (last touched 2026-05-08) — easiest to delete + re-clone if/when reused. OneDrive working copy (Gaming PC) — not a git repo on that machine, but file paths reference the old name in some places (covered in Phase 5 doc sweep).

### Phase 2 — Azure resources — ✅ Complete 2026-05-17 (via Sprint 7 item 1)
1. **Rename subscription:** Azure Portal → `unifi-config-guard` subscription → rename to `{D3}`. Cosmetic; no IDs change; no breakage.
2. **Create new resource group:** `az group create --name {D2}-dev --location australiaeast`
3. **Provision new resources via Bicep** (deploy `infra/main.bicep` against new RG):
   - Function App: `{D2}-dev-functions`
   - App Service Plan: `{D2}-dev-functions-plan`
   - Storage Account: new (names globally unique, immutable — accept generated suffix or use `rsdev{random}`)
4. **Copy Function App settings** from `ucg-dev-functions` to new App: `CREDENTIAL_ENCRYPTION_KEY`, `SLACK_WEBHOOK_URL`, Neon `DATABASE_URL`, all Entra config.
5. **Migrate blob storage:** `az storage blob copy start-batch` from `ucgcxinnkab22zly` to new account. Verify blob count and total size match (within tolerance for any in-flight writes).
6. **Cutover** (after Phase 3 + Phase 4 are done): deploy code to new Function App via CI/CD. Verify endpoints respond at new URL.
7. **Decommission old resources:** `az group delete --name ucg-dev --yes`. Window between cutover and decom should be < 24 hours so we don't pay for both stacks.

### Phase 3 — npm package scope rename — ✅ Complete 2026-05-17 (via Sprint 7 item 1)
1. **Update 8 `packages/*/package.json` names** from `@unifi-config-guard/{name}` to `@runstate/{name}`:
   - `@runstate/alerts`
   - `@runstate/connector`
   - `@runstate/dashboard`
   - `@runstate/diff-engine`
   - `@runstate/functions`
   - `@runstate/restore`
   - `@runstate/storage`
   - Root `package.json` name → `runstate`
2. **Search-replace `@unifi-config-guard/` → `@runstate/`** across:
   - All `*.ts` files (imports) in `packages/**/src/`
   - All `*.test.ts` files (vi.mock references)
   - All `package.json` workspace deps
3. **Regenerate package-lock:** `rm -rf node_modules package-lock.json && npm install`
4. **Test:** `npm run test --workspaces` — all 90 tests must still pass
5. **Build:** `npm run build --workspaces` — no compile errors
6. **Commit + push** as a single atomic commit ("rebrand: rename @unifi-config-guard → @runstate across all packages")

### Phase 4 — CI/CD workflow updates — ✅ Complete 2026-05-17 (via Sprint 7 item 1)
1. **`.github/workflows/deploy-functions.yml`**:
   - `--resource-group ucg-dev` → `--resource-group {D2}-dev`
   - `functionAppName=ucg-dev-functions` → `functionAppName={D2}-dev-functions`
   - `app-name: ucg-dev-functions` → `app-name: {D2}-dev-functions`
2. **`infra/main.bicep`**: update `functionAppName` parameter default to `{D2}-dev-functions`; verify all dependent resources reference the parameter
3. **`infra/parameters.dev.bicepparam`**: update `functionAppName` and any other ucg-* refs
4. **GitHub Secrets**: verify no secrets are renamed; rename if any are tied to old resource names
5. **Trigger CI build** — must succeed and deploy to renamed resources

### Phase 5 — Documentation cleanup
Every doc-level reference. Most discovered in the 2026-05-16 audit (38 files).

| File | Change |
|---|---|
| `CLAUDE.md` | Development Environment table (Code lives at, GitHub remote), OI-04 (subscription rename done), OI-19 (GitHub migration done), Key Decisions Log entry for the rebrand-rename |
| `Technical/SOFTWARE.md` | Repo paths, GitHub URL, Azure resources section (lines 235–242) |
| `Technical/AGENT.md` | Ingest URL example (line 115) — new Function App hostname |
| `Operations/OPS.md` | Infrastructure section, Azure subscription/RG references |
| `Planning/PLAN-azure-deployment.md` | Service principal command, RG references, GitHub secrets section |
| `Planning/PLAN-build-agent-model.md` | Deploy gate hostname |
| `Planning/PLAN-connector-polling-loop.md` | Package name reference |
| `SETUP_TASKS.md` | Repo name, working copy path, SSH key reference, all S-* and M-* tasks referencing old names |
| `CHANGELOG.md` | **New entry** for the rebrand-rename; historical entries above stay as-is |
| `scripts/git-pull-sync.ps1` | Already path-corrected 2026-05-16 — verify still accurate after VM rename |

### Phase 6 — Agent config templates — ✅ Complete 2026-05-17 (via Sprint 7 item 1)
1. **`Technical/AGENT.md` §Authentication / Configuration**: update example `ingestUrl` from `https://ucg-dev-functions.azurewebsites.net/api/agent/ingest` to new hostname
2. **`packages/agent/`**: update default ingest URL in CLI defaults and config template
3. If any agents are deployed in lab environments, regenerate their config or roll the agent token

## Files

### Phase 1 — GitHub + VM 108
| Path | Change |
|---|---|
| `github.com/PotatoFarmerBoat/unifi-config-guard` | Renamed to `runstate-one/{D1}` |
| `/home/zac/unifi-config-guard/` (VM 108) | Renamed to `/home/zac/{D4}/` |
| `/home/zac/{D4}/.git/config` | `[remote "origin"]` URL updated |

### Phase 2 — Azure
| Resource | Change |
|---|---|
| Azure subscription | Renamed `unifi-config-guard` → `{D3}` |
| Resource group `ucg-dev` | Decommissioned after cutover |
| Resource group `{D2}-dev` | New, in Australia East |
| Function App `{D2}-dev-functions` | New under new RG, deployed via Bicep |
| App Service Plan `{D2}-dev-functions-plan` | New under new RG |
| Storage Account (new, name immutable) | Blobs migrated from `ucgcxinnkab22zly` |

### Phase 3 — npm packages
| File pattern | Change |
|---|---|
| `packages/*/package.json` | Name field: `@runstate/{pkg}` |
| `package.json` (root) | Name: `runstate` |
| `packages/**/*.ts` (sources + tests) | Imports + mocks updated to `@runstate/` |
| `package-lock.json` | Regenerated |

### Phase 4 — CI/CD
| File | Change |
|---|---|
| `.github/workflows/deploy-functions.yml` | Resource group, Function App name, app-name |
| `infra/main.bicep` | `functionAppName` default + any hardcoded refs |
| `infra/parameters.dev.bicepparam` | `functionAppName` value |

### Phase 5 — Docs (covered in section above)

### Phase 6 — Agent
| File | Change |
|---|---|
| `Technical/AGENT.md` | `ingestUrl` example |
| `packages/agent/src/{config,defaults}.ts` (or equivalent) | Default ingest URL |

## Cost
**$0 AUD/month additional.** New Azure resources replace old. Storage account migration: free (intra-region copy). Function App Y1 Consumption: pay-per-execution — brief overlap during cutover is negligible (< $1). Net cost change: zero.

## Verification

### Phase 1 done when:
- `git remote -v` on VM 108 shows `origin git@github.com:runstate-one/{D1}.git`
- `git pull origin main` succeeds
- `cd /home/zac/{D4}` lands in the renamed directory
- VSCode SSH session opens the renamed folder; existing dev tools work

### Phase 2 done when:
- Azure Portal shows subscription named `{D3}`
- `{D2}-dev` resource group visible in Australia East
- `curl https://{D2}-dev-functions.azurewebsites.net/api/health` (or equivalent) returns 200
- Blob count in new storage account ≥ blob count in old (after migration completes)
- `az group show --name ucg-dev` returns 404 after decommission

### Phase 3 done when:
- `grep -rn "@unifi-config-guard" packages/` returns nothing
- `npm run test --workspaces` — all 90 tests green
- `npm run build --workspaces` — zero errors

### Phase 4 done when:
- GitHub Actions deploy workflow green on new resource names
- Deployed Function App responds at new URL with new code (verified via `/api/health` or equivalent)

### Phase 5 done when:
- `grep -rn "unifi-config-guard" .` returns only historical CHANGELOG entries (and the `CHANGELOG.md` "(formerly)" notes — intentional)
- `grep -rn "ucg-" .` returns only historical CHANGELOG entries
- `CLAUDE.md` Development Environment + OI-04 + OI-19 updated; Key Decisions Log has a new dated entry for the rebrand-rename

### Phase 6 done when:
- `Technical/AGENT.md` example shows new ingest URL
- `packages/agent/` defaults emit new URL on `runstate-agent install --help`
- If any agent is running in a lab, regenerate token + reinstall — verify it ingests against the new endpoint

## Rollback
Each phase is reversible while the old resources still exist:

| Phase | Rollback |
|---|---|
| Phase 1 | Rename GitHub repo back; `mv` VM 108 path back; `git remote set-url origin` to old |
| Phase 2 | Old RG exists until cutover step 7 — point CI back at old resources; redeploy |
| Phase 3 | `git revert` the package rename commit |
| Phase 4 | `git revert` CI/CD changes |
| Phase 5 | `git revert` doc commits |
| Phase 6 | `git revert` agent config commit |

**Risk concentration:** between Phase 2 step 6 (cutover) and step 7 (decom), the system runs on NEW resources but OLD ones still exist for fallback. Keep this window < 24 hours so we're not paying for both stacks.

## Deferred
- Migration to dedicated `runstate.one` M365 tenancy — **OI-17**, separate workstream, not gated by this plan
- Marketing site infrastructure — covered by `Planning/PLAN-marketing-site-v1.md` (separate repo, separate SWA stack — already aligned with post-rebrand naming convention)
- Trade mark filings — **OI-37**, separate legal workstream
