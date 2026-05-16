# Market Intelligence — RunState
> Last updated: 2026-05-13

## Target Customer

**Primary ICP:** Australian MSPs managing 5–100 UniFi controllers for SMB,
healthcare, education, or government clients. Typically 2–10 staff,
$500k–$3M revenue. At least one compliance-sensitive client (Essential Eight,
APRA CPS 234) OR a history of config-related incidents.

Three validated sub-personas (ranked by urgency):
1. **Compliance-Pressured MSP** — has received an Essential Eight assessment;
   needs an auditable config change trail to put UniFi in front of regulated clients
2. **Incident-Scarred MSP** — a config change caused an outage and a client
   called before the MSP knew; needs real-time detection
3. **Scale-Building MSP** — growing UniFi practice; senior engineer is the
   single point of failure for all 30+ client configs; tooling is the only lever

Source: GTM.md ICP section + ADITS conversation (MSP-Conversations.md #001,
2026-05-09). Field calibration: at multi-team MSPs, the pain splits — projects
team owns provisioning (config persona), L2 helpdesk owns troubleshooting
(incident persona). Decision-maker is a manager or practice lead, not either
of these roles.

---

## Market Sizing

### TAM — Total Addressable Market

**Definition (AUS-first):** All Australian MSPs that could pay for UniFi
config change management — regardless of ICP qualification.

#### Bottom-up (primary)

| Input | Estimate | Source |
|---|---|---|
| Total Australian MSPs | 3,000–4,500 | Population-scaled from ~40,000 US MSPs (1/13 population ratio, adjusted for AUS outsourcing density) |
| Fraction with meaningful UniFi practice | 8–13% | Inferred from Leader channel structure; UWC expo proxy (~1,000 attendees, ~30–40% MSP = 300–400 MSPs) |
| **AUS UniFi MSPs** | **300–500** | **Inferred — not confirmed. Weakest input in this analysis. OI-12 (Ben Klason) closes this.** |

Blended ARPU from GTM.md pricing tiers (estimated tier distribution):

| Tier | % of MSPs | Price/mo | Weighted |
|---|---|---|---|
| Starter (1–5 controllers) | 40% | $49 | $19.60 |
| Growth (6–20 controllers) | 40% | $149 | $59.60 |
| Pro (21–50 controllers) | 15% | $349 | $52.35 |
| Scale (51–100 controllers) | 5% | $599 | $29.95 |
| **Blended ARPU** | | | **~$161/mo ($1,932/yr)** |

**AUS TAM (bottom-up):** 400 MSPs (midpoint) × $161/mo × 12 = **~$773k ARR**
Range: 300 × $89 (conservative ARPU, Starter-heavy) = **$320k** →
       500 × $161 = **$966k**
**Central estimate: ~$640k–$820k AUD ARR**

#### Top-down (corroborative)

| Input | Value | Source |
|---|---|---|
| Global NCCM market (2024) | $2.73B USD | Published market research |
| Ubiquiti TTM revenue (Dec 2025) | $2.972B USD (+38% YoY) | Ubiquiti investor disclosures |
| Est. AUS share of Ubiquiti revenue | ~3–4% | GDP/market-weight proxy |
| AUS Ubiquiti hardware revenue | ~$90M–$120M AUD | Derived |
| MSP-managed fraction of AUS deployments | 15–25% | Inferred from channel structure |
| Config mgmt software ≈ 5–10% of hardware spend | — | Networking software rule of thumb |
| **AUS TAM (top-down)** | **$0.7M–$3M AUD** | Directional corroboration |

**Primary approach: bottom-up.** Top-down is too dependent on opaque Ubiquiti
revenue splits and MSP-managed fraction estimates. Bottom-up uses a verifiable
customer count with known pricing.

**Confidence: Low.** The 300–500 MSP count is unvalidated. Ben Klason
(Leader, OI-12) can close this gap in one call. If the true number is 150,
the TAM halves. If it's 800+, the upside is materially larger.

---

### SAM — Serviceable Addressable Market

Starting from TAM (400 MSPs, $773k ARR baseline). Filters applied in sequence:

**Filter 1 — Geography (Australia only)**
TAM is already Australian. No reduction.
→ 400 MSPs / $773k ARR

