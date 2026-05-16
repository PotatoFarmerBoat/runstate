# Unit Economics — RunState
> Last updated: 2026-05-11

## The Unit

**Revenue unit: one controller / month**

RunState charges MSPs a flat monthly fee tiered by controller count. The
controller is the natural cost-aligned unit — COGS (blob storage, compute,
DB amortisation) scales with controller count, not customer count. CAC and
LTV are derived at the MSP level then expressed per-controller using average
controller counts per tier.

Overage ($0.50/controller above tier ceiling) is a secondary revenue stream
analysed separately below.

All figures AUD ex-GST. Pricing source: GTM.md — unvalidated pending OI-06.

---

## Revenue per Unit

| Tier | Controller band | Monthly fee (MSP) | Avg controllers | Revenue / controller / mo |
|---|---|---|---|---|
| Starter | 1–5 | $49 | 3 | $16.33 |
| **Growth (base case)** | **6–20** | **$149** | **13** | **$11.46** |
| Pro | 21–50 | $349 | 35 | $9.97 |
| Scale | 51–100 | $599 | 75 | $7.99 |
| Overage | above ceiling | — | — | $0.50 (marginal) |

**Base case tier: Growth ($149/mo, 13 controllers avg, $11.46/controller/mo).**
The primary mid-market target. All sensitivity analysis uses this tier.

---

## COGS per Unit

Source: Finance/COSTS.md (per-controller breakdown, OI-21 audit).

**Dev scale:** First 5 paying MSPs (~40 total controllers on platform).
Represents early commercial traction, 6–12 months post-launch.

**Target scale:** 100 total controllers across the platform. Represents
Phase 2 commercial traction. Consistent with COSTS.md model.

### Platform COGS at Each Scale

| Cost item | Dev (40 controllers) | Target (100 controllers) | Driver |
|---|---|---|---|
| Azure Blob Storage | $15.20 (40 × $0.38) | $38.00 (100 × $0.38) | Linear — $0.38/controller |
| PostgreSQL (Azure B2s) | $65.00 (fixed) | $65.00 (fixed) | Fixed — amortises with scale |
| Azure Functions | $0 (within free tier) | $0 (within free tier) | Free to ~108 controllers |
| Azure Service Bus | $0.10 | $0.10 | Negligible fixed |
| **Platform total** | **$80.30** | **$103.10** | |
| **Per-controller COGS** | **$2.01** | **$1.03** | |

**What drives the improvement:** PostgreSQL is fixed at $65/month regardless
of controller count — it amortises from $1.63/controller at 40 controllers
to $0.65/controller at 100. Blob is the linear variable at $0.38/controller
throughout. This structure means unit economics improve materially with every
customer added.

---

## Gross Margin

### By Tier at Both Scales

| Tier | Rev/controller | Dev COGS ($2.01) | Dev GM | Target COGS ($1.03) | Target GM |
|---|---|---|---|---|---|
| Starter | $16.33 | $14.32 | **87.7%** | $15.30 | **93.7%** |
| **Growth** | **$11.46** | **$9.45** | **82.5%** | **$10.43** | **91.0%** |
| Pro | $9.97 | $7.96 | 79.8% | $8.94 | 89.7% |
| Scale | $7.99 | $5.98 | 74.8% | $6.96 | 87.1% |

> **No negative gross margin at either scale — no hard stop required.** Even
> at dev scale with 5 paying customers, every tier operates above 74% gross
> margin.

### Overage

Overage ($0.50/controller) is priced against marginal cost only. Once an MSP
is on a tier, the DB fixed cost is already covered — the incremental cost of
one extra controller is blob only ($0.38). Marginal margin on overage:
**($0.50 − $0.38) / $0.50 = 24%** — positive but thin.

**Recommendation to review at OI-06:** $1.00/controller would still sit well
below the cost of a tier upgrade, while doubling the overage margin to 62%.

---

## CAC / LTV

**CAC working assumption:** $1,200 per MSP acquired — mid-point of the
$1,000–$1,500 B2B SaaS infrastructure comparator range. Represents
opportunity cost of founder-led direct outreach (no cash spend at this stage).

**PLG exception (critical):** Starter-tier customers acquired via the home
lab free tier funnel (OI-38) or community inbound carry effectively $0 CAC.
The $1,200 figure applies only to MSPs acquired through direct founder
outreach or the Leader channel.

