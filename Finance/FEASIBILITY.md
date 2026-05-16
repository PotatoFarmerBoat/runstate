# Financial Feasibility — RunState
> Last updated: 2026-05-15
> Decision: PAUSE (downgraded from PROCEED 2026-05-11 — see What Changed)

## CFO Initial Read
> Formed before reading Finance/ files.

Financial mechanics are sound and haven't changed since the 2026-05-11
PROCEED. The concern is execution risk: GTM evidence (0 conversions from
8–10 conversations) and the agent deployment friction together mean the
critical GTM conversion assumption has no validated data points. Lean:
PAUSE — not because the economics fail, but because a specific testable
condition (first design partner with controller connected) must be met
before the time investment is justified to continue.

**Divergence from prior PROCEED:** The prior decision was correct on the
financial mechanics. The 2026-05-13 update provides actual GTM evidence
(previously absent) and removes the Meraki Phase 3 multiplier. The
underlying financials haven't changed; the risk profile has.

---

## Inputs
- Market: `Finance/MARKET.md` (2026-05-13)
- Unit Economics: `Finance/UNIT-ECONOMICS.md` (2026-05-11)
- Ubiquiti licensing posture: memory `project-ubiquiti-licensing-position` (2026-05-15), brief at `Legal/UBIQUITI-LICENSING-BRIEF.md`

---

## What Changed Since the 2026-05-11 PROCEED

| Change | Date | Impact |
|---|---|---|
| Meraki Phase 3 cancelled | 2026-05-13 | Removes $18M–$57M TAM multiplier. Global ceiling now UniFi-only (~$15–30M ARR). Base case (AUS + intl UniFi) unchanged; upside scenario materially reduced. |
| GTM evidence: 0 conversions from 8–10 conversations | 2026-05-13 | First real signal on conversion rate. Partially explained by agent deployment friction, but the "1 customer per quarter" assumption is now unvalidated and counter-evidenced. Weakest assumption has shifted from MSP count to conversion rate. |
| Agent deployment requires Linux + CLI | 2026-05-13 | Product cannot reach MSPs in current form. Blocks the conversion-rate test. Addressable in 1–2 days (OI-47). |
| Ubiquiti licensing reframed (EULA, not ToS) | 2026-05-15 | EULA "owned or controlled" test (not ToS "personal use") governs the polled surface. MSPs satisfy this. Founder formally accepts residual risks. Paid external legal review (LIC-01) downgraded from pre-launch blocker to board agenda item. **Net: removes the existential legal risk that was previously stacked on top of GTM uncertainty.** |

---

## Break-Even Analysis

| | Value | Assumption |
|---|---|---|
| Fixed monthly costs (domain + PostgreSQL) | $67/mo | PostgreSQL activates at first design partner onboard |
| Gross margin per Growth MSP (target scale) | $135.61/mo | $149 revenue − 13 × $1.03 COGS |
| **Break-even customer count** | **1 MSP** | $67 ÷ $135.61 = 0.49 → round up to 1 |
| Monthly acquisition rate (base case) | 0.33/mo | 1 paying customer per quarter — unvalidated working assumption |
| Monthly acquisition rate (stressed) | 0.17/mo | 1 per 6 months — consistent with current GTM evidence pattern |
| Time to break-even (base case) | 3 months from launch | Requires at least 1 customer per quarter |
| Time to break-even (stressed) | 6 months from launch | |
| Commercial launch readiness | ~4–6 weeks | OI-47 resolution + dashboard deploy |
| **Cash capital to break-even** | **~$400–600** | $67/mo × 6–9 months pre-revenue period |
| Known one-time setup costs | ~$0 | Infrastructure already provisioned |

**Break-even is 1 customer. It remains a time-to-first-revenue problem, not a volume problem.**

---

## Opportunity Cost Reference

*Capital figures use the household governance reference benchmarks:
globally diversified factor-weighted low-cost index fund (~8% p.a. nominal).*

| Capital component | Amount | Index fund at 5 years (8% p.a.) |
|---|---|---|
| Cash to break-even | ~$500 | ~$735 |
| Founder time (~150 hours at $150/hr) | ~$22,500 | ~$33,100 |
| **Total real capital at risk** | **~$23,000** | **~$33,800** |

**If the ~$23,000 in real capital required to reach break-even were invested
in a globally diversified index fund instead, it would return approximately
$33,800 at 5 years.**

### Venture upside comparison (revised post-Meraki cancellation)

| Scenario | ARR outcome | Business value (3–4× ARR) | Net return | Probability | Expected value |
|---|---|---|---|---|---|
| Base case | $300k (Year 4–5, AUS + intl) | $900k–$1.2M | ~$877k | 25% | ~$219k |
| Pessimistic | $80k (AUS-only, slow GTM) | ~$240k | ~$217k | 35% | ~$76k |
| Failure | $0 | $0 | −$23k | 40% | −$9k |
| **Weighted EV** | | | | | **~$286k** |

**The venture clears the opportunity cost test (~$286k weighted EV vs $33,800
certain index return), but the margin has shrunk meaningfully since the
2026-05-11 PROCEED.** The case survives; it is not as comfortable as before.
The thesis now rests on global UniFi-only as the ceiling, not on a
multi-vendor platform multiplier.

---

## Weakest Assumption

**The GTM conversion rate — specifically: will at least one design partner
connect their controller and become a paying customer once deployment friction
is removed?**

This has displaced the AUS MSP count (OI-12) as the assumption doing the
most work.

