# Planning/OPS.md — Operations, Finance & Legal

> Status: Wireframe — update as the business progresses.
> Last updated: May 2026

---

## Legal

### Employment contract — CRITICAL (OI-01)
Side project IP clause requires lawyer review before first paying customer. One hour consult with Victorian employment lawyer (~$400–700). Get written advice. Do this before charging anyone money.

### Business structure (WIREFRAME — decision needed)
- Sole trader initially (simpler, faster)
- Pty Ltd before handling client credentials at scale / when first paying customer
- Consult accountant on timing

### Contracts (WIREFRAME — needed before paying customers)
- Terms of Service: data processing, liability, SLA
- Data Processing Agreement (DPA): required for healthcare/government clients
- Privacy Policy: required for any data processing

---

## Finance

### COGS (Azure serverless, 500 controllers)

| Component | AUD/month |
|---|---|
| Azure Functions (Consumption) | ~$0 |
| Azure Functions Premium (API) | $100–150 |
| Azure Service Bus | $10–15 |
| Azure Blob Storage | $5–10 |
| Azure PostgreSQL Flexible Server | $50–80 |
| Monitoring / App Insights | $10–20 |
| Support (amortised) | $500–750 |
| **Total COGS** | **~$675–1,025** |

Per-controller COGS: ~$1.35–2.05. Target gross margin: 80–87%.

### Revenue milestones
| Milestone | Target |
|---|---|
| First paying customer | Month 6 |
| $10k MRR | Month 12 |
| $50k MRR | Month 24 |
| $100k MRR | Month 36 |

### COGS Tracking (update monthly once live)

| Month | Azure bill | Other | Total COGS | Controllers managed | Per-controller |
|---|---|---|---|---|---|
| [placeholder] | | | | | |

---

## Tooling Stack

| Purpose | Tool | Status |
|---|---|---|
| Code hosting | GitHub (private repo) | Set up when build starts |
| Cloud infrastructure | Azure (Australia East) | OI-04 — not yet |
| Auth | Clerk | When dashboard ready |
| Error tracking | Sentry | Phase 1 end |
| Uptime monitoring | Azure Application Insights | Included in Azure |
| Customer support | TBD | Phase 2 |
| Accounting | Xero | First paying customer |
| Payments | Stripe (AUD) | When pricing launches |

---

## Admin Checklist (Before First Paying Customer)

- [ ] OI-01: Employment lawyer — IP clause signed off
- [ ] OI-02: Domain registered
- [ ] OI-04: Azure tenant configured (Australia East)
- [ ] Business email set up
- [ ] GitHub repo (private)
- [ ] Stripe account created (AUD)
- [ ] Xero activated
- [ ] Basic Terms of Service drafted
- [ ] Privacy Policy drafted
- [ ] ABN registration (if Pty Ltd)
