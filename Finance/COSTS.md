# Finance/COSTS.md — RunState Cost Register

> Authoritative register of every recurring cost in the RunState platform.
> Updated at the end of every session where a new billable resource is introduced.
> All figures in AUD unless noted. Exchange rate assumption: 1 USD = 1.55 AUD.
> Last updated: 2026-05-16 (marketing-site v1 stack added: Cloudflare Pages + Web3Forms — both $0)

---

## How to Read This File

**Dev scale** = current state: 1 controller (home lab UDM), no real MSP traffic.
**Target scale** = illustrative production volume used for COGS modelling.

Every entry answers three questions:
1. What does it cost right now?
2. What does it cost at target MSP scale?
3. What drives the cost (the variable that makes it grow)?

---

## Current Infrastructure — Dev Environment

> ⚠️ Dev environment is on simandl.com.au Azure subscription. Migration to runstate.one subscription is pending (decision 2026-05-07).

| Resource | Service | Tier | Dev Cost (AUD/mo) | Cost Driver | Notes |
|---|---|---|---|---|---|
| Azure Functions | App Service Plan | Y1 Consumption (Linux) | ~$0 | Invocations + GB-seconds | 2,880 invocations/mo at 1 controller. 1M invocations/mo free. Well within free tier. |
| Azure Blob Storage | ucgcxinnkab22zly | Standard LRS | ~$0.03 | GB stored + write ops | 23,040 blobs/mo at 1 controller × 50KB = ~1.1GB new data. 3.3GB at steady state (90-day retention). |
| PostgreSQL | Neon (serverless) | Free tier | $0 | Compute hours + GB stored | 0.5GB limit, scales to zero. Dev only — not data-residency compliant. Must migrate to Azure PostgreSQL AUS East before design partner onboarding. |
| Azure Service Bus | (not yet provisioned) | — | — | Messages | Deferred — alert dispatch currently uses direct Slack webhook. |
| Entra External ID | runstate.onmicrosoft.com | External tenant | ~$0 | MAU (base) + MAU (Go-Local premium) | 50,000 MAU free. Base: $0.00325 USD/MAU beyond. Go-Local (AUS data residency): +$0.02 USD/MAU (~$0.031 AUD). At 100 users: ~$3 AUD/mo. At 500 users: ~$15 AUD/mo. Enabled for IRAP compliance. |
| Slack (alert channel) | Slack API | Free (webhook) | $0 | — | No cost for outbound webhooks. |
| Domain — RunState.one | Registrar | Annual | ~$2 | Fixed (annualised) | ~$20–35 AUD/yr. Annualised to monthly for register. |
| Application Insights / Log Analytics | Azure Monitor | Free tier (5GB/mo) | $0 | Ingestion above 5GB → $2.30 AUD/GB | Verify resource exists. Free tier sufficient at dev scale. |
| GitHub org | GitHub | Free plan | $0 | — | Confirm plan remains free. Actions minutes may apply if CI usage grows. |
| Azure egress to Neon | Azure Networking | N/A | ~$0 | GB transferred | Negligible at current poll volume (~$0.0003/mo). Moot when Neon migrates to Azure PostgreSQL. |
| Cloudflare Pages (marketing-site) | Cloudflare Pages | Free | $0 | Bandwidth + builds | `marketing-site-ark.pages.dev` + `stage.runstate.one`. Free tier: unlimited bandwidth, 500 builds/mo, 100 custom domains. Astro static site, no SSR. Per-surface deviation from CLAUDE.md §Architecture (locked Azure SWA applies to the dashboard, not the marketing site). Added 2026-05-16. |
| Web3Forms (access-request form) | Web3Forms SaaS | Free | $0 | Submissions | Unlimited submissions per access key on free tier. Browser-only POST (server-side blocked on free tier). Submissions delivered to accounts@runstate.one. Added 2026-05-16. Upgrade trigger: only if free tier limits change; otherwise stays $0. |

**Total dev spend: ~$2.03 AUD/month** (marketing-site additions are zero-cost — no impact on total)

---

