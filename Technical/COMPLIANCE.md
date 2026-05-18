# Technical/COMPLIANCE.md — Compliance Features

> **MASTER** — Single source of truth for RunState's compliance framework mappings (Essential Eight, APRA CPS 234, SOCI, ISO 27001, PCI-DSS, IRAP). All derivation sites — future evidence pack templates, marketing copy on `RunState/marketing-site`, customer-facing audit documentation — derive from this file. Update this file first; sync derivations manually. See `Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.5)`.


> Read this before building any compliance-related features.
> Status: Framework mappings defined. Implementation follows Phase 2/3.
> Last updated: 2026-05-16

---

## Why Compliance Is a Core Product Feature

Australian MSPs serving healthcare, education, and government face mandatory compliance obligations that explicitly require configuration backup. Shipping pre-built evidence packs — doing the compliance mapping work for the customer — is the positioning decision that gets the product recommended by GRC consultants and specified in tender responses.

**Compliance target frameworks (as of 2026-05-16):** Essential Eight, SOCI, APRA CPS 234, ISO/IEC 27001:2022, SOC2 Type II, IRAP (PROTECTED level), **PCI-DSS v4.0**. The platform must be designed so that alignment with all seven is achievable — even if formal audits are Phase 3+ milestones.

> **Scope note for PCI-DSS:** RunState is positioned as a **supporting tool** for the MSP's PCI-DSS program, not as a PCI service provider in its own right. We poll network configuration, not cardholder data. As long as snapshot payloads never contain PAN, CVV, or track data (and the UniFi config API never exposes such data — verified), RunState stays outside the merchant's CDE. Sensitive authentication values that do appear in configs (RADIUS shared secrets, VPN PSKs) are masked by the semantic diff layer before alerting/display.

---

## Australian Regulatory Stack

### Essential Eight — Mitigation Strategy 8: Regular Backups

| Level | Requirement | Product mapping |
|---|---|---|
| ML1 | Daily backup of config settings. 90-day retention. Annual restore test. | 15-min polling with change-triggered snapshots. 90-day retention enforced. Monthly automated restore test. |
| ML2 | Only designated backup admins can access/modify/delete. Unprivileged accounts locked out. ML2 mandatory for all 98 Commonwealth entities (PSPF). | Separate Azure service principal for snapshot writes. RBAC enforced. Full access audit log. |
| ML3 | Backups immutable — no account can modify/delete during retention period. Break-glass account only mechanism. | Azure Blob immutability policy (time-based retention lock). Break-glass account in sealed Key Vault. |

**The gap this closes:** Most organisations handle server/endpoint backup well (Veeam, Azure Backup). Network infrastructure configuration — VLANs, firewall rules, VPN settings — sits in a different domain with often absent backup mechanisms. An org can be fully Veeam-compliant and still fail Essential Eight on config backup.

### SOCI Act 2018 (as amended 2024)
Covers 11 sectors including healthcare, education, energy, transport. CIRMPs must protect availability, integrity, and confidentiality of critical infrastructure assets. Network configuration is an unambiguous critical infrastructure asset.

### APRA CPS 234 — Financial Services
All APRA-regulated entities (banks, insurers, super funds, credit unions). Regular backups of data required. Control testing requirement: assessment of controls after material changes.

### Cyber Security Act 2024
Mandatory ransomware payment reporting within 72 hours ($3M+ turnover, commenced May 2025). Pre-incident config state documentation is essential for the 72-hour forensic reconstruction window.

### ISO/IEC 27001:2022

Controls A.8.13 (Information backup) and A.8.9 (Configuration management) directly apply. Broader Annex A controls in scope for a SaaS platform:

| Control | Relevance |
|---|---|
| A.5.23 — Information security for cloud services | All infrastructure on Azure — vendor assessments required |
| A.8.9 — Configuration management | Core product function — config change tracking and versioning |
| A.8.13 — Information backup | Immutable snapshots with 90-day retention |
| A.8.15 — Logging | Tamper-evident audit logs, 12-month retention |
| A.8.24 — Use of cryptography | Encryption at rest (AES-256) and in transit (TLS 1.2+) |
| A.5.19 — Information security in supplier relationships | Vendor risk register required for all third parties touching customer data |

