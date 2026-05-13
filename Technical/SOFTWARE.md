# Technical/SOFTWARE.md — Software Development Framework

> Read this before writing any code.
> Status: Active
> Last updated: 2026-05-08

---

## Why This Document Exists

Zac has no software development background. This document is the substitute for an experienced engineering lead. It defines how the codebase is built, tested, and deployed — and how Claude Code should behave as the primary builder. When in doubt, follow this document rather than doing what seems fastest.

---

## Platform Design Principles

These principles govern every technical decision. Features will change with customer feedback. The principles do not.

**Build the skeleton, not the body.**
The data model, storage format, and architectural boundaries are designed to carry future capabilities — even when those capabilities aren't being built yet. A field captured today costs almost nothing. A schema migration on a table with millions of rows costs a sprint. When in doubt, capture more structured data than the current feature needs.

**No dead ends.**
Every architectural decision must leave the door open for the next version. Self-describing snapshots enable cross-controller restore. Structured change event fields enable search. The dual-layer tenancy model enables per-client compliance reporting. None of these are built in Phase 1 — but nothing in Phase 1 blocks them.

**Simplicity in implementation, completeness in data.**
Keep the code simple and the data rich. Don't build complex processing logic speculatively — but do store the data that complex processing will eventually need. The diff engine doesn't need to generate AI-assisted queries in Phase 1, but `semantic_description`, `object_name`, and `changed_fields` must be stored from day one.

**Every layer is independently replaceable.**
The connector, diff engine, storage layer, alert dispatcher, and frontend are separate packages with defined interfaces. Any one of them can be replaced or upgraded without touching the others. This is how the platform survives its own success — when volume requires a different storage backend, or a new vendor requires a different connector, the rest of the platform is untouched.

**Compliance is a first-class design constraint, not a later concern.**
Immutability, audit logging, data sovereignty, and tenant isolation are built into the architecture from day one. Adding compliance features to a non-compliant architecture is a rewrite. Adding compliance evidence generation to a compliant architecture is a dashboard feature.

---

## Repository Structure

```
unifi-config-guard/
├── packages/
│   ├── connector/          ← UniFi API: auth, polling, config fetch  ✅ BUILT
│   ├── diff-engine/        ← JSON diff + semantic layer (human-readable)  ✅ BUILT
│   ├── alerts/             ← Slack dispatch (email/Teams/PagerDuty Phase 2+)  ✅ BUILT
│   ├── storage/            ← Azure Blob snapshots + PostgreSQL  ✅ BUILT
│   ├── functions/          ← Azure Functions host (configPoller timer)  ✅ BUILT
│   └── dashboard/          ← Next.js 14 frontend (Entra External ID auth)  ✅ BUILT
├── infra/                  ← Azure Bicep infrastructure-as-code  ✅ BUILT
├── .github/workflows/      ← CI/CD pipelines  ✅ BUILT
├── .env.example            ← Template — never commit .env
└── package.json            ← Monorepo root (npm workspaces)
```

---

## Technology Stack

| Concern | Choice | Reason |
|---|---|---|
| Language | TypeScript (strict) | Claude Code strength; Azure Functions native |
| Runtime | Node.js 22 | Azure Functions host; used in dev (VM 108) and production |
| Monorepo | npm workspaces | Simple; no extra tooling needed |
| Testing | Vitest | Fast; TypeScript-native; minimal config |
| API mocking | msw (Mock Service Worker) | Mock UniFi API in tests without hitting real device |
| Linting | ESLint + Prettier | Enforce consistent style automatically |
| HTTP client | native fetch (Node 20+) | No extra dependencies |
| Logging | pino | Structured JSON logs; Azure Application Insights compatible |
| Validation | zod | Runtime type safety at API boundaries |
| Observability | Azure Monitor + Application Insights | Tamper-evident audit logging; compliance evidence backbone; native Azure Functions integration. Required for SOC2, IRAP, ISO 27001. |
| Frontend | Next.js 14+ | App Router; Azure Static Web Apps compatible |

---

## Where Files Live

| Location | Role |
|---|---|
| VM 108 (`~/unifi-config-guard/`) | Primary dev node — all code is written, tested, and committed here |
| GitHub (`PotatoFarmerBoat/unifi-config-guard`) | Source of truth. Read docs here: github.com/PotatoFarmerBoat/unifi-config-guard |
| OneDrive (`c:/Users/User/OneDrive - Simandl/UniFi Config Guard`) | Office files only (pitch decks, financial model, prospect tracker). Not a git repo. |