## Component Cost Audit (OI-21 — Completed 2026-05-07)

> This section documents the actual cost structure of every built component, derived from reading the deployed code and architecture. These are the inputs to the COGS model below.

### Workload Basis

Every number below derives from the actual polling schedule and code behaviour:

| Parameter | Value | Source |
|---|---|---|
| Poll schedule | Every 15 minutes (`0 */15 * * * *`) | `packages/functions/src/functions/poller.ts` |
| Polls per controller per month | 4/hr × 24hr × 30d = **2,880** | Derived |
| Blob writes per poll | 8 (one snapshot per endpoint) | poller.ts — sequential write loop |
| Blob reads per poll | 8 (previous snapshot per endpoint for diff) | poller.ts — `getLastSnapshot` + `readSnapshot` |
| DB inserts per poll | 8 (one `snapshot_metadata` row per endpoint) | poller.ts |
| DB inserts on change | 1 per detected change (`change_events` row) | poller.ts — variable, depends on activity |
| Estimated blob size | ~50KB per snapshot (config payload + envelope) | COSTS.md prior estimate; varies by site complexity |
| Retention period | 90 days (hardcoded `RETENTION_DAYS = 90`) | poller.ts |

---

### Azure Functions (Y1 Consumption, Linux)

**Pricing basis (Australia East):**
- First 1,000,000 executions/month: free
- Beyond: $0.20 USD / 1,000,000 = $0.31 AUD / 1,000,000
- First 400,000 GB-seconds/month: free
- Beyond: $0.000016 USD/GB-second = $0.000025 AUD/GB-second

**Per controller per month:**
- Invocations: 2,880
- GB-seconds: 2,880 × (256MB × ~5s execution) = **~3,686 GB-sec** *(estimate — actual varies with UDM response time)*

**Free tier break-even:**
- Invocations: 1,000,000 ÷ 2,880 = **347 controllers** (not the binding constraint)
- GB-seconds: 400,000 ÷ 3,686 = **~108 controllers** *(GB-seconds is the binding constraint)*

**Variable cost per controller beyond free tier:** ~$0.09 AUD/month (negligible even at 200 controllers = ~$9/mo total)

**Verdict:** Compute cost is effectively $0 through all Phase 1 volumes. Functions is not a material cost driver.

---

### Azure Blob Storage (Standard LRS, Hot, Australia East)

**Pricing basis:**
- Storage (Hot LRS): ~$0.026 USD/GB/month = **~$0.040 AUD/GB/month**
- Write operations (Block Blob): ~$0.065 USD / 10,000 = **~$0.101 AUD / 10,000**
- Read operations: ~$0.0052 USD / 10,000 = **~$0.008 AUD / 10,000**

**Per controller per month:**

| Component | Calculation | AUD/month |
|---|---|---|
| Write ops | 23,040 writes ÷ 10,000 × $0.101 | $0.23 |
| Read ops | 23,040 reads ÷ 10,000 × $0.008 | $0.02 |
| Storage (steady state) | 69,120 blobs × 50KB = 3.3GB × $0.040/GB | $0.13 |
| **Total** | | **~$0.38 AUD/controller/month** |

*Storage reaches steady state after 90 days (full retention window populated). First three months while accumulating will be lower.*

**Verdict:** Blob is the primary variable cost driver — scales linearly with controller count.

---

### PostgreSQL — Neon (dev) / Azure PostgreSQL Flexible Server (production)

**Data accumulation per controller per month:**
- `snapshot_metadata` rows: 23,040 (8 per poll × 2,880 polls)
- `change_events` rows: ~300 (estimate: ~10 changes/day on an active network — variable)
- Row sizes: snapshot_metadata ~200B, change_events ~1KB (with JSONB before/after values)
- Data per controller per month: (23,040 × 200B) + (300 × 1,000B) = ~4.9MB

**Neon free tier (dev):** 0.5GB = handles ~100 controller-months of data before hitting limit. Fine for dev.