ISO 27001 certification requires an accredited external audit plus ongoing surveillance audits. Estimated timeline: 12–18 months post-launch. Not a Phase 1 blocker — but architectural decisions must not create barriers.

---

### SOC2 Type II — Target Compliance

**What it is:** AICPA framework evaluating a SaaS platform against five Trust Service Criteria (TSC): Security, Availability, Processing Integrity, Confidentiality, Privacy. Type II = operating effectiveness over a period (typically 6–12 months), not just point-in-time.

**Why it matters for this product:** SOC2 Type II is the standard enterprise and government procurement gate for SaaS vendors in Australia and internationally. MSPs managing regulated clients (healthcare, finance, government) will require it before signing contracts. Without it, we are excluded from mid-market and enterprise deals.

**Architectural alignment:**

| TSC | Requirement | Current architecture |
|---|---|---|
| Security | Logical access controls, MFA, encryption | Azure RBAC + Key Vault + TLS + AES-256 — aligned |
| Security | Intrusion detection, vulnerability management | Azure Defender / Security Center — to be added to design |
| Availability | Uptime commitments, DR/RTO | Azure SLAs; zone-redundant PostgreSQL — aligned |
| Confidentiality | Multi-tenant data isolation | Blob path isolation defined; PostgreSQL isolation model not yet designed — gap (see OI-15) |
| Confidentiality | Vendor management program | Third-party risk register required — operational gap |
| Processing Integrity | Complete and accurate processing | Diff engine integrity + hash verification — aligned |

**What SOC2 requires beyond architecture (operational):**
- Formal information security policy
- Incident response procedure (documented and tested)
- Vendor/third-party risk register for all vendors touching customer data
- Annual penetration testing
- Change management controls
- Employee background checks and security training

**Estimated timeline:** SOC2 Type II audit engagement 12–18 months post-launch. Engage a readiness consultant before Phase 3.

**Azure coverage:** Azure AUS East holds SOC2 Type II — the infrastructure layer is pre-covered. The platform-layer controls are what the audit will assess.

**Auth vendor note:** Clerk holds SOC2 Type II — acceptable for SOC2 purposes. See IRAP section and OI-14 for the auth vendor decision.

---

### IRAP — Australian Government Security Framework

**What it is:** Information Security Registered Assessors Program. Evaluates systems against the Australian Government Information Security Manual (ISM). Not a binary certification — a risk-based assessment that enables agencies to make informed decisions. Classifications: OFFICIAL, OFFICIAL: Sensitive, PROTECTED.

**Why it matters:** Required to sell into Commonwealth entities (mandatory PSPF compliance), state government agencies, defence-adjacent organisations, and regulated healthcare. Government and healthcare are explicitly in our target market. IRAP PROTECTED coverage enables the highest-value contracts.

**2026 IRAP status (Azure):** Microsoft completed its 2026 IRAP assessments (assessed by Neon Cloud, ASD-endorsed assessor) in March 2026. Azure, Dynamics 365, and Microsoft 365 are assessed at PROTECTED level. 113 Azure services are within scope. **Microsoft Entra External ID is confirmed within IRAP PROTECTED scope** — listed explicitly as both "Azure Active Directory B2C" and "Entra External ID Integration" in the assessed services (pages 26 and 30 of the March 2026 assessment report). Assessment PDF archived in Reference/.

**Architectural alignment:**

| Requirement | Current status |
|---|---|
| Data residency — Australia only | Azure AUS East primary + AUS Southeast GRS replica — aligned |
| All data plane on private networks | Private Endpoints required — in compliance plan, must be a hard design requirement |
| Encryption at rest — AES-256 | Azure-managed keys — aligned; customer-managed keys (Phase 3) needed for PROTECTED |
| Audit logging — tamper-evident, 12-month | Planned — must be implemented before any government customer touches the system |
| MFA on all accounts | Azure RBAC + Entra MFA — aligned if using Entra auth |
| Vendor sovereignty | Clerk is a US company — authentication traffic flows through US infrastructure. Hard blocker for IRAP PROTECTED. See OI-14. |