**Churn working assumption:** 2.5% monthly (40-month average customer
lifetime). Derived from infrastructure SaaS benchmarks — MSPs have high
switching costs and deeply embed operational tooling. Validate with first
design partner cohort. LTV = Revenue/MSP/mo × (1 / monthly churn rate).

### Per Tier — Direct Outreach ($1,200 CAC)

| Tier | Rev / MSP / mo | LTV (MSP) | CAC (MSP) | LTV:CAC | Payback |
|---|---|---|---|---|---|
| Starter | $49 | $1,960 | $1,200 | **1.6:1 ⚠️** | 26 mo |
| **Growth** | **$149** | **$5,960** | **$1,200** | **5.0:1 ✓** | **9 mo** |
| Pro | $349 | $13,960 | $1,200 | **11.6:1 ✓** | 4 mo |
| Scale | $599 | $23,960 | $1,200 | **19.9:1 ✓** | 2 mo |

Payback = CAC ÷ (Revenue/MSP − COGS at target scale per MSP)

---

## ⚠️ Starter Tier LTV:CAC Flag

> **Starter tier LTV:CAC is 1.6:1 at the $1,200 direct outreach CAC —
> well below the 3:1 threshold.**

This is a distribution channel constraint, not a pricing problem.

The math: $49/mo × 40 months = $1,960 LTV. Against $1,200 CAC, there is
only $760 of net value left — barely half a year of revenue to show for the
acquisition cost. Recovery takes 26 months against a 40-month median lifetime.

**The fix is not raising the Starter price — it is ensuring Starter customers
never arrive via direct outreach.**

| Acquisition path | Effective CAC | Starter LTV:CAC | Verdict |
|---|---|---|---|
| Direct founder outreach | $1,200 | 1.6:1 | ⚠️ Do not pursue |
| Leader channel (~15% first-year ARR) | ~$88 | 22:1 | ✓ |
| Community inbound (r/homelab, r/Ubiquiti) | ~$50–$200 | 10–39:1 | ✓ |
| Home lab PLG conversion (OI-38) | ~$0 | ∞ | ✓ |

**Implication:** Do not spend founder outreach time targeting Starter-tier
prospects directly. Design the motion so Starter customers self-acquire via
the PLG funnel. OI-38 (home lab tier) is not a nice-to-have — it is the
mechanism that makes Starter unit economics viable. If OI-38 is delayed, cap
direct outreach at Growth tier and above (6+ controllers).

---

## Sensitivity Analysis

**Base case:** Growth tier, target scale (100 controllers), $1,200 CAC,
2.5% monthly churn. Base gross margin: **91.0%**. Base LTV:CAC: **5.0:1**.

| Scenario | Gross margin | LTV:CAC |
|---|---|---|
| Baseline | 91.0% | 5.0:1 |
| COGS +20% ($1.03 → $1.24/controller) | 89.2% (−1.8 pp) | 5.0:1 (unchanged) |
| Price −10% ($11.46 → $10.31/controller) | 90.0% (−1.0 pp) | 4.5:1 ✓ |
| Churn +50% (2.5% → 3.75%/mo) | 91.0% (unchanged) | 3.3:1 ✓ (thinning) |
| COGS +20% AND price −10% combined | 88.0% (−3.0 pp) | 4.5:1 ✓ |
| CAC doubles ($1,200 → $2,400) | 91.0% (unchanged) | 2.5:1 ⚠️ |

**Key observation:** At target scale, gross margin is highly insensitive to
cost and price shocks — COGS is already small relative to revenue at 91%.
The primary structural risk is CAC overrun combined with elevated churn. The
product's stickiness (an MSP with 12 months of config history does not leave
easily) is the main mitigant.

---

## Unit Verdict

The per-controller unit economics are strong at Growth tier and above. At
target scale, gross margin reaches 91% and LTV:CAC is 5:1 — healthy by any
B2B SaaS standard. Payback on a direct-acquired Growth customer is 9 months.
The structure does not need cost compression — it needs customers.

The one structural constraint is Starter tier: at $1,200 direct outreach CAC,
the unit economics break. The fix is already in the product roadmap — OI-38
(home lab PLG funnel). The sequencing implication is clear: **build OI-38
before any public-facing marketing, and treat Growth tier ($149/mo, 6–20
controllers) as the minimum viable direct-sales target.**

The overage rate ($0.50/controller) is worth revisiting at OI-06 pricing
validation. Current rate generates only 24% marginal margin. $1.00/controller
is a stronger overage price with no material impact on upgrade decisions.
