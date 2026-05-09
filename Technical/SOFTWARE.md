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

### Secrets
All secrets in GitHub Secrets → Azure App Settings. Never in code or parameter files.
Storage connection string is wired automatically from Bicep (`listKeys()`).
Key Vault deferred until first design partner credentials enter the environment (OI-13).

---

## Dashboard Deployment (Azure Static Web Apps)

The Next.js dashboard is deployed to Azure Static Web Apps (SWA) Free tier ($0/month).
SWA natively supports Next.js App Router with SSR and API routes via managed Functions.
Deployment is triggered automatically on every push to `main` via GitHub Actions,
separate from the Functions deployment workflow.

### Resource

| Resource | Name | Type | Cost |
|---|---|---|---|
| Static Web App | ucg-dev-dashboard | SWA Free tier | $0/month |

Provisioned via `infra/main.bicep` alongside existing resources. SWA generates a
deployment token at creation time — stored as `AZURE_STATIC_WEB_APPS_API_TOKEN`
GitHub Secret.

**Production URL format:** `https://<auto-generated-name>.azurestaticapps.net`
Register this URL as a redirect URI in the Entra External ID app registration
(Web platform) before smoke-testing sign-in.

### GitHub Actions workflow

Separate workflow file: `.github/workflows/deploy-dashboard.yml`

- Triggers on push to `main` (same as Functions workflow)
- Uses `Azure/static-web-apps-deploy@v1` action
- App location: `packages/dashboard`
- Output location: `.next` (Next.js build output)
- Does NOT run the test suite — test suite runs in `deploy-functions.yml`

### Environment variables

All dashboard secrets are set as SWA Application Settings in Bicep or via the workflow.
Never hardcoded. Mirrors `.env.local` used in local dev.

| Variable | Source | Notes |
|---|---|---|
| `AZURE_AD_TENANT_ID` | GitHub Secret | Entra External ID tenant |
| `AZURE_AD_CLIENT_ID` | GitHub Secret | RunState Dashboard app registration |
| `AZURE_AD_CLIENT_SECRET` | GitHub Secret | Rotates — update 1Password and GitHub Secret together |
| `DATABASE_URL` | GitHub Secret | Neon connection string (design partner phase) |
| `NEXTAUTH_URL` | Set to production SWA URL | Must match registered redirect URI exactly |
| `NEXTAUTH_SECRET` | GitHub Secret | Random 32-byte hex string |
| `CREDENTIAL_ENCRYPTION_KEY` | GitHub Secret | Same key as Functions — shared AES-256-GCM key |
| `AZURE_STORAGE_CONNECTION_STRING` | GitHub Secret | Production blob storage connection string |
| `NODE_TLS_REJECT_UNAUTHORIZED` | Set to `0` | Required for design partner phase — controllers may have self-signed certs. Remove when mTLS or cert pinning is implemented. |

### Entra External ID redirect URI

After first deployment, register the production SWA URL in Azure:
Azure Portal → Entra External ID → App registrations → RunState Dashboard →
Authentication → Web → Redirect URIs → Add `https://<swa-url>/api/auth/callback/azure-ad`

### Smoke test checklist (required before marking complete)

1. Navigate to production SWA URL — app loads
2. Sign in with `zachary@simandl.com.au` — MFA prompt appears, auth succeeds
3. Dashboard renders — controller visible, alerts panel loads
4. "Restore to before" button opens modal (if alerts exist)
5. Onboarding flow reachable at `/onboarding` for a new account

### Known limitations (design partner phase)

- Free tier has no SLA — acceptable for design partners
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