**Reading docs between sessions:** use the GitHub web UI. Markdown renders natively — CLAUDE.md, Technical/*.md, and Planning/*.md all display correctly in the browser. GitHub is always current; OneDrive is not a git clone and will not receive code updates.

**Never commit directly from OneDrive.** All writes go through VM 108.

---

## Development Workflow

**Zac has no Git experience. Claude Code must explain every Git operation before running it.**

### Starting a session
```bash
ssh zac@192.168.10.108
cd ~/unifi-config-guard
git status
git log --oneline -5
git checkout main && git pull origin main
```

### Working on a feature
```bash
git checkout -b feature/unifi-cookie-auth
# ... make changes ...
git status && git diff
git add [files]
git commit -m "feat: add cookie authentication for UDM"
git push origin feature/unifi-cookie-auth
```

### Commit message format — always use this
```
type: short description

Types: feat | fix | test | docs | refactor | chore
```

---

## Testing Rules

**Every function must have a test. Tests are written at the same time as the code, not after.**

```bash
npm test                                    # all tests
npm test --workspace=packages/connector     # one package
npm run test:coverage                       # with coverage report
```

**Coverage targets:**
- connector: 80% minimum
- diff-engine: 85% minimum (core logic)
- storage: 70% minimum

**Never hit the real UDM in automated tests.** Use msw to mock HTTP calls.

### Test structure
```typescript
describe('UniFi cookie authentication', () => {
  it('returns a session cookie when credentials are valid', async () => {
    // arrange → act → assert
  });
  it('throws AuthError when credentials are wrong', async () => { ... });
});
```

---

## Environment Variables

**packages/functions — `local.settings.json` (never commit)**
```bash
UNIFI_HOST=https://192.168.0.1
UNIFI_USERNAME=backup
UNIFI_SITE=default
UNIFI_PASSWORD=...
NODE_TLS_REJECT_UNAUTHORIZED=0
AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true
PG_CONNECTION_STRING=postgresql://...neon.tech/neondb?sslmode=require
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
```

**packages/dashboard — `.env.local` (never commit)**
```bash
AZURE_AD_TENANT_ID=...
AZURE_AD_CLIENT_ID=...
AZURE_AD_CLIENT_SECRET=...
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=...
```

All secrets in 1Password RunState vault. Key Vault deferred until first design partner credentials enter the environment (OI-13).

---

## Code Quality Non-Negotiables

- TypeScript strict mode always on
- No `any` types
- All functions have explicit return types
- No `console.log` in production — use structured logger
- No silent error swallowing
- No credentials in code

---

## Package Build Order

Build in this sequence. Each package must have working tests before moving to the next.

1. **connector** — authenticate + fetch config ✅ Complete — 18 tests, live-verified 8/8 endpoints
2. **diff-engine** — compare snapshots, produce diffs ✅ Complete — 45 tests (raw + semantic)
3. **storage** — write to Blob, metadata to PostgreSQL ✅ Complete — 10 integration tests
4. **alerts** — Slack dispatch on diff detected ✅ Complete — end-to-end verified
5. **functions** — Azure Functions host (configPoller) ✅ Complete — deployed to Azure AUS East
6. **dashboard** — Next.js frontend with Entra External ID auth ✅ Complete — sign-in verified

**All Phase 1 packages built. Onboarding flow complete (Phase 2 Sprint 2). Phase 2 Sprint 3 in progress — restore engine wiring + design partner qualification.**

---

## Azure Deployment Pipeline

```
Local (VM 108) → git push → GitHub Actions → tests → deploy to Azure (dev)
```

**Implemented 2026-05-06.** Workflow: `.github/workflows/deploy-functions.yml`

### Test job
- Runs on every push and PR to `main`
- Services: `postgres:16` (matches test connection string `ucg:ucg_dev_password@localhost:5432/ucg_dev`)
- Azurite installed from npm with `--skipApiVersionCheck` (Docker image API version lags SDK)
- Runs `migrate.sql` against test postgres before tests
- Builds all packages in dependency order, then runs full test suite

### Deploy job (main branch pushes only)
- Builds all packages, bundles with esbuild into `dist/bundle.js`
- Authenticates to Azure via service principal (`AZURE_CREDENTIALS` GitHub Secret)
- Deploys Bicep template (`infra/main.bicep`) — idempotent, safe to re-run
- Publishes function bundle via `Azure/functions-action`

### Azure resources (ucg-dev resource group, Australia East)
| Resource | Name | Type |
|---|---|---|
| Storage Account | ucgcxinnkab22zly | Standard LRS |
| App Service Plan | ucg-dev-functions-plan | Y1 Consumption (Linux) |
| Function App | ucg-dev-functions | Node.js 22 |

**Function App URL:** ucg-dev-functions.azurewebsites.net

> **Status: OFFLINE** — Azure dev environment torn down 2026-05-13 to eliminate running costs. No active design partners. Rebuild: push any commit to main branch — GitHub Actions redeploys full stack (Bicep infra + Functions + dashboard) in ~5 minutes.

### Secrets
All secrets in GitHub Secrets → Azure App Settings. Never in code or parameter files.
Storage connection string is wired automatically from Bicep (`listKeys()`).
Key Vault deferred until first design partner credentials enter the environment (OI-13).

---

## Dashboard Deployment (Azure Container Apps)

The Next.js dashboard is deployed as a Docker container to Azure Container Apps with
scale-to-zero. Cost is ~$0 at design partner volume (pay per request, not per hour).
Minimum instances can be temporarily set to 1 (~$1.50 AUD/day) for demos.

SWA was evaluated and rejected — managed Next.js functions timed out on warm up
consistently regardless of configuration. Container Apps runs `next start` directly
with full control over the Node.js runtime.

### Resources

| Resource | Name | Type | Cost |
|---|---|---|---|
| Container Registry | `ucgacr<hash>` | ACR Basic | ~$8 AUD/month |
| Container Apps Environment | `ucg-dev-env` | Managed | $0 (shared) |
| Container App | `ucg-dev-dashboard` | Container App | ~$0 (scale to zero) |

All provisioned via `infra/main.bicep`. ACR admin user enabled for registry auth.

**Production URL format:** `https://ucg-dev-dashboard.<env-domain>.australiaeast.azurecontainerapps.io`
URL is stable after first deployment — does not change between redeployments.

> **Status: OFFLINE** — torn down 2026-05-13. See Functions section above.

### Next.js configuration

`packages/dashboard/next.config.js` uses `output: 'standalone'`. This produces a
self-contained Node.js server in `.next/standalone/` that includes all dependencies.
No `npm install` required at runtime — the container is fully self-contained.

### Dockerfile

`packages/dashboard/Dockerfile` copies the standalone build output and runs `node packages/dashboard/server.js`.
Build context is `.` (repo root) — the Dockerfile COPYs from `packages/dashboard/.next/standalone/`
which is relative to the repo root. The CI runs `next build` first, then `docker build`.
The Next.js standalone output mirrors the monorepo directory structure, so the server entry point
is at `packages/dashboard/server.js` inside the container, not at the root.

### GitHub Actions workflow

`.github/workflows/deploy-dashboard.yml` — triggers via `workflow_run` after
"Test and Deploy" succeeds on main:

1. Build workspace deps + dashboard (`next build` with `output: standalone`)
2. Login to ACR using admin credentials from Bicep outputs
3. `docker build` → `docker push` with commit SHA tag + `latest`
4. `az containerapp update` to deploy the new image

### Environment variables

Set as Container App secrets and env vars in Bicep. Never hardcoded.

| Variable | Source | Notes |
|---|---|---|
| `NEXTAUTH_URL` | Computed in Bicep | `https://<appname>.<envDomain>` — derived at deploy time |
| `NEXTAUTH_SECRET` | Bicep param → secret | Random 32-byte hex string |
| `AZURE_AD_TENANT_ID` | Bicep param | Entra External ID tenant |
| `AZURE_AD_CLIENT_ID` | Bicep param | RunState Dashboard app registration |
| `AZURE_AD_CLIENT_SECRET` | Bicep param → secret | Rotates — update 1Password and GitHub Secret together |
| `DATABASE_URL` | Bicep param → secret | Neon connection string (design partner phase) |
| `CREDENTIAL_ENCRYPTION_KEY` | Bicep param → secret | Shared AES-256-GCM key with Functions |
| `AZURE_STORAGE_CONNECTION_STRING` | Derived from storage account | Same account as Functions |
| `NODE_TLS_REJECT_UNAUTHORIZED` | Hardcoded `0` | Self-signed cert support — remove at mTLS/cert pinning |
| `PORT` | Hardcoded `3000` | Next.js standalone server port |
| `HOSTNAME` | Hardcoded `0.0.0.0` | Required for container networking |

### Entra External ID redirect URI

Register after first deployment:
Azure Portal → Entra External ID → App registrations → RunState Dashboard →
Authentication → Web → Redirect URIs → Add `https://<container-app-url>/api/auth/callback/azure-ad`

### Scaling

| Setting | Value | Notes |
|---|---|---|
| Min replicas | 0 | Scale to zero when idle |
| Max replicas | 1 | Single instance sufficient for design partner phase |
| CPU | 0.25 vCPU | Adequate for Next.js SSR at low concurrency |
| Memory | 0.5 GiB | Adequate for design partner phase |

To warm up for a demo: `az containerapp update --name ucg-dev-dashboard --resource-group ucg-dev --min-replicas 1`
To release after: `az containerapp update --name ucg-dev-dashboard --resource-group ucg-dev --min-replicas 0`

### Smoke test checklist (required before marking complete)

1. Navigate to production Container App URL — app loads (allow 5 sec cold start)
2. Sign in with `zachary@simandl.com.au` — MFA prompt appears, auth succeeds
3. Dashboard renders — controller visible, alerts panel loads
4. "Restore to before" button opens modal (if alerts exist)
5. Onboarding flow reachable at `/onboarding` for a new account

### Known limitations (design partner phase)

- Scale-to-zero causes 2-5 second cold start — warm up before demos (see Scaling above)
- `NODE_TLS_REJECT_UNAUTHORIZED=0` is a temporary measure for self-signed certs
- Neon PostgreSQL (AWS US East 1) is not data-residency compliant — acceptable until first compliance-sensitive customer (see CLAUDE.md OI-18)

---

## Session Protocol

### Start
1. `git status` — see what's in progress
2. Read CLAUDE.md — what's the sprint task?
3. Read relevant Technical/ doc
4. Tell Zac what you plan to do

### End
1. `npm test` — full suite
2. Commit everything with proper messages
3. Update CLAUDE.md sprint progress
4. Write CHANGELOG.md entry
5. Tell Zac what was built and what's next
