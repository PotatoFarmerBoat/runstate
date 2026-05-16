# Unit Economics — BedrockVault (RunState AWS Bedrock Product)
> Last updated: 2026-05-13 | Pricing model: value-based, pain-metered

## CFO Initial Read
RunState-hosted SaaS where COGS is dominated by headcount, not infrastructure —
pricing should track customer pain (asset replacement value), not resource count.
The unit structure closes clearly; the fine-tuned model component is the revenue multiplier.

---

## The Unit
Not a single unit — four billable components per customer per month.
All calculations show representative ICP profiles (A–D) and a blended figure.

---

## Pricing Structure

All figures AUD ex-GST. USD equivalents at 1 USD = 1.55 AUD (May 2026 working rate).

| Component | Unit | Price | Pain it covers |
|---|---|---|---|
| Platform base | Per protected AWS account/month | **$450** | Agent configs, action groups, prompts, aliases — config recovery for all non-KV resources |
| Guardrail protection | Per guardrail/month | **$75** | No native AWS versioning; compliance breach risk; manual recreation only |
| KB vector data | Per GB indexed/month | **$30** | Re-indexing cost ($3,400+ per GB using Titan Embeddings); corpus offline during recovery |
| Fine-tuned model | % of original training cost/month | **2% (<$50k) / 1.5% ($50k–$200k) / 1% (>$200k)** min $50/model | Retrain from scratch — $10k–$500k+ in GPU compute and weeks of elapsed time |

**Minimum monthly commitment: $700 AUD.** Standard for enterprise SaaS. Prevents
sub-economic customers; justified to buyers as "less than one developer hour per day
to protect production AI infrastructure."

**Fine-tuned model pricing is automated:** BedrockVault reads training job metadata
(instance type × duration) from the Bedrock API and calculates the cost. No
self-declaration; no trust gap; no negotiation.

**Annual billing discount:** 15% available on request (not modelled here).

---

## COGS per Component (RunState-hosted SaaS)

RunState bears all infrastructure costs. Customer deploys no RunState compute in their
own AWS account. Snapshot strategy: 7 daily + 4 weekly + 3 monthly = 14 retained
snapshots per resource (not 90 daily fulls — avoids exponential storage cost).

| Component | Infrastructure COGS | Notes |
|---|---|---|
| Platform (agents, prompts, aliases) | ~$5/account/month | Small JSONs — trivial compute + storage |
| Guardrail | ~$0.50/guardrail/month | Snapshot on change + scheduled; tiny config |
| KB vector data | ~$2/GB/month | S3 $0.64/GB (14 snapshots, cross-region) + compute/API $0.75/GB + contingency |
| Fine-tuned model | ~$5/model/month | ~50GB avg weights, cross-region replicated S3 |
| **Headcount (CS + 0.5 eng support)** | **$112.50/customer/month** | 1 CS hire ($90k/yr) + 0.5 eng tech support ($45k/yr) at 100 customers — dominant cost driver |

---

## Customer Profiles — GM at Each ICP Level

### Customer A — Simple
2 agents, 1 KB × 5GB, 1 guardrail, no fine-tuned models.

| | Value |
|---|---|
| Revenue | $450 + $75 + (5 × $30) = **$675/month** |
| COGS | $5 + $0.50 + $10 + $112.50 = **$128/month** |
| **Gross margin** | **($675 − $128) / $675 = 81.0%** ✓ |

### Customer B — Mid-market
5 agents, 3 KBs × 20GB total, 2 guardrails, 1 fine-tuned model (training cost $10k).

| | Value |
|---|---|
| Revenue | $450 + (2 × $75) + (20 × $30) + (2% × $10,000) = **$1,400/month** |
| COGS | $5 + $1 + $40 + $5 + $112.50 = **$163.50/month** |
| **Gross margin** | **($1,400 − $163.50) / $1,400 = 88.3%** ✓ |

### Customer C — Enterprise
10 agents, 8 KBs × 100GB total, 5 guardrails, 3 fine-tuned models (avg $50k training cost).

| | Value |
|---|---|
| Revenue | $450 + (5 × $75) + (100 × $30) + (3 × 1.5% × $50,000) = **$6,075/month** |
| COGS | $5 + $2.50 + $200 + $15 + $112.50 = **$335/month** |
| **Gross margin** | **($6,075 − $335) / $6,075 = 94.5%** ✓ |

### Customer D — ML-Heavy
5 agents, 2 KBs × 50GB, 3 guardrails, 10 fine-tuned models (avg $100k training cost).

| | Value |
|---|---|
| Revenue | $450 + (3 × $75) + (50 × $30) + (10 × 1% × $100,000) = **$12,175/month** |
| COGS | $5 + $1.50 + $100 + $50 + $112.50 = **$269/month** |
| **Gross margin** | **($12,175 − $269) / $12,175 = 97.8%** ✓ |

---

## Blended GM (Representative Customer Mix)

Mix assumption: 40% Customer A / 35% Customer B / 20% Customer C / 5% Customer D.