**Filter 2 — Channel reachability**
SaaS with online onboarding + Leader distributor channel covers all AUS
geographies. Subtract ~10% for MSPs locked into a single-vendor tooling stack
or philosophically opposed to third-party SaaS on network infrastructure.
→ ~360 MSPs / ~$695k ARR

**Filter 3 — ICP qualification**
Exclude: single-client IT managers (not MSPs), home-lab-only shops, practices
with fewer than 3 client controllers. Approximately 30% reduction.
→ **~252 MSPs**

**SAM: ~250 MSPs → ~$485k AUD ARR**
Range: $340k (conservative ARPU, smaller MSP skew) – $620k (high ARPU, Pro-heavy)

**Confidence: Low.** Both the MSP count and the tier-distribution assumption
are unvalidated. First design partner conversations will sharpen this
significantly — even 5 conversations will reveal the real distribution.

---

### SOM — Serviceable Obtainable Market (3–5 year horizon)

**Assumptions driving the share estimate:**
- Founder-led GTM through Year 2; no dedicated sales hire pre-revenue
- Leader channel opens at ~10 paying customers (GTM.md Phase 3 gate)
- Community-led acquisition (r/homelab, r/Ubiquiti, r/msp, Veeam network)
  — no paid marketing in Year 1–2
- Home lab free tier as organic funnel (OI-38) seeding MSP champion pipeline
- Year 3: early international beachhead (NZ, UK) as SAM extension
- No direct competitor means no switching friction — but also no
  market-education shortcut (buyers don't know they need this yet)

**Comparable benchmark:**
BackupMeraki reached commercial viability as a niche config management tool
for Meraki MSPs — validates willingness to pay for purpose-built tooling.
Auvik (broader monitoring, larger team, multi-vendor) hit ~$3M ARR within
3 years from a much larger addressable market. Neither is a direct comp;
both inform the ceiling and trajectory.

**Year-by-year SOM:**

| Year | AUS MSPs | Intl MSPs | Total | Blended ARPU | Approx. ARR |
|---|---|---|---|---|---|
| 1 | 5–15 | 0 | 5–15 | $149 | ~$9k–$27k |
| 2 | 25–40 | 0–5 | 25–45 | $149 | ~$45k–$80k |
| 3 | 50–70 | 10–20 | 60–90 | $161 | ~$116k–$174k |
| 4 | 75–100 | 30–50 | 105–150 | $161 | ~$203k–$290k |
| 5 | 100–130 | 60–100 | 160–230 | $161 | ~$309k–$444k |

**5-year SOM: ~$310k–$445k AUD ARR (AUS + early international)**

**Confidence: Low.** Highly sensitive to GTM execution speed, Leader channel
activation timing, and international landing pace.

---

## ⚠️ SOM Viability Flag

> **At full 5-year SOM capture (optimistic): ~$310k–$445k AUD ARR.**
> **The AUS SAM ceiling is ~$485k — meaning 100% AUS penetration still does
> not reach venture scale on its own.**

What this means in plain terms:

**As a profitable indie/lifestyle SaaS:** AUS alone is sufficient. $300k–$400k
ARR at 80%+ gross margin = $240k–$320k gross profit before operating expenses.
A solo founder can run this profitably. This is a real and viable outcome.

**As a venture-scale business:** AUS is the proof-of-concept market, not the
destination. The global UniFi MSP TAM ($15M–$30M ARR for 5k–15k global MSPs)
is where scale lives. **Meraki Phase 3 is off the table** — see Key Decisions
Log 2026-05-13. The $18M–$57M Meraki TAM is no longer part of the runway.
Global UniFi-only is the ceiling.

**The Product.md Phase 3 gate of $500k ARR run rate** implicitly requires
either >100% AUS market penetration (impossible) or meaningful international
expansion by Year 3–4. The current roadmap does not make this explicit — it
should.

**The architecture already supports international** (multi-tenant, Azure AUS
East with global reachability, no geo-locking in the stack). The GTM plan
needs an explicit international lane by Year 2, not Year 3.

This does not change the case for building Phase 1 in AUS. AUS is exactly
the right proof-of-concept market: Zac's network, Essential Eight angle,
Leader channel, complete white space. The implication is: **treat global
expansion as a Phase 2 GTM priority, not a Phase 3 stretch goal.**

---

## Market Growth

**Assessment: Expanding — with accelerating tailwinds specific to Australia.**

| Signal | Evidence | Confidence |
|---|---|---|
| Ubiquiti revenue growth | +38% YoY TTM Dec 2025, $2.972B total | Confirmed |
| NCCM market CAGR | 9.1% to 2033 ($2.73B → $6.02B global) | Confirmed |
| Leader formal MSP channel | Launched July 2025 — first structured AUS UniFi MSP programme | Confirmed |
| Essential Eight scope expansion | ACSC mandates tightening; network config evidence increasingly required | Confirmed (public policy) |
| MSP market global CAGR | ~13% (IBIS World aggregate) | Medium |

**Key market catalyst:** Leader's formal UniFi MSP channel (July 2025) is
a structural change. Ubiquiti is deliberately building an organised AUS MSP
community. RunState entering 12 months later is early-channel timing.

---

## Competitive Landscape

| Competitor | Price point (AUD/mo) | Positioning | UniFi coverage |
|---|---|---|---|
| DIY scripts | Free | Self-built SSH/API config backup | No alerting, no restore, no compliance output. Zero support. |
| Oxidized (open source) | Free | CLI/SSH config versioning | Community SSH scraper for UniFi — fragile, not controller-API-aware, no restore. |
| SolarWinds NCM | ~$1,700+ | Enterprise multi-vendor config mgmt | CLI/NETCONF-based. No UniFi controller API. 10–35× RunState price point. |
| ManageEngine NCM | ~$200–$500 | Mid-market multi-vendor | CLI-based. No UniFi controller API. Enterprise-focused. |
| Auvik | ~$150+ | Network monitoring SaaS | Strong MSP motion. Not config change management. No native UniFi diff/restore. |
| BackupMeraki | Unknown (private) | Meraki config backup + versioning | Meraki only — validates: MSPs pay for purpose-built config tooling. |

**The gap RunState targets:** No commercially available, controller-API-native
tool provides: UniFi change detection + semantic diff + alert + versioned
snapshot + point-in-time restore + compliance evidence packs. This gap is not
a feature lag in incumbents — it is architecturally impossible for CLI-based
tools to fill. They cannot read the UniFi controller API layer.

**Moat:** First-mover with structural differentiation. The connector schema
library (packages/diff-engine/src/schemas/), empirically-tested write-path
knowledge (GTM.md restore qualification table), and customer config history
data (blobs) are all durable advantages. A copycat can build the connector
in weeks; reproducing a year of schema refinement and customer data is not
trivial.

---

## Market Verdict

The Australian UniFi MSP market is real, uncontested, and growing — but it
is small. Full AUS capture is approximately $640k–$820k AUD ARR. That makes
AUS an excellent proof-of-concept market and a natural first commercial win,
but not the destination for a venture-scale business.

**The case for building is strong:**
- **No direct competitor** — RunState enters a genuinely vacant category, not
  a crowded one. The structural gap is confirmed, not assumed.
- **Market is growing fast** — 38% Ubiquiti revenue growth and Leader's formal
  MSP channel are structural tailwinds that compound, not one-off signals.
- **Pain converts to ROI immediately** — at $150/hr senior engineer time and
  10 UniFi incidents/year, the cold-start investigation cost is ~$3,000/year
  per MSP. RunState at $149/mo = $1,788/year. Positive ROI on first incident.
- **Compliance is a hard gate** — Essential Eight mandates mean regulated
  clients cannot deploy UniFi without config audit evidence. RunState converts
  deals that currently default to Cisco/Meraki.

**For SOM to be achievable at the high end:**
1. **Ben Klason (OI-12) must happen** — the 300–500 MSP count is the
   single biggest unknown. One call changes the entire model.
2. **International expansion by Year 2–3** — NZ, UK, Canada, and US
   beachhead markets face the same structural gap. Architecture supports
   this from day one.
3. **Leader channel is the distribution multiplier** — direct outreach alone
   cannot penetrate 100+ AUS MSPs in a reasonable timeframe.
4. ~~**Meraki Phase 3 is the venture-scale event**~~ — **Cancelled 2026-05-13.**
   Meraki is declining (rolling into Cisco Catalyst); config management is
   handled natively by Cisco; no MSP tooling gap exists. The $18M–$57M TAM
   is removed from the model. Global UniFi-only ($15M–$30M ARR) is the ceiling.
   Multi-vendor expansion, if it occurs, must target a different platform.
