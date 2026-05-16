# Risk Register — RunState
> Base case assumptions underpinning the PROCEED decision (Finance/FEASIBILITY.md, 2026-05-11).
> Last updated: 2026-05-11

## How to use this register

Each entry is an assumption the base case financial model depends on. When
evidence arrives — design partner conversations, the Ben Klason call, first
paid customer data — update the Status and Evidence fields.

A Low-confidence assumption that turns out to be materially wrong should
trigger a re-run of `/gw-finance-feasibility` before committing further
capital or time.

---

## BASE-001 — AUS UniFi MSP Count

**Assumption:** 300–500 MSPs in Australia have a meaningful UniFi practice
(5+ controllers, manages client networks).
**Source:** MARKET.md — inferred from Leader channel structure and UWC expo
proxy. Not confirmed.
**Confidence:** Low
**Impact if wrong:** If true count is <100, AUS TAM halves and the base case
revenue model breaks. If >800, upside is materially larger than modelled.
**Validation path:** OI-12 — Ben Klason, Director of Enterprise, Leader
Systems. One call closes this.
**Status:** Open. Ben Klason followed up 2026-05-11. Early bites from MSPs
willing to share stack intel — no confirmed count yet.
**Evidence:** —

---

## BASE-002 — Growth Tier Price ($149/mo)

**Assumption:** MSPs managing 6–20 controllers will pay $149/mo for Config
Alert + Config Recover bundled.
**Source:** GTM.md pricing model — set heuristically, unvalidated.
**Confidence:** Unvalidated
**Impact if wrong:** If willingness to pay is substantially below $49/mo
(Starter floor), unit economics at all tiers are affected. If WTP is higher,
pricing is leaving money on the table.
**Validation path:** OI-06 — ask directly in first 5 design partner
conversations. "Would you pay $X for this today?"
**Status:** Open
**Evidence:** —

---

## BASE-003 — COGS at Target Scale ($1.03/controller/mo)

**Assumption:** Platform COGS at 100 total controllers is $103.10/mo
($1.03/controller). Composition: PostgreSQL $65 fixed + blob $0.38/controller
+ negligible compute and messaging.
**Source:** COSTS.md — derived from deployed code (OI-21 audit, 2026-05-07).
**Confidence:** High
**Impact if wrong:** Blob cost is linear and predictable. PostgreSQL is fixed.
Surprise scenarios: Azure pricing changes, major polling architecture change,
or blob retention extension beyond 90 days (each 90d adds ~$0.38/controller/mo).
**Validation path:** Monitor actual Azure billing once platform serves
paying customers. First invoice will confirm or correct.
**Status:** Validated by code audit. Low risk.
**Evidence:** OI-21 (2026-05-07). Derived from poller.ts: 2,880 polls/
controller/mo, 8 blobs/poll, 50KB per blob, 90-day retention.

---

## BASE-004 — CAC ($1,200/MSP via direct outreach)

**Assumption:** Acquiring one MSP via founder-led direct outreach costs the
equivalent of ~$1,200 (opportunity cost of ~8 hours across outreach, follow-
up, demo, and onboarding, at $150/hr). Cash CAC is $0 at current stage.
**Source:** B2B SaaS infrastructure comparator ($1,000–$1,500 range).
UNIT-ECONOMICS.md.
**Confidence:** Comparator assumption — unvalidated for RunState specifically.
**Impact if wrong:** If CAC reaches $2,400 (e.g. longer sales cycles than
expected), LTV:CAC at Growth tier drops to 2.5:1, below the 3:1 threshold.
Starter tier already requires PLG/community acquisition ($0 CAC) — direct
outreach to Starter prospects is not viable at any CAC.
**Validation path:** Track hours-per-converted-customer once first 3 paying
customers are acquired. Calculate actual CAC at that point.
**Status:** Open — no paying customers yet. GTM noted as harder than product
(2026-05-11 signal). Watch closely.
**Evidence:** —