**The Clerk problem:** Clerk authentication infrastructure is in the United States. For IRAP PROTECTED workloads, all data and authentication must remain within Australian sovereign territory. Clerk cannot satisfy this requirement. **Microsoft Entra External ID** (assessed as part of Azure/Microsoft 365 IRAP assessments) is the sovereignty-safe alternative. This must be resolved before the dashboard auth layer is built — replacing auth after frontend integration is a significant rework.

**IRAP assessment cost:** $50,000–$100,000+ AUD for an independent IRAP assessment of our platform. This is a Phase 3+ milestone, triggered by active government procurement or a government MSP design partner. Do not pursue before Phase 2 is complete.

---

### PCI-DSS v4.0 — Retail Merchants and the MSPs Who Serve Them

**What it is:** Payment Card Industry Data Security Standard, governed by the PCI Security Standards Council. Mandatory for any organisation that stores, processes, or transmits cardholder data. Current version: v4.0 (effective March 2024; v4.0.1 mandatory from 31 March 2025).

**Why it matters for this product:** UniFi is widely deployed across retail — restaurants, cafes, gyms, retail chains, hospitality groups. In a typical small-merchant deployment, the Dream Machine or Cloud Gateway sitting in the back office *is* the Network Security Control (NSC) under PCI-DSS Requirement 1 — the boundary between the cardholder data environment (CDE) and untrusted networks. Every firewall rule, VLAN, and SSID configuration on that device is in PCI-DSS scope. Most retail merchants are Level 4 (lowest transaction volume) and self-attest via a Self-Assessment Questionnaire (SAQ) — they depend on their MSP to make the supporting evidence collectable. RunState is the tool that makes the evidence collectable.

**Architectural alignment:**

| Requirement | What it says | RunState mapping |
|---|---|---|
| 1.2.2 | All changes to network connections and to configurations of NSCs are approved and managed | Every change captured, attributed, time-stamped, alertable, reversible. The change record IS the management evidence. |
| 1.2.7 | Configurations of NSCs are reviewed at least once every six months | Snapshot history + semantic diff turns the six-monthly review into a UI walkthrough instead of a manual audit. |
| 2.2.1 | Configuration standards address known security vulnerabilities and are consistent with industry-accepted hardening standards | Baseline detection — drift from a known-good snapshot is visible and alertable. |
| 10.2.1 | Audit logs capture all individual user actions and changes to system components | `change_events` table is the audit log. User attribution carried via Entra `oid`. |
| 10.5.1 | Retain audit log history for at least 12 months, with at least the most recent 3 months readily available | Per-client-site retention configurable; Scale tier minimum 365 days (see [BACKUP.md](BACKUP.md)). |
| 11.5.1 | A change-detection mechanism (e.g., file integrity monitoring tools) is deployed to alert personnel to unauthorised modifications | **This is RunState's core function.** 15-min polling = near-real-time detection. Alerts include the diff, severity, and source. |
| 12.10.1 | Have an incident response plan to respond to a suspected or confirmed compromise | Pre-incident config state available for forensic comparison and rapid rollback. |

**Scope boundary — must be explicit in marketing and MSA:** Using RunState does not make a merchant PCI compliant. PCI compliance is the merchant's responsibility, assisted by the MSP. RunState supplies *evidence and tooling*; it does not substitute for the program. This boundary needs to land in the standard Master Services Agreement (OI-01 lawyer engagement) and on the marketing site's compliance page.

**Estimated timeline:**
- PCI-DSS positioning in retail-MSP outreach: **available now** (the existing change-detection + audit-trail features already map to Req 11.5.1, 1.2.2, 10.5.1).
- PCI-DSS evidence pack export (Phase 3): formatted artefact for SAQ submission, alongside SOCI / APRA exports.
- Becoming a PCI service provider (out of scope): would require SAQ-D or full ROC for RunState itself. Not pursued unless a customer-segment shift demands it.

---

## Architectural Compliance Requirements

