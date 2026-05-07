# Planning/PRODUCT.md — Product Roadmap

> Status: Active — Phase 1 backend complete, dashboard live, awaiting first design partner.
> Last updated: 2026-05-08

---

## Phase 1 — Diff & Alert MVP (Months 0–3)
**Goal:** Know immediately when a client's UniFi config changes.

### Definition of done
- [x] Connector authenticates against UDM (cookie session) — 2026-05-03
- [x] Poller fetches all key config endpoints on 15-minute schedule — 2026-05-06, 8/8 endpoints verified live
- [x] Raw JSON diff detects changes between polls — 2026-05-06, 13 tests
- [x] Semantic diff produces human-readable change descriptions — 2026-05-06, 32 tests, severity model
- [x] Slack alert fires within 15 minutes of any config change — 2026-05-06, end-to-end verified
- [x] Config snapshots written to Azure Blob Storage (self-describing format with metadata envelope) — 2026-05-06
- [x] Basic dashboard: list of recent changes per controller — 2026-05-08, sign-in verified
- [ ] First design partner MSP onboarded (free access)
- [x] Tested against home lab UDM with deliberate config changes — 2026-05-06, firewall rule add/remove detected and alerted

### Explicitly NOT in Phase 1
Backup restore, immutable storage, pricing/billing, compliance evidence packs, PSA integrations, Meraki support.

---

## Phase 2 — Backup & Restore (Months 3–6)
**Goal:** Restore a client's config in minutes. Launch pricing.

### Key deliverables
- [ ] One-click restore via UniFi API write operations
- [ ] Cross-controller restore — translate snapshot from one UDM model or firmware version to another (hardware replacement and firmware rollback scenarios)
- [ ] Immutability policy enforced on all customer snapshot containers
- [ ] 90-day retention with configurable policy
- [ ] Backup health dashboard
- [ ] Essential Eight ML1/ML2 evidence pack export
- [ ] Automated monthly restore test with audit log
- [ ] Periodic integrity sweep — background job recomputes SHA-256 on sampled blobs and compares against PostgreSQL hashes; detects silent storage corruption across the full retention window
- [ ] Pricing tiers live (AUD)
- [ ] First paying MSP customers
- [ ] Leader (AUS distributor) introductory conversation

### Gate: 3 paying customers + 1 successful end-to-end restore before public launch

---

## Phase 3 — Config Intelligence (Months 7–12)
**Goal:** Fleet management. Compliance. PSA integrations. International.

### Key deliverables
- [ ] Golden config management: label, lock, enforce standard configs across sites
- [ ] Fleet-wide config audit: compare all sites against golden config
- [ ] ConnectWise Manage integration
- [ ] HaloPSA integration
- [ ] Meraki API connector (Phase 3 or standalone)
- [ ] Developer API (REST + webhooks)
- [ ] SOC 2 Type I preparation
- [ ] 11:11 Systems / Leader channel conversation

### Gate: $500k ARR run rate before investing in Phase 3 features

---

## Feature Backlog (Unscheduled)
- Cross-vendor config migration (UniFi → Meraki using normalised snapshot schema — enabled by self-describing format design decision)
- Aruba (HPE) API connector
- Fortinet config connector
- Per-device firmware vulnerability scanning (CVE/NVD)
- Bulk config push (deploy changes to fleet)
- White-label / custom branding for large MSPs
- APRA CPS 234 compliance report
- Customer-managed encryption keys
- **Billing and licensing engine** — in-platform subscription management, per-controller metering, overage calculation, invoice generation, and Stripe integration. Currently deferred to a dedicated phase; validate pricing model with MSP design partners before building (OI-06).
- **Differential polling by endpoint priority tier** — not all endpoints are equally important. Security-critical endpoints (firewall rules, admin accounts, VPN) warrant higher frequency polling (e.g. 5 min) than inventory endpoints (device list, 60 min). Tiered polling reduces API load, enables bandwidth-constrained deployments, and supports MSPs with unusual compliance polling requirements. Design should allow per-endpoint and per-client-site overrides.

---

## Kill Criteria
- Phase 1 complete but zero MSP design partners interested after 5 conversations
- Phase 2 pricing live but zero paying customers after 3 months
- Employment constraint materialises (resolve OI-01 first)

---

## Pricing Reference

| Tier | Controllers | AUD/month | Gross margin |
|---|---|---|---|
| Starter | 1–5 | $49 | ~80% |
| Growth | 6–20 | $149 | ~83% |
| Pro | 21–50 | $349 | ~85% |
| Scale | 51–100 | $599 | ~87% |
| Enterprise | 100+ | Custom | ~90%+ |

Annual prepay: 2 months free. Overage: $0.50/controller above tier.
Validate with MSP conversations before locking in (OI-06).