| Customer | Weight | Revenue | COGS | Gross profit |
|---|---|---|---|---|
| A | 40% | $675 | $128 | $547 |
| B | 35% | $1,400 | $163 | $1,237 |
| C | 20% | $6,075 | $335 | $5,740 |
| D | 5% | $12,175 | $269 | $11,906 |
| **Blended** | | **$2,879/month** | **$196/month** | **$2,683/month** |

**Blended gross margin: 93.2%**
**Blended ARPU: $2,879/month = $34,548/year**

---

## CAC / LTV

| Metric | Value | Assumption |
|---|---|---|
| CAC | $5,000 AUD | Founder-led GTM, AWS Marketplace — unchanged from prior model |
| Annual churn | 5% (0.417%/month) | Enterprise backup/DR analogue; high switching cost (compliance audit trails, restore workflows embedded in incident response) |
| Discount rate | 10%/year (0.833%/month) | Cost of capital |
| **LTV (discounted)** | $2,683 ÷ (0.00417 + 0.00833) = **$214,640 AUD** | |
| **LTV:CAC** | **42.9:1** | |

Churn sensitivity (base case CAC $5,000):

| Annual churn | LTV | LTV:CAC |
|---|---|---|
| 5% (base) | $214,640 | 42.9:1 |
| 20% | $100,620 | 20.1:1 |
| 40% | $64,450 | 12.9:1 |

No scenario breaches 3:1 threshold.

---

## Sensitivity

- **COGS +20%:** COGS $196 → $235/month. GM: ($2,879 − $235) / $2,879 = **91.8%** (−1.4pp). Negligible — KB storage is the largest infra item and grows sublinearly; headcount dominates.
- **Price −10%:** Revenue $2,879 → $2,591. GM: ($2,591 − $196) / $2,591 = **92.4%**. LTV: $191,560. LTV:CAC: **38.3:1**. No threshold breach.

---

## Weakest Assumption

The weakest assumption is the customer mix — specifically the weight of Customer C
and D in the blended ARPU. Fine-tuned model protection is the revenue multiplier:
Customer D generates $12,175/month vs. Customer A at $675. If the reachable ICP
skews toward Customer A and B only (no enterprise or ML-heavy buyers), blended
ARPU falls to ~$1,038/month, GM stays ~86%, but LTV drops to $83,120 and LTV:CAC
to 16.6:1 — still above 3:1. The model holds structurally; the revenue ceiling is
the question. Resolving this requires discovery conversations with ML-heavy enterprises
to confirm (a) they have fine-tuned models in production and (b) they would pay a
training-cost-proportionate premium.

---

## Revenue Expansion Logic

The value-based model creates a natural expansion motion Zac's prior per-agent-bundle
model did not:

- **KB data grows:** as enterprises index more documents, their monthly spend grows
  automatically with no contract renegotiation. $30/GB/month on a growing corpus is
  a usage-based expansion lever.
- **Fine-tuning investment grows:** as enterprises run more customisation jobs,
  protection spend scales with the asset being created.
- **Model proliferation:** enterprises running multiple fine-tuned models for different
  functions multiply the highest-margin revenue component.

Each of these is a customer-initiated expansion, not a vendor-initiated upsell.

---

## Updated 5-Year SOM

Blended ARPU: $2,879/month = $34,548/year

| Year | Customers | ARR |
|---|---|---|
| 1 | 5–15 | $48k–$144k |
| 2 | 20–40 | $345k–$690k |
| 3 | 40–80 | $1.4M–$2.8M |
| 4 | 60–120 | $2.1M–$4.1M |
| 5 | 100–180 | $3.5M–$6.2M |

**5-year SOM: $3.5M–$6.2M AUD**

Note: SOM is conservative — it uses blended ARPU (Customer A–D mix). If the ICP skews
toward Customer C and D (more accessible via enterprise outbound), the SOM ceiling is
materially higher. A single 10-customer cohort of Customer C generates $730k ARR.

---

## Unit Verdict

The unit structure holds clearly across all ICP profiles. 81–98% gross margin, with
the 80% floor met at the lightest viable customer (Customer A). LTV:CAC of 42.9:1
under founder-led GTM; 12.9:1 under 40% annual churn — well above the 3:1 threshold
in all tested scenarios.

The structural advantage of this pricing model over per-agent-bundle: revenue scales
with the actual value at risk, not with an arbitrary resource count. An enterprise
protecting a $200k fine-tuned model pays proportionally more than one protecting a
$10k model — as it should, because the pain of loss is proportionally larger.

**The unit economics are not the constraint.** The binding constraints remain those
identified in MARKET-BedrockVault.md: GTM distribution into an unfamiliar buyer,
AWS native backup expansion risk, and whether ML-heavy enterprises (Customer C/D)
are reachable through the available channels. These are GTM and timing problems,
not unit problems.

**TAM implication:** the original TAM in MARKET-BedrockVault.md used customer count
× average deal size. The value-based pricing model means the TAM is now driven by
three independent pools: (1) enterprise fine-tuning compute spend × ~18–24%/year,
(2) total enterprise KB vector data (GB) × $360/GB/year, and (3) platform + guardrail
base fees × account count. These pools should be sized independently and summed.
The TAM figure in MARKET-BedrockVault.md should be revisited.