*If after OI-47 is resolved and 3–5 MSPs are offered free access to the
agent, zero connect their controllers: capital to break-even becomes
undefined and the base case does NOT survive. There is no credible financial
fix if real-world demand is absent at the price points modelled.*

The probability of this worst case is reduced by the structural explanation
(NAT + Linux/CLI deployment prevented any real-world test) — but it is not
eliminated by it. The 8-week window after OI-47 resolution is the natural test.

---

## Probability

**Medium (25–30%)** — low end of the Medium range.

*CFO judgment: the product is technically differentiated and the pain is
real, but the GTM conversion assumption is unvalidated and counter-evidenced
by current data. Meraki removal reduces the ceiling without eliminating the
base case. Ubiquiti licensing risk has been reframed and accepted, which
materially improves the legal picture. Stated as a judgment call, not a
calculation.*

---

## CFO Recommendation: PAUSE

**Primary reason:** The financial mechanics are sound, but the GTM conversion
rate — now the critical assumption — has zero validated data points and a
specific tactical blocker (agent deployment friction) preventing the natural
test from occurring.

### Supporting rationale

**What passes:**
- Unit economics: 91% gross margin, LTV:CAC 5:1, 9-month payback (Growth tier)
- Cash commitment: trivial (~$500)
- Opportunity cost: venture EV (~$286k) substantially exceeds certain index return (~$33,800)
- Market: real, uncontested, growing — structural gap confirmed
- Licensing: EULA position holds, risk formally accepted 2026-05-15 — no longer an existential blocker

**What drove the downgrade from PROCEED:**
- Meraki Phase 3 removed — not a deal-breaker for the base case, but the
  upside ceiling is now capped at global UniFi-only ($15–30M ARR). The
  original PROCEED partly relied on Meraki as the venture-scale event.
- GTM evidence: 0 conversions from 8–10 conversations provides a real
  (if structurally explained) counter-data-point to the "1 customer per
  quarter" acquisition rate assumption.
- Agent deployment friction: the product cannot reach MSPs in its current
  form. This is the most actionable item — and its resolution is the
  natural next step regardless of this recommendation.

**PAUSE conditions — both required to convert back to PROCEED:**

> **Condition 1 (tactical):** Resolve OI-47 — agent deployment simplified
> to Docker Compose one-liner or guided shell script. Estimated effort:
> 1–2 days. This unblocks the test.
>
> **Condition 2 (validation):** First design partner with controller actively
> connected and receiving alerts. This is the minimum evidence that the
> GTM conversion assumption holds.

Convert back to PROCEED when both conditions are met.

**If Condition 1 is met but no design partner connects within 4 weeks:
reassess — likely Kill (fundamental demand problem, not tactical friction).**

**Kill triggers:**
- Post-OI-47: 3+ MSPs offered free access, none connect a controller
  within 4 weeks (demand absent at the current product configuration)
- Ben Klason or equivalent confirms AUS UniFi MSP count <100 (TAM too
  small for any realistic scenario)
- Ubiquiti issues cease & desist before first revenue (low probability
  given the reframed licensing position, but tracked)

---

## CEO Decision

[Pending — Zac to confirm]

---

## Key Assumptions (PROCEED case, when conditions are met)

The following assumptions are the foundation of the base case.
**Log these in RISK-REGISTER.md before the venture moves to bootstrap.**

- [ ] **GTM conversion rate (NEW — primary assumption):** At least 1
      design partner connects controller within 4 weeks of OI-47 resolution;
      first paid conversion within 6 months of commercial launch. This has
      displaced MSP count as the assumption doing the most work.
- [ ] **SOM:** 250 qualifying AUS MSPs, 20–30% capture in 5 years +
      international beachhead by Year 2–3. Source: MARKET.md.
      Confidence: Low. Validation: OI-12 (Ben Klason).
- [ ] **Price:** Growth tier $149/mo (6–20 controllers) as primary revenue
      unit. Source: GTM.md. Confidence: Unvalidated. OI-06.
- [ ] **COGS at target scale:** $1.03/controller/mo at 100 controllers.
      Source: COSTS.md. Confidence: High (derived from deployed code).
- [ ] **CAC:** $1,200/MSP for direct outreach. Starter-tier customers
      must arrive via PLG/community ($0 CAC) for unit economics to hold
      at that tier. Confidence: Comparator assumption.
- [ ] **Churn:** ≤2.5%/month (40-month median lifetime). Infrastructure
      SaaS benchmark. Confidence: Unvalidated. Validate with first cohort.
- [ ] **Acquisition rate:** 1 paying customer per quarter (0.33/mo) from
      commercial launch. Re-assess at Month 6.
- [ ] **International expansion:** Year 2–3 GTM lane into NZ, UK, or
      Canada. Required for the $500k ARR Phase 3 gate — AUS alone cannot
      reach it (SAM ceiling ~$485k). GTM.md Phase 2 reflects this.
- [ ] **OI-38 (home lab PLG):** Built before public-facing marketing.
      Starter tier unit economics depend on low-CAC acquisition.
- [ ] **Ubiquiti licensing (reframed):** EULA governs the polled surface;
      MSPs satisfy "owned or controlled" test; agent architecture isolates
      RunState from ToS cloud surface. Risk accepted 2026-05-15.
      Paid external legal review (LIC-01) is a board agenda item, not a
      gate. Commercial authorisation via Leader (LIC-02) pursued in
      parallel through OI-12, not gating launch. Source:
      `Legal/UBIQUITI-LICENSING-BRIEF.md`.
