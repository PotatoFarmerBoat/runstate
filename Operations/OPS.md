# O1 — Operations & Finance

> Status: Wireframe — populate as the business grows
> Last updated: May 2026

## Legal — Do Before First Paying Customer

| Item | Action | Status |
|---|---|---|
| Employment contract IP clause | Conor McNair reviewed informally — no IP conflicts with current scope | ✅ Resolved (OI-01) |
| ABN registration | Register sole trader or Pty Ltd | Open |
| Business structure | Sole trader for MVP; Pty Ltd before first paying customer (Gate 0) | Open — OI-09 |
| Terms of Service | Draft with lawyer — data handling is critical (MSP client configs) | Open |
| Privacy Policy | Required before launch | Open |
| Cyber insurance | Public liability + professional indemnity | Open |

Legal rules:
- Never build under Veeam brand, domain, or infrastructure
- Never use Veeam customer data, internal tools, or proprietary information
- This business is structurally separate from Zac's Veeam employment
- OI-01 clearance is scope-specific — re-engage Conor McNair if scope changes materially

## Governance Gates

> Governed by Household Entrepreneurial Governance v1.0.
> A board pack is required before proceeding past any gate below.

| Gate | Trigger | Status |
|---|---|---|
| Gate 0 — Incorporation | Pty Ltd incorporated before first paying customer | ✅ Resolved — OI-01 cleared by Conor McNair; MSP outreach unblocked |
| Gate 1 — Design partner | Phase 1 MVP demoable; 5 conversations booked | Open |
| Gate 2 — First revenue | 1+ paying customer committed | Open |
| Gate 3 — Scale | 10+ paying customers; MRR >$5,000 | Open |

### Board Pack Template

Each board pack must include (one page max):
1. Gate name and the specific decision being requested
2. Capital at risk — total to date + new commitment
3. Opportunity cost — capital expressed as reference portfolio equivalent
4. Time committed — hours in household terms (evenings/weekends), not weekly totals
5. What we have learned since the last gate
6. Kill criteria status
7. Recommendation (proceed / modify / stop) with one-sentence rationale

---

## Finance Model

> Source: Financial-Assumptions-Register-v1.0 (Reference/). Confidence ratings per that document.

### Startup Capital Requirements — Solo Path

Cash to first paying customer is low. The solo Claude Code build path has dramatically lower capital requirements than a hired-engineer model.

| Item | Estimated cost (AUD) | Confidence |
|---|---|---|
| Lawyer — IP clause review (OI-01) | $400–800 | CONFIRMED — ✅ resolved via Conor McNair |
| Hardware delta (2–3 APs + switch) | $500–1,200 | CONFIRMED — UDM already owned |
| HostiFi/UniHosted test account (3–4 month build) | $27–80 | CONFIRMED |
| Domain registration (.com.au + .com) | $30–80 | ESTIMATED |
| Pty Ltd incorporation | $500–1,000 | ESTIMATED |
| Accounting setup (Xero + accountant, first year) | $500–1,000 | ESTIMATED |
| Azure tenant setup | $0 | CONFIRMED — pay-as-you-go, $200 AUD credits on new account |
| Entra External ID | $0 to 50k MAU | CONFIRMED — free tier more than sufficient at MSP scale |
| **Total cash to first paying customer** | **~$2,000–5,000 AUD** | ESTIMATED |

Zac's time is sweat equity — not a cash cost. Pre-revenue monthly burn is ~$60–100/month (Claude Pro + miscellaneous). Cash is not the constraint — time is.

### COGS — Per Controller (Steady State)

| Component | Per controller/month (AUD) | Confidence |
|---|---|---|
| Compute / polling | $0.05–0.50 | CONFIRMED |
| Storage (snapshots + DB) | $0.01–0.05 | CONFIRMED |
| Alerting / notifications | $0.01 | CONFIRMED |
| Support (amortised) | $0.50–1.50 | CONFIRMED — dominant line; free to ~50 customers, then ~$500–700/month part-time |
| Infrastructure overhead | $0.10–0.30 | ESTIMATED |
| **Total COGS per controller** | **$0.67–2.35** | CONFIRMED — weighted avg ~$1.00–1.50 at steady state |

### COGS — Azure Infrastructure at 500 Controllers

| Azure component | AUD/month | Notes |
|---|---|---|
| Azure Functions (Consumption) | ~$0 | Within free tier at 500 controllers |
| Azure Functions Premium (API tier) | $100–150 | User-facing endpoints only — eliminates cold start |
| Azure Service Bus | $10–15 | Alert dispatch queue |
| Azure Blob Storage | $5–10 | Change-triggered snapshots only |
| Azure PostgreSQL Flexible Server | $50–80 | B2s tier — handles hundreds of controllers |
| Azure Static Web Apps | $0 | Free tier covers MVP frontend |
| Monitoring / App Insights | $10–20 | Logging and tracing |
| **Total infrastructure (500 controllers)** | **~$175–275/month** | $0.35–0.55 per controller/month |

