# Market Intelligence — BedrockVault (RunState AWS Bedrock Product)
> Last updated: 2026-05-13 | Status: Pre-seed exploration — not yet committed
> TAM methodology: v2 (pool-based, 2026-05-13) — supersedes v1 customer-count × flat-deal-size approach

## CFO Initial Read
A genuine gap in a growing market, but a time-limited window and a founder-market
fit problem that needs to be named before any capital is committed.

## Target Customer
Enterprises running AWS Bedrock workloads in production. Specific indicators:
2+ Bedrock agents in production, at least one active knowledge base with proprietary
corpus, guardrails enforcing compliance or safety policies, regulated industry
(FSI, healthcare, legal, government).

Source: BedrockVault_Commercial_Briefing.docx (May 2026)

---

## ⚠️ Pre-Analysis Flags

**Trademark:** "BedrockVault" uses "Bedrock" — Amazon's registered service name. A product
name targeting AWS Bedrock resources cannot contain "Bedrock." Rename required before
any public-facing activity, marketing, or AWS Marketplace listing.

**Pivot cost:** If this is a RunState pivot, active design partner momentum (Jason,
Antony), 90 passing tests, and agent model engineering investment is abandoned.

---

## Market Sizing — v2 (Pool-Based TAM)

The value-based pricing model (UNIT-ECONOMICS-BedrockVault.md) prices three
independent revenue pools: fine-tuned model protection, KB vector data protection,
and platform+guardrail base fees. TAM is therefore the sum of three independently
sized pools — not customer count × flat deal size.

All figures AUD at 1 USD = 1.55 AUD (May 2026 working rate).

---

### Pool 1 — Fine-Tuned Model Protection

Fine-tuned model protection is priced at 1–2%/month of original training cost.
Revenue is driven by enterprise ML compute spend on Bedrock customisation jobs.

| Input | Estimate | Source |
|---|---|---|
| AWS Bedrock enterprise customers (production) | 6,000–10,000 | AWS public statements, 20% of "tens of thousands" Bedrock users |
| Fraction with fine-tuned models in production | 10–15% (conservative) | Stated assumption — validatable in 5 discovery conversations |
| Customers with fine-tuned models | 600–1,500 | Derived |
| Average training cost per model | $50,000 USD | Mid-range — ranges from $10k (small fine-tune) to $500k+ (frontier) |
| Average models per customer | 2 | Conservative — enterprises typically run per-function models |
| Average protection fee | 1.5%/month × $50,000 USD × 2 = $1,550 USD/customer/month | Blended tier |
| **Pool 1 TAM (annual)** | **600–1,500 × $1,550 × 12 × 1.55 = $17.3M–$43.3M AUD** | |

**Conservative estimate (low end of adoption, low training cost):** ~$13.4M AUD ARR
**Central estimate:** ~$27M AUD ARR
**High end:** ~$43.3M AUD ARR

**Pool 1 TAM: $13.4M–$43.3M AUD ARR**

---

### Pool 2 — Knowledge Base Vector Data

KB vector data is priced at $30/GB/month. Revenue scales with data under management.
Re-indexing cost is $3,400+ per GB (Titan Embeddings) — the pain is measurable and
large.

| Input | Estimate | Source |
|---|---|---|
| Bedrock customers with active KBs | 6,000–10,000 | Production users — KBs are a core Bedrock capability |
| Fraction with material KB volume (>10GB) | 30–40% | Inferred — proprietary corpus enterprises |
| Customers with material KBs | 1,800–4,000 | Derived |
| Average GB indexed per customer | 50 GB | Mid-range: 5GB (small corpus) to 500GB (large doc library) |
| Monthly revenue per customer | 50 × $30 = $1,500 AUD/month | |
| **Pool 2 TAM (annual)** | **1,800–4,000 × $1,500 × 12 = $32.4M–$72M AUD** | |

**Note:** This pool grows automatically as enterprises index more documents —
no contract renegotiation required. $30/GB on a growing corpus is a compounding
revenue lever, not a fixed contract.

**Conservative (smaller corpus, lower count):** ~$19.4M AUD ARR
**Central estimate:** ~$43M AUD ARR
**High end:** ~$72M AUD ARR

**Pool 2 TAM: $19.4M–$72M AUD ARR**

---

### Pool 3 — Platform Base + Guardrail Protection

