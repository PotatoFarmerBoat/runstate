# Technical/COMPLIANCE.md — Compliance Features

> Read this before building any compliance-related features.
> Status: Framework mappings defined. Implementation follows Phase 2/3.
> Last updated: May 2026

---

## Why Compliance Is a Core Product Feature

Australian MSPs serving healthcare, education, and government face mandatory compliance obligations that explicitly require configuration backup. Shipping pre-built evidence packs — doing the compliance mapping work for the customer — is the positioning decision that gets the product recommended by GRC consultants and specified in tender responses.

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
Controls A.8.13 (Information backup) and A.8.9 (Configuration management) directly apply.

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
| Customer-managed encryption keys | Phase 3 |
| Auditor read-only dashboard link | Phase 3 |
