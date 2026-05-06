# PLAN: Azure Deployment — Dev Environment

> Status: DRAFT — awaiting Zac confirmation before any code is written.
> Created: 2026-05-06

---

## What We Are Building

Get the `configPoller` Azure Function running in Azure (Australia East) with:
- Infrastructure defined as code (Bicep) in `infra/`
- CI/CD via GitHub Actions — every push to `main` runs tests then deploys
- Neon (PostgreSQL) schema migrated and ready
- All secrets in GitHub Secrets → Azure App Settings (never in code)

Service Bus is deferred. No source code changes — only infrastructure and deployment plumbing.

---

## Known Limitation (Dev Only)

The Azure-deployed function will not be able to reach `https://192.168.0.1` (the home lab UDM) — it is a private IP unreachable from Azure. This is expected. The dev deployment proves the infrastructure and CI/CD pipeline work. Testing against the real UDM continues from VM 108 locally (`func start`). Production MSPs will point the function at their publicly-accessible controllers.

---

## Monorepo Deployment Problem and Solution

The repo uses npm workspaces. The `packages/functions` package depends on `@unifi-config-guard/connector`, `diff-engine`, `storage`, and `alerts` via workspace symlinks. Azure Functions zip deployment does not follow symlinks — a naive deploy would break.

**Solution: bundle with esbuild.**
Before deploying, esbuild bundles `packages/functions/src/index.ts` and all its workspace dependencies into a single `dist/index.js`. No symlink issue. Faster Azure cold starts. This adds `esbuild` as a devDependency to `packages/functions` only.

---

## Files That Will Change

| File | Change |
|---|---|
| `infra/main.bicep` | NEW — Storage Account + App Service Plan + Function App |
| `infra/parameters.dev.bicepparam` | NEW — dev environment values (no secrets) |
| `.github/workflows/deploy-functions.yml` | NEW — CI/CD pipeline |
| `packages/functions/package.json` | Add `esbuild` devDependency + `bundle` script |
| `packages/functions/tsconfig.json` | Minor adjustment for esbuild compatibility if needed |

No changes to any source code in `src/`.

---

## Step-by-Step Build Plan

### Step 1 — Neon schema migration
Run `packages/storage/migrate.sql` against the Neon database via `psql` on VM 108.
Verify: tables and seed data visible in Neon console.

### Step 2 — Azure service principal
Create a service principal scoped to the `ucg-dev` resource group:
```
az ad sp create-for-rbac --name "ucg-github-deploy" --role Contributor \
  --scopes /subscriptions/cb0274bf-7967-4b63-934d-e51f0e15ded0/resourceGroups/ucg-dev \
  --sdk-auth
```
Output JSON → saved to GitHub Secrets as `AZURE_CREDENTIALS` (also 1Password → RunState vault).

### Step 3 — GitHub Secrets
Add the following secrets to the GitHub repo (github.com/PotatoFarmerBoat/unifi-config-guard → Settings → Secrets):

| Secret name | Value source |
|---|---|
| `AZURE_CREDENTIALS` | Service principal JSON from Step 2 |
| `PG_CONNECTION_STRING` | Neon connection string (from 1Password) |
| `SLACK_WEBHOOK_URL` | Existing Slack webhook (from 1Password or .env on VM 108) |
| `UNIFI_HOST` | `https://192.168.0.1` |
| `UNIFI_USERNAME` | UDM admin username |
| `UNIFI_PASSWORD` | UDM admin password |
| `UNIFI_SITE` | `default` |

Note: `AZURE_STORAGE_CONNECTION_STRING` is NOT a GitHub Secret — it is wired automatically in Bicep from the storage account key.

### Step 4 — Bicep infrastructure (`infra/main.bicep`)
Defines:
- **Storage Account** — Standard LRS, Australia East. Used for both Function runtime state and blob snapshots.
- **App Service Plan** — Y1 Consumption (serverless), Linux, Australia East.
- **Function App** — Node.js 22, Linux. App Settings wired: storage connection string (auto from Bicep), PG_CONNECTION_STRING, SLACK_WEBHOOK_URL, UNIFI_* vars (all passed as Bicep parameters from GitHub Secrets).

Secrets passed as Bicep parameters — never stored in parameter files or committed to git.

### Step 5 — esbuild bundle script
Add to `packages/functions/package.json`:
```json
"bundle": "esbuild src/index.ts --bundle --platform=node --target=node22 --outfile=dist/bundle.js --external:@azure/functions"
```
`@azure/functions` is marked external — it is provided by the Azure Functions runtime and must not be bundled.

### Step 6 — GitHub Actions workflow (`.github/workflows/deploy-functions.yml`)
Two jobs:

**Job 1: `test`**
- Checkout, Node.js 22, `npm ci`
- Build all packages (`npm run build --workspaces --if-present`)
- Run all tests (`npm test`)

**Job 2: `deploy`** (only runs if `test` passes, only on `main` branch)
- Checkout, Node.js 22, `npm ci`
- Build all packages
- Bundle function: `npm run bundle --workspace=packages/functions`
- Azure login (`azure/login` action with `AZURE_CREDENTIALS`)
- Deploy Bicep: `az deployment group create` with secrets passed as parameters
- Publish function: `func azure functionapp publish <app-name> --javascript`

---

## How We Will Know It Works

1. `az deployment group create` exits 0 — resources visible in Azure Portal under `ucg-dev`
2. GitHub Actions workflow green on first push after setup
3. Function App visible in Azure → Functions → `configPoller` listed
4. Azure Function logs show: connection attempt to UDM fails with network error (expected — private IP) OR "Missing UNIFI_*" if env vars not set correctly
5. Neon console shows all 5 tables created + 3 seed rows
6. Blob container `client-00000000-0000-0000-0000-000000000002` created in Azure Storage

---

## Out of Scope (This Sprint)

- Service Bus (deferred)
- Azure Monitor / Application Insights (wired in host.json already; activation deferred)
- OI-13 Azure subscription hardening (backlog — do before real MSP credentials)
- Dashboard / Next.js (next sprint item)