---

## BASE-005 — Churn (2.5%/month)

**Assumption:** Monthly MSP churn is 2.5%, implying a 40-month median customer
lifetime. Derived from infrastructure SaaS B2B benchmarks.
**Source:** UNIT-ECONOMICS.md working assumption.
**Confidence:** Unvalidated for RunState specifically.
**Impact if wrong:** At 5%/mo churn, LTV halves. LTV:CAC at Growth tier drops
from 5.0:1 to 2.5:1, below threshold. At 1%/mo, LTV triples — healthy.
Churn is the single variable with the most leverage on LTV:CAC.
**Validation path:** Measure after 6–12 months of paying customers. Watch
design partner cohort for early churn signals (disengagement, no logins,
support silence).
**Status:** Open — no paying customers yet.
**Evidence:** —

---

## BASE-006 — Acquisition Rate (1 paying customer/quarter)

**Assumption:** RunState converts 1 new paying MSP per quarter (0.33/mo)
in Year 1. Working assumption for break-even timing (3 months post-launch).
**Source:** Zac's working assumption, 2026-05-11. Reflects side-project
GTM constraints alongside full-time Veeam role.
**Confidence:** Low
**Impact if wrong:** Slower (1 per 6 months): break-even extends ~3 months,
adds ~$200 in cash costs — not fatal. Faster: upside on ARR timeline.
**Validation path:** Re-assess at Month 6 post-commercial launch. Track
outreach-to-demo and demo-to-paid conversion rates.
**Status:** Working assumption. GTM is proving harder than product at this
stage (2026-05-11). Monitor.
**Evidence:** Ben Klason followed up. Early MSP intel-sharing bites, no
commercial conversions yet.

---

## BASE-007 — International Expansion by Year 2–3

**Assumption:** RunState opens an international beachhead (NZ, UK, or Canada)
by Year 2–3. Required for the $500k ARR Phase 3 gate — AUS SAM ceiling is
~$485k ARR, making the gate unreachable from AUS alone.
**Source:** MARKET.md SOM viability flag. FEASIBILITY.md proceed conditions.
**Confidence:** Unvalidated — now an active GTM lane (added to GTM.md
Phase 2, 2026-05-11), but not yet executed.
**Impact if wrong:** If international expansion does not happen by Year 3,
the business remains viable as a profitable AUS-only indie SaaS (~$200k–
$300k ARR ceiling), but the $500k ARR Phase 3 gate is unreachable and the
venture-scale ambition does not materialise.
**Validation path:** First non-AUS paying customer by Month 18. Gate:
validate AUS product-market fit with 5 paying AUS customers before
committing GTM time internationally.
**Status:** GTM.md updated to include Year 2 international lane (2026-05-11).
Architecture supports it — multi-tenant, no geo-locking.
**Evidence:** —

---

## BASE-008 — OI-38 Built Before Public Marketing

**Assumption:** Starter-tier customers arrive via the home lab PLG funnel
(~$0 CAC), not via founder direct outreach ($1,200 CAC). The home lab tier
(OI-38) and invite-code gate (OI-25) must be live before any public-facing
post, Product Hunt launch, or paid marketing.
**Source:** UNIT-ECONOMICS.md — Starter tier LTV:CAC is 1.6:1 at $1,200
direct-outreach CAC. Only viable via low-CAC acquisition channels.
**Confidence:** High — the dependency is structural, not probabilistic.
**Impact if wrong:** If public marketing launches before OI-38 is built,
Starter signups arrive with no PLG funnel. Each direct-outreach Starter
conversion consumes $1,200 equivalent in founder time for $1,960 LTV —
leaving only $760 net. Not a viable acquisition motion at scale.
**Validation path:** OI-38 and OI-25 must appear in a completed sprint
before any public community posts or marketing campaigns are approved.
**Status:** Open — OI-38 and OI-25 both in backlog.
**Evidence:** —