**Azure PostgreSQL Flexible Server B2s (production):**
- Fixed cost: **~$65 AUD/month** (2 vCores, 4GB RAM, 32GB storage)
- Capacity ceiling: 32GB storage ÷ 4.9MB/controller/month = handles ~6,500 controller-months before storage upgrade needed. At 100 controllers, that's 65 months (~5.4 years) before storage is a concern.
- Query load: 100 controllers × 8 inserts/poll × 4 polls/hr = 3,200 inserts/hr = 53/minute. B2s handles this comfortably.

**Verdict:** PostgreSQL is the dominant fixed cost. It does not scale with controller count until very high volumes. Amortises aggressively with scale.

---

### Azure Service Bus (not yet provisioned)

**When provisioned:** Standard tier, ~$0.10 AUD/month. Includes 13M messages/month.

**Alert volume estimate:** Even at 100 controllers with 10 critical/warning changes each per day = 30,000 messages/month. Well within 13M standard tier limit. Cost: $0.10 AUD/month regardless of scale.

**Verdict:** Negligible. Not a material cost driver.

---

### Entra External ID

**Pricing:** 50,000 MAU free. $0.00325 USD ($0.005 AUD) per MAU beyond.

**MAU estimate by scale:** Each MSP organisation has 1–5 staff using the dashboard.

| Scale | Controllers | Assumed MSPs | Users/MSP | Total MAU | Cost |
|---|---|---|---|---|---|
| 10 controllers | 10 | 5 | 3 | 15 | $0 |
| 50 controllers | 50 | 20 | 3 | 60 | $0 |
| 100 controllers | 100 | 40 | 3 | 120 | $0 |
| Free tier limit | — | — | — | 50,000 | $0 |

**Verdict:** $0 for all foreseeable Phase 1 volumes. Binds only at ~16,000 MSPs with 3 users each.

---

## COGS Model (OI-22 — Completed 2026-05-07)

> Per-controller monthly cost at production scale, with Azure PostgreSQL replacing Neon.
> Pricing (OI-06) is not yet set — gross margin % cannot be finalised until OI-06 is complete.

### Cost Per Controller Per Month

| Scale | Functions | Blob Storage | PostgreSQL | Service Bus | Entra | **Total AUD/mo** | **Per Controller AUD/mo** |
|---|---|---|---|---|---|---|---|
| **1 controller** | $0 | $0.38 | $65.00 | $0.10 | $0 | **$65.48** | **$65.48** |
| **10 controllers** | $0 | $3.80 | $65.00 | $0.10 | $0 | **$68.90** | **$6.89** |
| **50 controllers** | $0 | $19.00 | $65.00 | $0.10 | $0 | **$84.10** | **$1.68** |
| **100 controllers** | ~$0* | $38.00 | $65.00 | $0.10 | $0 | **$103.10** | **$1.03** |

*\*Functions enters paid GB-seconds tier at ~108 controllers. Cost at exactly 100 controllers: ~$0. At 200 controllers: ~$18 AUD/mo total Functions cost.*

### Key Observations

**1. PostgreSQL dominates at low volume.** At 1–10 controllers, $65/month of a $65–69/month total cost is the database fixed overhead. This is not a unit economics problem — it amortises fast. At 50 controllers, PostgreSQL is 77% of COGS. At 100 controllers, 63%.

**2. Blob is the main variable cost.** Linear with controller count at ~$0.38/controller/month. At 100 controllers, blob = $38/month. This is well-behaved and predictable.

**3. Compute is essentially free through Phase 1.** Functions stays within the free tier up to ~108 controllers. This means the platform can scale to early commercial volume with zero compute cost.

**4. Economics improve dramatically with scale.** COGS per controller drops from $65.48 at 1 controller to $1.03 at 100. This is a strong argument for aggressive early pricing to acquire volume quickly — the unit economics get better with every customer added.

### Gross Margin Sensitivity (illustrative — OI-06 required to finalise)

Assuming price of $50 AUD/controller/month (illustrative only):

| Scale | Revenue | COGS | Gross Profit | Gross Margin |
|---|---|---|---|---|
| 10 controllers | $500 | $68.90 | $431 | **86%** |
| 50 controllers | $2,500 | $84.10 | $2,416 | **97%** |
| 100 controllers | $5,000 | $103.10 | $4,897 | **98%** |