Platform base ($450/account/month) and guardrail protection ($75/guardrail/month)
are recurring fees on all production Bedrock accounts regardless of fine-tuning or KB volume.

| Input | Estimate | Source |
|---|---|---|
| Production Bedrock accounts (protected) | 6,000–10,000 | As above |
| Platform base revenue | 6,000–10,000 × $450 × 12 = $32.4M–$54M AUD | |
| Average guardrails per account | 3 | Conservative — compliance-driven accounts run multiple |
| Guardrail revenue | 6,000–10,000 × 3 × $75 × 12 = $16.2M–$27M AUD | |
| **Pool 3 TAM (annual)** | **$48.6M–$81M AUD** | |

**Conservative:** ~$32.4M AUD ARR (platform only, no guardrail uplift)
**Central estimate:** ~$62M AUD ARR
**High end:** ~$81M AUD ARR

**Pool 3 TAM: $32.4M–$81M AUD ARR**

---

### Total TAM — Sum of Three Pools

| Pool | Low | High |
|---|---|---|
| Pool 1 — Fine-tuned model protection | $13.4M | $43.3M |
| Pool 2 — KB vector data | $19.4M | $72M |
| Pool 3 — Platform + guardrails | $32.4M | $81M |
| **Total TAM** | **$65.2M AUD ARR** | **$196.3M AUD ARR** |

**TAM: $65M–$196M AUD ARR (current, 2026)**

Forward TAM (2028–2029 at current Bedrock adoption trajectory, 40–60% CAGR on
enterprise AI spend): **$200M–$600M AUD ARR**

**Confidence: Low** — Pool 1 is sensitive to fine-tuning adoption rate (10–15%
assumption). Pool 2 is sensitive to average corpus size. Pool 3 is more stable
(platform fees are fixed, guardrail count is observable from AWS documentation).
One discovery conversation that reveals average KB size or fine-tuning frequency
moves Pools 1 and 2 significantly.

**v2 methodology note:** This pool-based TAM is larger than the v1 figure
($50M–$112M AUD) because it correctly captures the revenue expansion dynamic
of value-based pricing — an enterprise growing its KB corpus or adding fine-tuned
models generates more revenue automatically, without renegotiation. The v1 flat
deal-size approach could not capture this.

---

### SAM — Serviceable Addressable Market

Starting from TAM central estimate (~$128M AUD ARR).

**Filter 1 — Geography:** Cloud product, globally reachable. No reduction.
→ $128M ARR

**Filter 2 — Channel reachability:** AWS Marketplace is theoretically global, but
discovery requires marketing presence, AWS relationships, and trust-building. With
no existing AWS ecosystem or DevOps community presence, founder-reachable segment
is ~10–20% of qualified market in years 1–3.
→ ~$12.5M–$25M AUD ARR

**Filter 3 — ICP:** Already applied in TAM pool estimates (production users,
regulated sectors). No further reduction.

**SAM: ~$12.5M–$25M AUD ARR**

**Confidence: Low** — channel reachability is the binding constraint and is
the most uncertain variable for a founder with no prior AWS ecosystem presence.

---

### SOM — Serviceable Obtainable Market (3–5 year horizon)

Blended ARPU from UNIT-ECONOMICS-BedrockVault.md: $2,879/month = $34,548/year
(40% Customer A / 35% Customer B / 20% Customer C / 5% Customer D mix).

| Year | Customers | ARR |
|---|---|---|
| 1 | 5–15 | $173k–$518k |
| 2 | 20–40 | $690k–$1.4M |
| 3 | 40–80 | $1.4M–$2.8M |
| 4 | 60–120 | $2.1M–$4.1M |
| 5 | 100–180 | $3.5M–$6.2M |

**5-year SOM: $3.5M–$6.2M AUD**

Note: SOM is conservative — it uses blended ARPU (Customer A–D mix). If the ICP
skews toward Customer C and D (more accessible via enterprise outbound), the SOM
ceiling is materially higher. A single 10-customer cohort of Customer C generates
$730k ARR.

Assumptions: founder-led GTM years 1–2; AWS Marketplace as primary channel;
no dedicated sales hire pre-revenue; ControlMonkey does not expand to Bedrock;
AWS does not add native Bedrock backup.

**Confidence: Low.** Both AWS-displacement assumptions are uncontrolled risks.

---

## Market Growth
**Expanding — aggressively.** AWS Bedrock is AWS's fastest-growing service
(re:Invent 2024). Enterprise AI spend growing at 40–60% CAGR. Compliance
obligations for AI auditability accelerating in regulated sectors.

