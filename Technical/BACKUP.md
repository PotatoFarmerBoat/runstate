# Technical/BACKUP.md — Backup & Restore Architecture

> Read this before building any backup, restore, or snapshot management features.
> Status: Retention and snapshot strategy are Phase 1 design constraints. Restore engine is Phase 2.
> Last updated: 2026-05-05

---

## Snapshot Strategy — All Snapshots Are Complete State Captures

**There are no incrementals.** The UniFi API always returns the complete current state of each config section — a full JSON array of every rule, VLAN, SSID, etc. It does not return deltas. Every snapshot written is therefore a complete, independent, self-contained state capture — the equivalent of a full backup in every case.

This means:
- **No backup chain.** Each snapshot can be restored independently without any other snapshot.
- **No chain corruption risk.** A corrupted or missing snapshot affects only that single point in time.
- **Any snapshot is a valid restore point.** No base to find, no subsequent captures to replay.

Two types are written, distinguished by trigger — not by completeness (both are always complete):

| Type | `snapshot_type` field | When written | Purpose |
|---|---|---|---|
| **Scheduled full** | `baseline` | Once per day per endpoint per controller, at midnight UTC | Guarantees a known restore point even on days with no changes. Proves continuous monitoring for compliance evidence. |
| **Event-triggered full** | `change` | Every time a diff is detected on any endpoint | Captures complete config state at the exact moment a change occurred. Powers the change alert and diff view. |

### Catalog corruption — the real risk and its mitigations

The closest equivalent to chain corruption risk is **catalog corruption**: if the PostgreSQL `snapshot_metadata` table is lost, the index of what snapshots exist is gone. Mitigations:

1. **Self-describing blobs** — every file embeds all metadata needed to reconstruct its catalog row. A full catalog rebuild is possible by scanning blob containers. See snapshot envelope format in API.md.
2. **Dual integrity hashes** — SHA-256 of the payload is stored in both the blob file and PostgreSQL. Disagreement between the two flags tampering or corruption immediately.
3. **Azure Blob immutability** — blobs cannot be modified or deleted during the retention period.
4. **Azure PostgreSQL automated backups** — point-in-time restore up to 35 days, built into the managed service.
5. **Periodic integrity sweep (Phase 2)** — background job samples stored blobs, recomputes SHA-256, compares against PostgreSQL hash. Detects silent corruption across the full retention window.

### Storage volume estimate

Per controller at 90-day retention:
- 8 endpoints × 90 scheduled fulls × ~50KB = ~36MB
- Plus event-triggered fulls (varies — a quiet network adds 1–5MB)
- **Total: ~37–41MB per controller.** At 100 controllers: ~4GB. Azure Blob at ~$0.02/GB = ~$0.08/month. Negligible.

---

## Retention Architecture

### Retention is configured per Client Site

Each client site has its own `retention_days` value in the `client_sites` PostgreSQL table. The MSP sets this when onboarding a client. It drives both the Azure Blob immutability lock duration and the `expires_at` field stamped on every snapshot at write time.

### Tier minimums

| Tier | Minimum retention | Notes |
|---|---|---|
| Starter | 30 days | Below Essential Eight ML1 — dashboard warning shown |
| Growth / Pro | 90 days | Meets Essential Eight ML1 requirement |
| Scale | 365 days | Covers most APRA CPS 234 and SOCI requirements |
| Enterprise | Custom — up to 7 years | Regulated healthcare, defence-adjacent, financial services |

MSPs may set retention **longer** than their tier minimum for any client (e.g. a Growth tier MSP can set 365 days for a healthcare client). They cannot set it **shorter** than the tier minimum.

### Immutability is a hard floor

Once a Blob container's immutability policy is set, Azure prevents deletion of any blob before `captured_at + retention_days` — by anyone, including the platform operator. This is a compliance feature, not a soft policy. Communicate this clearly during MSP onboarding: reducing a client site's retention period does not affect existing snapshots, only future ones.

### Cleanup lifecycle

A daily background job scans `snapshot_metadata` for rows where `expires_at < now()`. For each expired row: verify the Blob immutability lock has released → delete the blob → delete the metadata row. The PostgreSQL row is never deleted before the blob is confirmed gone.

---

## Restore Granularity

The restore engine operates at three levels. Each level is a superset of the one above it.

```
Object      →  one named item (one rule, one SSID, one VLAN)
Endpoint    →  all objects in one config section (all firewall rules)
Full site   →  all endpoints on a controller, in dependency order
```

**Object restore** is the primary value proposition — the undo button. Directly linked to a change event. Matched by `object_name`, not `object_id` (because `_id` is reassigned if an object is deleted and recreated). Operation: if the object exists in the snapshot but not in current state → POST it back; if it exists in both but differs → PUT the snapshot version; if it exists now but not in the snapshot → DELETE it (explicit confirmation required).

**Endpoint restore** replaces the entire current state of one config section with the snapshot version. Full overwrite — no diff. Used when a whole section needs rolling back and surgical precision isn't needed.

**Full site restore** restores all endpoints in dependency order. VLANs and networks must be restored before firewall groups, firewall groups before firewall rules, SSIDs after networks. The dependency graph is defined per-endpoint in `packages/diff-engine/src/schemas/`.

### Non-negotiable at every level

1. **Auto-snapshot before restore** — capture current state immediately before applying any restore. The restore is itself reversible.
2. **Preview before apply** — show exactly what will be added, updated, and deleted before the MSP confirms. Powered by the diff engine.

### Phase roadmap

| Phase | Capability |
|---|---|
| Phase 2 alpha | Endpoint restore — full overwrite of one config section |
| Phase 2 | Object restore — surgical single-item restore |
| Phase 2 | Full site restore — all endpoints in dependency order |
| Phase 3 | Cross-controller restore — translate snapshot across firmware versions and models |

---

## Cross-Controller Restore (Phase 3)

Because every snapshot records the source firmware version and model in the metadata envelope, the restore engine can apply translation rules when restoring to a different controller type or firmware version. This enables:

- **Hardware replacement restore** — UDM → UDM Pro SE, Cloud Key Gen2 → UDM
- **Firmware rollback safety** — restore to a downgraded firmware version if an upgrade fails
- **Phase 3+: cross-vendor config migration** — UniFi → Meraki using a normalised intermediate schema

Translation rules live in `packages/diff-engine/src/schemas/`, one file per endpoint, versioned by firmware range.

---

## Periodic Integrity Sweep (Phase 2)

A background Azure Function runs on a configurable schedule (default: weekly). For each client site, it samples a subset of stored blobs (e.g. 10% random), recomputes the SHA-256 of the payload, and compares against `payload_hash` in `snapshot_metadata`. Any mismatch triggers a Critical alert and a dashboard flag.

This detects silent storage corruption that occurs after write time — not caught by write-time hash verification. Required for Essential Eight ML2/ML3 evidence and APRA CPS 234 control testing.

---

## Restore Test Automation (Phase 2)

Essential Eight ML1 requires an annual restore test. The platform automates this monthly:

1. Pull the most recent baseline snapshot for each controller
2. Validate it is well-formed JSON matching the envelope schema
3. Recompute and verify the integrity hash
4. Log result to audit trail: timestamp, controller, outcome, hash status
5. Surface pass/fail in the compliance dashboard

The automated test validates recoverability — a full live restore is a manual operation performed by the MSP. The log output feeds directly into the Essential Eight evidence pack.
