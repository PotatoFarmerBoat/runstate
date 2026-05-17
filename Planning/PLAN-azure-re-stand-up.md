# PLAN — Azure re-stand-up + rebrand Phases 2, 3, 4, 6 (Sprint 7 item 1)

> **Active 2026-05-17.** Zac signed off on three locked decisions: (1) Phase 3 (npm rename) executes first; (2) budget threshold $20 AUD/month; (3) Azure subscription renamed `unifi-config-guard` → `RunState` in this plan window. Scope folds Phases 2, 3, 4, 6 of [PLAN-rebrand-rename.md](PLAN-rebrand-rename.md) into the Azure greenfield re-stand-up — Sprint 8 item 3 reduces to **Phase 5 only**.

## Why this scope expansion makes sense
The original PLAN-rebrand-rename.md Phase 2 assumed an *existing* Azure environment that needed blob migration + cutover + decommission. We tore the env down 2026-05-13 — **there's nothing to migrate**. Greenfield. Creating new resources with new names is no harder than creating new resources with old names. Phase 3 (npm scope) is heavier work but pairs naturally because the same packages get built and deployed in this sprint; doing the rename now means CI never builds `@unifi-config-guard/*` artefacts again.

## Objective
Azure dev environment is live in Australia East under **post-rebrand naming** (`rs-dev` RG; `rs-dev-functions`, `rs-dev-dashboard`, `rs-dev-env`). npm packages renamed `@unifi-config-guard/*` → `@runstate/*`. CI/CD workflows reference `rs-dev`. Agent config defaults point to `rs-dev-functions.azurewebsites.net`. Azure subscription renamed to `RunState`. Cost capped via $20 AUD/mo budget alert. Tear-down runbook documented.

## Phases landed by this plan

| Phase | Scope | This plan? |
|---|---|---|
| Phase 1 | GitHub + VM 108 | ✅ Done 2026-05-17 (earlier today) |
| **Phase 2** | Azure resources (`ucg-*` → `rs-*`) | ✅ Folded in |
| **Phase 3** | npm package scope (`@unifi-config-guard/*` → `@runstate/*`) | ✅ Folded in |
| **Phase 4** | CI/CD workflow refs | ✅ Folded in |
| Phase 5 | Broader doc sweep (SOFTWARE.md, OPS.md, SETUP_TASKS.md, scripts/) | Stays in Sprint 8 |
| **Phase 6** | Agent default ingest URL | ✅ Folded in |

## Tasks

### Preflight
- [x] Verify Azure CLI auth on VM 108 (`az account show`)
- [x] Retrieve AZURE_CREDENTIALS service principal app-id (from GitHub Secret or `az ad sp list`)
- [x] Confirm Neon PG DATABASE_URL is still valid (`psql $DATABASE_URL -c '\dt'`)
- [x] **Baseline test run** — `npm test --workspaces` must pass (90 tests). This is the known-good baseline before any rename. If anything's broken now, fix it before renaming so we can attribute future breakage to the rename, not pre-existing rot.

### Phase 3 — npm package scope rename (do first; biggest blast radius)
- [x] Root `package.json`: `"name": "unifi-config-guard"` → `"name": "runstate"`
- [x] Update 7 `packages/*/package.json` names: `@unifi-config-guard/*` → `@runstate/*`
  - `@runstate/alerts`, `@runstate/connector`, `@runstate/dashboard`, `@runstate/diff-engine`, `@runstate/functions`, `@runstate/restore`, `@runstate/storage`
- [x] Search-replace `@unifi-config-guard/` → `@runstate/` across:
  - All `.ts` files in `packages/**/src/` (imports)
  - All `.test.ts` files (vi.mock references)
  - All `package.json` `dependencies` blocks (workspace refs)
- [x] Regenerate package-lock: `rm -rf node_modules package-lock.json && npm install`
- [x] `npm test --workspaces` — all 90 tests must pass (regression check)
- [x] `npm run build --workspaces` — zero compile errors
- [x] `grep -rn "@unifi-config-guard" packages/` returns nothing
- [x] **Single atomic commit:** "refactor: rename @unifi-config-guard/* → @runstate/* across all packages"