> Hard requirements identified 2026-05-04. Must be reflected in every design decision. Do not defer without updating this document.

| Requirement | Frameworks | Status | Notes |
|---|---|---|---|
| Auth infrastructure within Australian sovereign territory | IRAP PROTECTED | Open — OI-14 | Clerk is US-hosted — hard blocker. Entra External ID confirmed IRAP PROTECTED (March 2026 assessment). Must resolve OI-14 before dashboard auth is built. |
| Azure Monitor + Application Insights as logging backbone | SOC2, IRAP, ISO 27001 | Not yet in design | Required for tamper-evident audit trail and compliance evidence collection. To be added to SOFTWARE.md. |
| Azure Private Endpoints — hard requirement, not optional | IRAP, ISO 27001 | In compliance plan | Must be enforced in infra/bicep from day one. No public endpoints for Blob, PostgreSQL, Service Bus. |
| Multi-tenant data isolation model — explicitly designed | SOC2, ISO 27001 | Not yet defined | PostgreSQL isolation (row-level security vs separate schemas) must be designed before storage package build. See OI-15. |
| Vendor risk register | SOC2, ISO 27001 | Not started | Required for all third parties touching customer data: Azure, auth provider, Slack, PagerDuty, etc. Operational — not a build task. |

---

## Immutable Backup Architecture — Non-Negotiable Requirements

| Requirement | Implementation |
|---|---|
| Write-once snapshots | Azure Blob Storage with time-based retention lock |
| 90-day minimum retention | Immutability policy at container level — cannot be shortened retroactively |
| Separate credential plane | Dedicated Azure service principal: write-only, no delete permission |
| Encryption at rest | AES-256 (Azure-managed keys); customer-managed keys as premium option |
| Geo-redundant storage | GRS: primary AUS East, replica AUS Southeast |
| Backup integrity verification | SHA-256 hash at write time stored in PostgreSQL; periodic verification |
| Restore test automation | Monthly: pull latest snapshot, validate parseable, log result |
| Audit log immutability | Append-only Azure Table Storage; no delete/update; 12-month retention |
| Network isolation | Blob Storage via Azure Private Endpoint only |
| Break-glass account | Separate Azure account; credentials in sealed Key Vault; access logged and alerted |

---

## Evidence Pack Features (Phase 2 Wireframe)

### Essential Eight Evidence Pack
- Backup job history log (date, time, status, retention expiry)
- Restore test log (date, outcome, timestamp)
- Change audit trail (timestamp, field, before/after, alert sent Y/N)
- Retention compliance statement (90-day verified)
- Access control summary
- Labelled with Essential Eight control references

### SOCI/CIRMP Change Log Export
- All config changes across managed sites in a period
- Fields: site, controller ID, timestamp, change category, severity, alert status

### APRA CPS 234 Control Testing Evidence
- Monthly control effectiveness report
- Confirms: backup ran, retention held, hashes verified, restore test passed
- Board-ready summary format

### Retention Policy Dashboard
- Last backup timestamp, retention expiry, days to 90-day threshold, restore test status
- Green/amber/red flags
- Shareable read-only auditor link

---

## Phase Gate: Compliance Features by Phase

| Feature | Phase |
|---|---|
| Config snapshots to Blob Storage | Phase 1 |
| 90-day retention policy + immutability lock | Phase 2 — required before pricing launch |
| Geo-redundant storage + integrity verification | Phase 2 |
| Essential Eight ML1/ML2 evidence pack | Phase 2 |
| Automated restore test | Phase 2 |
| SOCI/CIRMP change log export | Phase 3 |
| APRA CPS 234 report | Phase 3 |
| PCI-DSS evidence pack (SAQ-aligned change log + retention statement) | Phase 3 |
| Customer-managed encryption keys | Phase 3 |
| Auditor read-only dashboard link | Phase 3 |
| SOC2 Type II audit readiness | Phase 3 — engage readiness consultant before first enterprise deal |
| IRAP assessment | Phase 3+ — triggered by active government procurement |
| ISO 27001 certification | Phase 3+ — 12–18 months post-launch |
