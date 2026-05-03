# P2 — GTM & Sales

> Status: Wireframe — populate as design partner conversations happen
> Last updated: May 2026
> Source for market sizing: UCG-Financial-Assumptions-Register-v1.0 (Reference/). Confidence ratings per that document.

## Market Sizing — Australian and Global

### Summary

| Market scenario | Addressable MSPs | SAM (AUD ARR) | Confidence | Key caveat |
|---|---|---|---|---|
| UniFi — Australia | ~300–500 MSPs | ~$536k | ESTIMATED | MSP count is weakest assumption — needs Leader validation |
| UniFi — Global | 5k–15k MSPs | $15–30M | ESTIMATED | 100k–300k business deployments globally |
| Meraki — Australia (Phase 3) | ~500–1,500 MSPs | $2.2–7.2M | ESTIMATED | More mature, more competitive channel than UniFi |
| Meraki — Global (Phase 3) | ~40k–80k MSPs | $18–57M | ESTIMATED | 5M confirmed networks (Cisco, Sept 2024) |
| Combined platform (Phase 4) | ~65k MSPs total | $80–200M+ | DIRECTIONAL | Requires Phase 3 validation first |

### The Critical Unvalidated Assumption

The Australian UniFi MSP count drives the entire Phase 1 revenue model. "Several hundred active UniFi MSPs" is an inference from the Leader channel structure — not a confirmed figure. It determines whether AUS SAM is $500k or $5M+.

**Validation approaches (priority order):**
1. **Ben Klason, Director of Enterprise, Leader** — holds the registered partner count. One call closes this gap. Also step 3 in GTM sequence. (OI-12)
2. UWC expo attendance as proxy — Perth ~1,000 attendees, ~30–40% estimated MSP = 300–400
3. LinkedIn: 'UniFi' + 'managed services' + 'Australia' — 20 minutes, floor figure only
4. First 5 design partner conversations — each will name other MSPs they know
5. Enlyft Australia filter, company type 'managed services'

### Macro Market Signal — Ubiquiti

| Metric | Value | Confidence |
|---|---|---|
| Ubiquiti FY2025 total revenue | $2.574B | CONFIRMED |
| Ubiquiti TTM revenue (Dec 2025) | $2.972B (38% YoY growth) | CONFIRMED |
| Ubiquiti market cap (Apr 2026) | $56.02B | CONFIRMED |
| Global NCCM market size (2024) | $2.73B → $6.02B by 2033 (9.1% CAGR) | CONFIRMED |
| NCCM incumbent gap | All incumbents (SolarWinds, ManageEngine, Auvik) are SSH/CLI-based — none read UniFi or Meraki controller API layer | CONFIRMED |

---

## Pricing Model

| Tier | Controllers | AUD/month | Annual (2mo free) | Gross margin |
|---|---|---|---|---|
| Starter | 1–5 | $49 | $490 | ~80% |
| Growth | 6–20 | $149 | $1,490 | ~83% |
| Pro | 21–50 | $349 | $3,490 | ~85% |
| Scale | 51–100 | $599 | $5,990 | ~87% |
| Enterprise | 100+ | Custom | Custom | ~90%+ |

Overage: $0.50/controller/month above tier ceiling.

Pricing to validate with design partners:
- [ ] Is $49 Starter right for 1–5 controller MSPs?
- [ ] Per-controller vs per-site preference?
- [ ] Annual prepay attractiveness at 2-month discount?
- [ ] Is Growth → Pro jump too steep?

## GTM Phases

### Phase 1 — Design Partners (Now → Month 6)

Goal: 5–10 MSPs using the product free. At least 1 willing to pay at Phase 2 launch.
Channel: Zac's Veeam network (2-degrees).

Outreach: Direct personal 1:1. Frame: "I'm building something for MSPs managing UniFi. Can I get your feedback?"
Lead with pain: "Have you ever had a client call you because someone changed a firewall rule and took the network down?"
Do NOT lead with price or compliance yet.

Design partner criteria:
- MSP managing 5+ UniFi controllers for clients
- At least one client in healthcare, education, or government
- Willing to connect to a real (or test) controller
- Willing to give honest feedback

Target: 5 conversations booked within 30 days of MVP being demoable.

### Phase 2 — Community + Consultant Channel (Month 6–18)

- r/Ubiquiti, r/msp — answer questions, build credibility first
- Cyber consultants: CyberCX, Tesserent, Cliffside, Sekuro — get on their Essential Eight tooling recommendation list
- SEO targets: "UniFi config backup", "UniFi change management MSP", "Essential Eight network backup"

### Phase 3 — Leader Channel (Post 10 paying customers)

Leader = exclusive Elite Ubiquiti distributor in Australia. Launched formal UniFi MSP channel July 2025.
Do NOT approach until 10+ paying customers. Offer revenue share on referrals.

## Sales Motion

1. Discovery call (~30 min): How many controllers? Regulated clients? Any config incidents?
2. Demo (~20 min): Live change detection, diff, alert
3. Design partner offer: Free access for 6 weeks in exchange for weekly feedback
4. Convert to paid: 30% founding customer discount at Phase 2 launch

## Competitive Positioning

vs DIY scripts: "Scripts don't wake you up at 2am when a firewall rule changes. We do."
vs SolarWinds NCM: "$1,700/month and reads switch CLI — doesn't understand UniFi's controller layer."
vs BackupMeraki (Meraki conversations): "Backup + diff + change alerts + compliance packs. Same price."

## Target Customer Profiles

Primary — Compliance-Pressured MSP:
- 2–10 staff, $500k–$3M revenue, 10–50 UniFi client sites
- At least one healthcare/education/gov client
- Has received Essential Eight assessment
- Pain: "I need to prove configs are protected and auditable"

Secondary — Incident-Scarred MSP:
- Had a config change cause outage or security event
- Pain: "I need to know immediately when something changes"

Tertiary — Scale-Building MSP:
- Adding 2–5 new UniFi clients per quarter
- Pain: "I need tooling that scales without adding headcount"

## Metrics

| Metric | Target | Current |
|---|---|---|
| Design partners onboarded | 10 | 0 |
| Controllers connected | 50 | 0 |
| Paying customers (Phase 2) | 10 | 0 |
| MRR | $5,000 | $0 |
| NPS (design partners) | >50 | N/A |
| Churn rate | <5%/mo | N/A |

## PLACEHOLDER — Populate After Design Partner Conversations

- [ ] Common objections and responses
- [ ] Pricing sensitivity findings
- [ ] Feature requests not in Phase 1
- [ ] Industries with strongest interest
- [ ] Decision-maker title