### Phase 2 + 4 — Azure resource names + CI/CD refs
- [x] Update `infra/main.bicep` param defaults:
  - `functionAppName: 'ucg-dev-functions'` → `'rs-dev-functions'`
  - `containerAppName: 'ucg-dev-dashboard'` → `'rs-dev-dashboard'`
  - `containerAppsEnvName: 'ucg-dev-env'` → `'rs-dev-env'`
  - Verify Storage Account naming (currently uses unique suffix logic — should still work; Storage Account names are globally unique so we accept whatever name is generated)
- [x] Update `infra/parameters.dev.bicepparam` — set new defaults, clean up stale `unifiSite` param while we're in there
- [x] Update `.github/workflows/deploy-functions.yml`:
  - `--resource-group ucg-dev` → `--resource-group rs-dev`
  - All `ucg-dev-*` resource references → `rs-dev-*`
  - **Re-enable the deploy job:** remove `false && ` from `if:` condition; update comment to "re-enabled 2026-05-17 for Sprint 7 pilot"
- [x] Update `.github/workflows/deploy-dashboard.yml`:
  - Same RG + container app name updates
  - ACR image references `ucg-dev-dashboard` → `rs-dev-dashboard`
  - **Re-enable the deploy job:** same `false && ` removal
- [x] **Single atomic commit:** "rebrand: Azure resource names + CI/CD ucg-* → rs-*"

### Phase 6 — Agent default ingest URL
- [x] Update `packages/agent/src/install.ts` or `config.ts` — wherever the default `ingestUrl` lives: `ucg-dev-functions.azurewebsites.net` → `rs-dev-functions.azurewebsites.net`
- [x] Update `packages/agent/README.md` example output (the install success block referring to ingest URL)
- [x] Update `Technical/AGENT.md` §Config File example
- [x] **Commit:** "rebrand: agent default ingest URL to rs-dev-functions.azurewebsites.net"

### Provision (one-time, AZ CLI)
- [x] `az group create --name rs-dev --location australiaeast`
- [x] Grant SP Contributor role: `az role assignment create --assignee <sp-app-id> --role Contributor --scope /subscriptions/<sub-id>/resourceGroups/rs-dev`
- [x] Azure Cost Management budget: `rs-dev-pilot`, $20 AUD/month, alerts at 50%/80%/100% to `accounts@runstate.one`
- [x] Subscription rename: `az account update --subscription <sub-id> --name "RunState"` (cosmetic, no breakage; verify in portal)

### Deploy
- [x] Push the rebrand commits + any not-yet-pushed work — CI auto-triggers
- [x] `gh run watch` Test and Deploy — Test job passes; Deploy to Azure succeeds (creates Function App, ACR, Container Apps env, Container App with helloworld placeholder under new names)
- [x] `gh run watch` Deploy Dashboard — builds dashboard Docker image, pushes to fresh ACR (likely a name like `rsdev<random>`), updates Container App to real image
- [x] Investigate any first-deploy surprises

### Smoke test
- [x] Function App ingest endpoint: `curl -sI -X POST https://rs-dev-functions.azurewebsites.net/api/agent/ingest` returns **HTTP/2 401** (precisely 401, not anything else)
- [x] Container App dashboard: opened in browser; auth flow completed against Entra External ID; landed directly on `/dashboard` (not `/onboarding` per plan -- Neon DB persisted MSP tenant + user from 2026-05-08, so onboarding gate skipped). 4 Hawthorn St controller + alerts rendered. Verified 2026-05-17.
- [x] Function App logs clean: `az functionapp log tail --name rs-dev-functions --resource-group rs-dev` shows no DB or import errors during a manual smoke request

### Tear-down runbook
- [x] Write `scripts/azure-teardown.sh` — supports `--dry-run`; non-dry mode:
  1. `az group delete --name rs-dev --yes --no-wait`
  2. Re-gates `deploy-functions.yml` + `deploy-dashboard.yml` (re-adds `false && ` to both)
  3. Updates CLAUDE.md "Platform Status" back to "torn down YYYY-MM-DD"
  4. Commits + pushes the re-gating