These are pre-operating-expense margins (no sales, support, or infrastructure management costs included). For a self-serve SaaS product with low support overhead, these are achievable gross margins.

### Break-Even to Cover PostgreSQL Fixed Cost

PostgreSQL ($65/mo) must be covered before the platform reaches positive unit economics:

| Price/controller | Controllers needed to cover DB cost alone |
|---|---|
| $20/mo | 3.3 controllers |
| $50/mo | 1.3 controllers |
| $100/mo | 0.7 controllers |

The PostgreSQL cost is recovered from a single customer at almost any realistic price point.

### Retention Period Sensitivity

The 90-day retention period is hardcoded today. Longer retention directly increases blob storage cost:

| Retention | Steady-state blobs per controller | Storage per controller | Add'l cost vs 90d |
|---|---|---|---|
| 30 days | 23,040 | 1.1GB | −$0.09 AUD/mo |
| 90 days (current) | 69,120 | 3.3GB | baseline |
| 180 days | 138,240 | 6.6GB | +$0.13 AUD/mo |
| 365 days | 280,320 | 13.4GB | +$0.41 AUD/mo |

Retention is a natural upsell lever — charge more for longer history. The cost increase is modest.

---

## Cost Decision Log

Every session that introduces a new billable resource records it here.

| Date | Decision | Resource | Estimated Cost | Rationale |
|---|---|---|---|---|
| 2026-05-06 | Azure Functions Consumption plan | App Service Plan Y1 | ~$0/mo dev | Scales to zero; 1M free invocations covers dev + early prod. Switch to Premium (~$150 AUD/mo) only if NAT traversal (OI-20 scenario 2) is required. |
| 2026-05-06 | Azure Blob Storage Standard LRS | ucgcxinnkab22zly | ~$0.03/mo dev | Cheapest durable object storage in AUS East. LRS sufficient for dev; consider GRS for production compliance. |
| 2026-05-06 | Neon serverless PostgreSQL | runstate-dev project | $0 | Free tier sufficient for dev. Not data-residency compliant — must migrate to Azure PostgreSQL Flexible Server (~$65 AUD/mo B2s) before design partner onboarding. |
| 2026-05-07 | Entra External ID | runstate.one tenant | $0 to 50k MAU | IRAP PROTECTED confirmed. Free tier covers all foreseeable MSP headcount. $0.005 AUD/MAU beyond 50k. |

---

## Future Cost Events (Flagged)

These are known upcoming costs that have not yet been incurred.

| Trigger | Resource | Estimated Cost | Notes |
|---|---|---|---|
| First design partner onboarding | Azure PostgreSQL Flexible Server (B2s) | ~$65 AUD/mo | Replaces Neon. Required for AUS East data residency + IRAP compliance. |
| First design partner onboarding | Azure Key Vault | ~$0.05 AUD/mo | $0.003 USD per 10k operations. Effectively free but required before real MSP credentials enter the environment (OI-13). |
| Second alert channel (email/Teams/PagerDuty) | Azure Service Bus | ~$0.10 AUD/mo | Standard tier. 13M messages/month included. |
| NAT traversal for UDM-behind-NAT scenario | Azure Functions Premium plan | ~$150 AUD/mo | Only if OI-20 scenario 2 is validated by design partners — do not incur speculatively. |
| Static Web Apps (dashboard hosting) | Azure Static Web Apps | $0 (Free tier) or ~$13 AUD/mo (Standard) | Free tier: 100GB bandwidth/mo cap, custom domains. Standard adds SLA + staging environments. Trigger: sustained traffic above 100GB/mo. |
| Blob GRS (compliance upgrade) | Azure Blob Storage GRS | ~+$13/mo at 100 controllers | Compliance trigger — first regulated client (IRAP, Essential Eight ML3). GRS doubles storage pricing vs LRS ($0.053 vs $0.040 AUD/GB). Variable cost rises from $0.38 to ~$0.51/controller/mo. |