**Counter-signal:** AWS expanding native backup to EKS already — Bedrock is
the logical next step. Market growth is real but the window is time-limited.

---

## Competitive Landscape

| Competitor | Config backup | Data backup | Restore | Bedrock-specific |
|---|---|---|---|---|
| ControlMonkey | Yes (30+ vendors) | No | Config only | No — but most likely to expand |
| Terraform / aws-ia | Yes (if IaC maintained) | No | Partial | No |
| AWS Backup | No | Yes (infra only) | Yes (infra only) | No |
| Veeam / Rubrik / N2W | No | Yes (infra only) | Yes (infra only) | No |
| AWS Config | Read-only | No | No | Partial |

**The gap:** No tool protects the full Bedrock resource graph with version history,
cross-region DR, and restore. Confirmed — not assumed.

**Most credible near-term threat: ControlMonkey.** Right philosophy, 30+ integrations,
AWS Marketplace presence. Expanding to Bedrock is a feature sprint for them.

---

## Weakest Assumption

The weakest assumption is **fine-tuning adoption rate** — the 10–15% of production
Bedrock users assumed to have fine-tuned models in production (Pool 1).

If adoption is 5% (half of conservative estimate): Pool 1 falls from $13.4M to $6.7M.
Total TAM low end: $59M AUD. SOM and unit economics are unaffected — if ML-heavy
customers simply don't exist at scale, Pool 1 revenue disappears but Pools 2 and 3
sustain the business.

If adoption is 25% (materially higher): Pool 1 rises to $33.4M+. Blended ARPU
skews toward Customer C/D, potentially doubling the SOM ceiling.

**This assumption is validatable in 5 discovery conversations with one direct question:**
"Do you currently run any custom fine-tuned models in Bedrock production?"

The second weakest assumption is average KB corpus size (Pool 2). Actual enterprise
KB sizes are unknown. A discovery conversation asking "how many GBs of documents do
you have indexed in your knowledge base?" closes this gap immediately.

---

## RunState-Specific Flags (not market-size issues — execution issues)

1. **No AWS ecosystem distribution.** RunState's distribution advantage (Leader
   channel, MSP relationships, Veeam credibility) does not transfer to DevOps and
   platform engineering buyers. Building that distribution from zero adds
   significant GTM execution risk on top of a hard technical build.

2. **Buyer profile does not overlap with RunState ICP.** UniFi MSPs are not AWS
   platform engineering teams. A portfolio approach divides attention at the most
   critical phase of RunState's design partner onboarding.

3. **Pivot cost is high.** Design partner momentum (Jason, Antony), agent model
   engineering, and empirical UniFi endpoint knowledge are specific to RunState.
   A pivot abandons all of it.

4. **Trademark must be resolved before any public activity.** "BedrockVault"
   conflicts with Amazon's "Amazon Bedrock" trademark. New product name required.

---

## Market Verdict
The market holds — and the pool-based methodology reveals it is larger than the
v1 estimate. TAM $65M–$196M AUD (current) with strong growth tailwinds. ARPU
per customer is ~18× higher than RunState ($34,548 vs $1,932/year). The 5-year
SOM is $3.5M–$6.2M AUD — venture-trackable, not yet venture-scale without
expansion beyond AWS Bedrock (Azure AI Studio, Vertex AI).

**The case for proceeding to discovery:** conduct 10 interviews with engineering and
platform teams running Bedrock in production before any capital or engineering commitment.
Do not proceed past discovery without confirming: (1) pain is urgent enough to buy now,
(2) willingness to pay at stated price tiers, (3) procurement path (AWS Marketplace vs.
direct), (4) fine-tuning adoption rate and average KB corpus size (closes the two weakest
assumptions in one conversation).

**The case for not pivoting yet:** RunState has confirmed pain (ADITS conversation),
approaching design partners (Jason, Antony), and a distribution channel (Leader).
BedrockVault has a confirmed market but unconfirmed pain urgency for the specific
buyer. Pivot only after 10 discovery conversations validate urgency.

**TAM implication for unit model:** The three pools should be sized independently in
any discovery conversation. Ask about: (1) number of fine-tuned models in production
and approximate training compute cost; (2) total GB indexed across all knowledge bases;
(3) number of guardrails per account. These three data points calibrate all three pools
simultaneously.