- [x] Verify `bash -n scripts/azure-teardown.sh` syntax-valid
- [x] Verify `bash scripts/azure-teardown.sh --dry-run` prints commands without executing

### Documentation
- [x] Update CLAUDE.md "Platform Status" — "Azure dev environment **active** for Sprint 7 pilot since 2026-MM-DD; tear-down via `scripts/azure-teardown.sh`"
- [x] Update CLAUDE.md OI-04 (Azure tenant setup): subscription name now "RunState"
- [x] Update [Planning/PLAN-rebrand-rename.md](PLAN-rebrand-rename.md): Phases 2, 3, 4, 6 marked complete with date; D2 (`rs-{env}-{purpose}`), D3 (`RunState` subscription), D5 (`@runstate/` npm scope) resolved
- [x] Update CLAUDE.md Sprint 8 item 3: scope reduced to "Phase 5 only — broader doc sweep (Technical/SOFTWARE.md, Operations/OPS.md, SETUP_TASKS.md, scripts/git-pull-sync.ps1)"
- [x] Add Key Decisions Log entry: scope expansion 2026-05-17 — rebrand Phases 2+3+4+6 folded into Sprint 7 item 1

## Files

| File | Change |
|---|---|
| **Phase 3 — npm scope** | |
| `package.json` (root) | `name: "unifi-config-guard"` → `"runstate"` |
| `packages/*/package.json` (7 files) | Package names + workspace deps `@unifi-config-guard/*` → `@runstate/*` |
| `packages/**/*.ts` (all source + tests) | Imports + vi.mock refs updated |
| `package-lock.json` | Regenerated |
| **Phase 2 + 4 — Azure + CI** | |
| `infra/main.bicep` | Param defaults `ucg-*` → `rs-*` |
| `infra/parameters.dev.bicepparam` | Updated defaults; remove stale `unifiSite` |
| `.github/workflows/deploy-functions.yml` | RG + resource refs; re-enable deploy job |
| `.github/workflows/deploy-dashboard.yml` | RG + ACR image refs; re-enable deploy job |
| **Phase 6 — Agent** | |
| `packages/agent/src/{install,config}.ts` | Default ingestUrl → rs-dev-functions |
| `packages/agent/README.md` | Example output |
| `Technical/AGENT.md` | §Config File example |
| **Tear-down + docs** | |
| `scripts/azure-teardown.sh` | NEW |
| `CLAUDE.md` | Platform Status, OI-04, Sprint 8 item 3, Key Decisions Log |
| `Planning/PLAN-rebrand-rename.md` | Phases 2, 3, 4, 6 marked complete; D2/D3/D5 resolved |

## Verification

### Phase 3 (npm scope)
- `grep -rn "@unifi-config-guard" packages/` returns zero results
- `npm test --workspaces` — 90 tests pass (no regression)
- `npm run build --workspaces` — zero errors
- `cat packages/functions/dist/bundle.js | grep -c '@runstate/'` returns ≥1 (bundled output uses new scope)

### Phase 2 + 4 (Azure + CI)
- `az group show --name rs-dev --query "{name:name, state:properties.provisioningState}" -o tsv` returns `rs-dev Succeeded`
- `az functionapp show --name rs-dev-functions --resource-group rs-dev --query name -o tsv` returns `rs-dev-functions`
- `az containerapp show --name rs-dev-dashboard --resource-group rs-dev --query name -o tsv` returns `rs-dev-dashboard`
- Latest `Test and Deploy` and `Deploy Dashboard` runs both `conclusion=success`
- `grep -rn "ucg-dev\|ucg-" .github/ infra/` returns zero results (in active config — historical mentions in CHANGELOG.md ok)

### Phase 6 (agent)
- `grep -rn "ucg-dev-functions" packages/agent/ Technical/AGENT.md` returns zero results

### Subscription
- `az account show --query name -o tsv` returns `RunState`

### Smoke (Azure)
- `curl -sI -X POST https://rs-dev-functions.azurewebsites.net/api/agent/ingest` returns `HTTP/2 401`
- Dashboard URL renders sign-in page → completes Entra flow → lands on `/onboarding`

