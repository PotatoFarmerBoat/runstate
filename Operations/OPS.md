# O1 — Operations & Finance

> Status: Wireframe — populate as the business grows
> Last updated: May 2026

## Legal — Do Before First Paying Customer

| Item | Action | Status |
|---|---|---|
| Employment contract IP clause | Lawyer review — confirm side project is clear of Veeam IP obligations | 🔴 Open (OI-01) |
| ABN registration | Register sole trader or Pty Ltd | Open |
| Business structure | Sole trader for MVP; Pty Ltd before first paying customer | Open |
| Terms of Service | Draft with lawyer — data handling is critical (MSP client configs) | Open |
| Privacy Policy | Required before launch | Open |
| Cyber insurance | Public liability + professional indemnity | Open |

Legal rules:
- Never build under Veeam brand, domain, or infrastructure
- Never use Veeam customer data, internal tools, or proprietary information
- This business is structurally separate from Zac's Veeam employment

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

### COGS at 500 controllers (Phase 2 scale)

| Item | Monthly cost AUD |
|---|---|
| Azure Functions (consumption) | ~$40 |
| Azure Blob Storage | ~$15 |
| Azure PostgreSQL Flexible Server | ~$65 |
| Azure Service Bus | ~$10 |
| Azure Bandwidth | ~$30 |
| Clerk (auth) | ~$25 |
| **Total COGS** | **~$185** |

At $49/month average (Starter): COGS = $0.37/controller-month = 80%+ gross margin
Break-even: ~6 Starter customers or ~2 Growth customers

### Indicative 12-Month P&L (placeholder — build as spreadsheet)

| Month | Customers | MRR | COGS | Gross Profit | Net |
|---|---|---|---|---|---|
| 1 | 0 | $0 | $185 | -$185 | -$435 |
| 3 | 3 | $447 | $200 | $247 | -$3 |
| 6 | 10 | $1,490 | $220 | $1,270 | $1,020 |
| 9 | 25 | $3,725 | $280 | $3,445 | $3,195 |
| 12 | 50 | $7,450 | $400 | $7,050 | $6,800 |

## Tooling Stack

| Tool | Purpose | Cost | Status |
|---|---|---|---|
| GitHub | Code hosting + CI/CD | Free | Set up at project start |
| Azure | Infrastructure | Pay-as-you-go | OI-04 — not yet set up |
| Clerk | Authentication | $25/mo | Set up when dashboard goes live |
| Stripe | Billing | 1.7% + $0.30/txn | Set up at Phase 2 launch |
| Xero | Accounting | $35/mo | Set up when first invoice |
| HubSpot Free | CRM (design partners) | Free | Set up when design partner program starts |
| Slack | Internal + alert testing | Free | |
| Claude Pro | AI development | $35/mo | Active |

## Administrative Checklist (Phase 1)

- [ ] Register ABN
- [ ] Open business bank account (separate from personal)
- [ ] Register domain (primary + backup)
- [ ] Set up Google Workspace or M365 for business email
- [ ] Set up GitHub organisation account
- [ ] Create Azure subscription (OI-04)
- [ ] Configure Clerk production tenant
- [ ] Set up Stripe account
- [ ] Set up Xero (month 2–3)

## Placeholders — Build These Later

- [ ] Detailed 12-month financial model (spreadsheet)
- [ ] MSP pipeline tracker (design partner → paying customer)
- [ ] Payroll / contractor setup (when developer added — OI-07)
- [ ] Tax obligations (GST registration threshold, BAS schedule)
- [ ] Insurance specifics (quantum, provider, renewals)
- [ ] Investor readiness checklist