### Gross Margin by Tier

| Tier | Price | Gross margin | Confidence |
|---|---|---|---|
| Starter ($49, 1–5 controllers) | $49/month | ~80% | CONFIRMED |
| Growth ($149, 6–20 controllers) | $149/month | ~83% | CONFIRMED |
| Pro ($349, 21–50 controllers) | $349/month | ~85% | CONFIRMED |
| Scale ($599, 51–100 controllers) | $599/month | ~87% | CONFIRMED |
| At 500 controllers total | — | ~85–87% | CONFIRMED |
| At 2,000 controllers total | — | ~88–90% | ESTIMATED |

### Revenue Milestones (TARGETS — no acquisition model behind these yet)

| Milestone | Target MRR | Implied customers | Notes |
|---|---|---|---|
| Month 6 | First paying customer | ~$49–149/mo | Design partner converts at Phase 2 launch |
| Month 12 | $10k MRR | ~67–200 MSPs | Implies ~100 controllers at Growth tier average |
| Month 24 | $50k MRR | ~330–1,000 MSPs | Requires community or Leader channel activating |
| Month 36 | $100k MRR | ~670–2,000 MSPs | Phase 3 territory — Meraki connector likely needed |

These milestones require customer acquisition rate, conversion rate, and churn assumptions before they can be validated. See gap register (Reference/Financial-Assumptions-Register-v1.0.docx).

### Key Modelling Gaps (Critical)

| Gap | Why it blocks | First action |
|---|---|---|
| AUS UniFi MSP count | Determines whether AUS SAM is $500k or $5M+ | Call Ben Klason, Leader (OI-12) |
| Customer acquisition rate | Revenue milestones cannot be validated without this | Design partner conversations + Leader call |
| Churn rate assumption | Zero churn assumed implicitly — 3% monthly at $10k MRR = $300/month lost | Use 2–5% industry benchmark until validated |

Full gap register: `Reference/Financial-Assumptions-Register-v1.0.docx`

## Tooling Stack

| Tool | Purpose | Cost | Status |
|---|---|---|---|
| GitHub | Code hosting + CI/CD | Free | 🟠 Org being created 2026-05-16 — github.com/runstate-one (corrected from earlier `RunState` claim which was held by an unrelated party — see OI-19). Existing repo at github.com/PotatoFarmerBoat/unifi-config-guard to migrate as part of Sprint 5 rebrand cleanup. |
| Azure | Infrastructure | Pay-as-you-go | ✅ Active — ucg-dev resource group, Australia East. Function App deployed. CI/CD green. |
| Entra External ID | Authentication | Free to 50k MAU | ✅ Active — tenant: runstate.onmicrosoft.com. App registration: RunState Dashboard. MFA CA policy enabled. |
| Neon | Dev PostgreSQL | Free tier (0.5GB) | ✅ Active — project: runstate-dev. Replace with Azure PostgreSQL AUS East at first design partner. |
| Stripe | Billing | 1.7% + $0.30/txn AUD | Set up at Phase 2 launch |
| Xero | Accounting | $35/mo | Set up at first invoice |
| HubSpot Free | CRM (design partners) | Free | Set up when design partner program starts |
| Slack | Internal + alert testing | Free | ✅ Active — Slack alerts verified end-to-end |
| Claude Pro | AI development | $35/mo | ✅ Active |
| HostiFi / UniHosted | Hosted controller compatibility testing | $9–20/mo | Set up before design partner onboarding — critical for connector validation against non-UDM controllers |

## Administrative Checklist (Phase 1)

- [ ] Register ABN
- [ ] Open business bank account (separate from personal)
- [x] Register domain — RunState.one registered 2026-05-06
- [x] Business email — accounts@runstate.one (shared mailbox in simandl.com.au M365). Migrate to dedicated runstate.one tenancy before first paying customer (OI-17).
- [x] Set up GitHub organisation — github.com/runstate-one created 2026-05-16 under PotatoFarmerBoat (corrected from the earlier `RunState` claim which was held by an unrelated party — see OI-19)
- [x] Create Azure subscription — ucg-dev, Australia East, runstate.one tenancy 2026-05-07
- [x] Configure auth tenant — Entra External ID, runstate.onmicrosoft.com, MFA enabled 2026-05-07
- [ ] Set up Stripe account
- [ ] Set up Xero (month 2–3)

## Placeholders — Build These Later

- [ ] Detailed 12-month financial model (spreadsheet)
- [ ] MSP pipeline tracker (design partner → paying customer)
- [ ] Payroll / contractor setup (when developer added — OI-07)
- [ ] Tax obligations (GST registration threshold, BAS schedule)
- [ ] Insurance specifics (quantum, provider, renewals)
- [ ] Investor readiness checklist