### Operational (tear-down + budget)
- Azure Portal → Cost Management → Budgets shows `rs-dev-pilot`, $20 AUD/mo, 3 alert thresholds
- `bash -n scripts/azure-teardown.sh` exits 0
- `bash scripts/azure-teardown.sh --dry-run` prints commands without executing

## Deferred

- **Phase 5** of rebrand plan (broader doc sweep) — stays in Sprint 8 item 3. Files: `Technical/SOFTWARE.md`, `Operations/OPS.md`, `SETUP_TASKS.md`, `scripts/git-pull-sync.ps1`, `Planning/PLAN-azure-deployment.md` (historical, ucg-* refs in tasks). No infrastructure dependency.
- **Custom DNS** for dashboard (e.g. `app.runstate.one`) — auto-generated URLs sufficient for Antony. No new OI; covered by general v2 deferral list.
- **Automated lifecycle** (scheduled tear-down) — first pilot, manual fine.

## Cost

**Pilot week: ~$1–3 AUD total.** ACR Basic prorated for 5–7 days (~$0.16/day = $0.80–$1.10). Function App + Container App scale to zero outside Antony's ingest cadence + Zac's dashboard checks. Blob storage at rest negligible. **Budget alert at $20 AUD/month** as circuit breaker — alerts at 50% ($10), 80% ($16), 100% ($20) so we catch a spike well before it bites. Manual budget delete is redundant with RG delete cascade — not in teardown script.

**After tear-down:** $0/month again. Phase 3 + 6 rename work stays (npm scope + agent defaults), no infrastructure footprint.

## Risks

- **AZURE_CREDENTIALS service principal needs re-granting on rs-dev RG.** When ucg-dev was deleted on 2026-05-13, the SP's role assignment vanished. Preflight covers this. Without it, CI will fail with "No subscriptions found for ***" (same as earlier today).
- **npm scope rename touches every import.** Risk of missed import → test failure. Mitigation: run `npm test --workspaces` after rename. The 90-test suite covers connector, diff-engine, storage, restore, alerts, dashboard. Any miss surfaces immediately.
- **Bicep deploy may produce a Storage Account name different from previous** (was `ucgcxinnkab22zly`). Storage Account names are globally unique. Workflows reference by `az resource list` queries, not hardcoded names. Should self-resolve.
- **Container App initial image is Microsoft's `containerapps-helloworld` placeholder** for first few seconds; deploy-dashboard workflow replaces with real image within ~3 min of deploy completing.
- **Subscription rename is cosmetic** — does not change subscription ID, does not break service principal, does not affect billing. `az account show` will return new name post-rename.

## Sprint 8 item 3 — what's left after this plan completes

Reduced to **Phase 5 only**:
- Search-replace `unifi-config-guard` path references in: `Technical/SOFTWARE.md`, `Operations/OPS.md`, `SETUP_TASKS.md`, `scripts/git-pull-sync.ps1`, `Planning/PLAN-azure-deployment.md` historical content, any other doc with stale path references discovered during sweep.
- Estimated time: ~30 min of careful search-replace + commit.
- No infrastructure or code dependency.

## Locked decisions (2026-05-17)

1. **Order of operations: Phase 3 first.** npm rename has biggest blast radius and best regression test (`npm test --workspaces` covers all 90 tests). Doing it first means the infrastructure deploy then validates the rename — any miss surfaces immediately. Alternative considered: infrastructure first, npm rename later — rejected because Azure resources would be up under new names with old package code, requiring redeploy.

2. **Budget threshold: $20 AUD/month** on `rs-dev` RG. 3–4× expected pilot cost — generous circuit breaker but tight enough to catch a runaway. Alerts at 50% ($10), 80% ($16), 100% ($20) to `accounts@runstate.one`.

3. **Subscription rename in this plan window.** Renames `unifi-config-guard` → `RunState` via `az account update`. Cosmetic only — does not change subscription ID, billing, or service principal scope. Alternative considered: defer to Sprint 8 — rejected because it's free and we're already in the Azure portal doing things; one less cutover later.
