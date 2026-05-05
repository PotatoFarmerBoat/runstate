# Technical/API.md — UniFi Connector, Data Architecture & Diff Engine

> Read this before touching any UniFi API code or storage design.
> Status: Wireframe with known-good details filled in.
> Last updated: 2026-05-04

---

## UniFi API Fundamentals

### Controller types and URL prefixes

| Controller type | Auth endpoint | API prefix |
|---|---|---|
| UDM / UDM Pro / UniFi OS | `/api/auth/login` | `/proxy/network` |
| UniFi OS Server | `/api/auth/login` | `/proxy/network` |
| Cloud Key Gen 2 (legacy) | `/api/login` | (none) — out of scope Phase 1 |

**All Phase 1 work targets UDM-style controllers with the `/proxy/network` prefix.**

### Authentication — cookie session

```typescript
// POST to login
POST https://192.168.0.1/api/auth/login
Content-Type: application/json
{ "username": "localadmin", "password": "xxx" }

// Response sets cookie
Set-Cookie: TOKEN=xxx; Path=/; HttpOnly

// All subsequent requests include cookie
GET https://192.168.0.1/proxy/network/api/s/default/rest/networkconf
Cookie: TOKEN=xxx
```

**Note:** UDM uses self-signed SSL. Use `rejectUnauthorized: false` in dev only. Production uses proper certs.

### Authentication — X-API-KEY (alternative)
Available on newer firmware. Connector supports both; cookie session is the default.

---

## Data Architecture & Multi-Tenancy

> This section is a fixed architectural commitment. Do not change without updating CLAUDE.md.

### Tenancy model — two layers

```
MSP Tenant          (billing entity — one invoice, one login, one subscription tier)
  └── Client Site   (one end-client environment — "Acme Healthcare", "City Council")
        └── Controller   (one UniFi UDM/Cloud Key — a client may have several)
              └── Snapshots   (point-in-time captures, per endpoint)
```

**The MSP is the customer.** They log in, see all their client sites in a single dashboard, manage controller credentials, receive alerts, and export compliance reports. End-clients (the MSP's customers) have no login — they are not aware of Config Guard.

**Isolation is at the Client Site level.** Each client site's snapshot data lives in its own Azure Blob container with its own immutability policy and its own retention period. Even within one MSP's account, client A cannot read client B's data — not through the API, not through the dashboard, not through Blob Storage.

### PostgreSQL schema

Row-level security is enforced on `msp_tenant_id`. Every table carries both `msp_tenant_id` and `client_site_id` as denormalised columns so RLS policies never require joins.

```sql
-- MSP billing entities
CREATE TABLE msp_tenants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  subscription_tier TEXT NOT NULL,  -- starter|growth|pro|scale|enterprise
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- End-client environments (MSP has many clients)
CREATE TABLE client_sites (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  msp_tenant_id   UUID NOT NULL REFERENCES msp_tenants(id),
  name            TEXT NOT NULL,           -- "Acme Healthcare", "City Council"
  retention_days  INTEGER NOT NULL DEFAULT 90,
  poll_interval_minutes INTEGER NOT NULL DEFAULT 15,
  blob_container  TEXT NOT NULL,           -- "client-{id}" — set on creation
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- UniFi controllers (a client site may have several)
CREATE TABLE controllers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_site_id  UUID NOT NULL REFERENCES client_sites(id),
  msp_tenant_id   UUID NOT NULL REFERENCES msp_tenants(id),  -- denormalised for RLS
  display_name    TEXT NOT NULL,
  host            TEXT NOT NULL,
  model           TEXT,
  firmware_version TEXT,
  last_polled_at  TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Snapshot index (actual data lives in Blob Storage)
CREATE TABLE snapshot_metadata (
  id              UUID PRIMARY KEY,        -- matches snapshot_id in the blob file
  controller_id   UUID NOT NULL REFERENCES controllers(id),
  client_site_id  UUID NOT NULL REFERENCES client_sites(id),
  msp_tenant_id   UUID NOT NULL REFERENCES msp_tenants(id),
  endpoint        TEXT NOT NULL,
  captured_at     TIMESTAMPTZ NOT NULL,
  blob_path       TEXT NOT NULL,           -- full path within the client's container
  payload_hash    TEXT NOT NULL,           -- SHA-256 for integrity verification
  is_change_triggered BOOLEAN NOT NULL DEFAULT false,  -- false = daily baseline
  expires_at      TIMESTAMPTZ NOT NULL     -- retention_days after captured_at
);

-- Detected configuration changes
CREATE TABLE change_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  controller_id   UUID NOT NULL REFERENCES controllers(id),
  client_site_id  UUID NOT NULL REFERENCES client_sites(id),
  msp_tenant_id   UUID NOT NULL REFERENCES msp_tenants(id),
  endpoint        TEXT NOT NULL,
  detected_at     TIMESTAMPTZ NOT NULL,
  snapshot_before_id UUID REFERENCES snapshot_metadata(id),
  snapshot_after_id  UUID REFERENCES snapshot_metadata(id),
  semantic_description TEXT NOT NULL,      -- human-readable; also serves as full-text search corpus
  severity        TEXT NOT NULL,           -- info|warning|critical
  alert_sent      BOOLEAN NOT NULL DEFAULT false,
  -- Structured detail fields — required for search and granular restore
  object_name     TEXT,                    -- name of the changed object e.g. "Guest WiFi", "Block IOT to LAN"
  object_id       TEXT,                    -- UniFi _id of the object (may change on delete+recreate; match by object_name for restore)
  change_type     TEXT NOT NULL,           -- added|modified|deleted
  changed_fields  JSONB,                   -- array of field names that changed: ["x_passphrase", "enabled"]
  before_values   JSONB,                   -- changed fields before: {"x_passphrase": "OldPW"}
  after_values    JSONB                    -- changed fields after:  {"x_passphrase": "NewPW"}
);

-- Row-level security (applied to all tables)
ALTER TABLE client_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE controllers ENABLE ROW LEVEL SECURITY;
ALTER TABLE snapshot_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON client_sites
  USING (msp_tenant_id = current_setting('app.current_tenant_id')::uuid);
-- (same policy pattern applied to all tables)
```

### Controller TLS certificate tracking

```sql
CREATE TABLE controller_certs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  controller_id   UUID NOT NULL REFERENCES controllers(id),
  client_site_id  UUID NOT NULL REFERENCES client_sites(id),
  msp_tenant_id   UUID NOT NULL REFERENCES msp_tenants(id),
  captured_at     TIMESTAMPTZ NOT NULL,
  subject         JSONB NOT NULL,   -- {CN, O, OU, ...}
  issuer          JSONB NOT NULL,   -- {CN, O, ...}
  valid_from      TIMESTAMPTZ NOT NULL,
  valid_to        TIMESTAMPTZ NOT NULL,
  fingerprint256  TEXT NOT NULL,
  is_self_signed  BOOLEAN NOT NULL
);

ALTER TABLE controller_certs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON controller_certs
  USING (msp_tenant_id = current_setting('app.current_tenant_id')::uuid);
```

Certificate data is read via a direct TLS connection to the controller on port 443 — not from the UniFi API (which exposes no cert data). This approach is vendor-agnostic and works for any HTTPS-managed device (UniFi, Meraki, Fortinet, etc.).

One row is written per controller per poll. Expiry alerts are triggered at 90 / 60 / 30 / 7 days. A fingerprint change alert fires if the cert is replaced between polls (detects unexpected cert swaps, which can indicate a MITM or an unplanned config change).

### Azure Blob Storage — one container per Client Site

```
Container: client-{client_site_id}
  Immutability policy: time-based lock, retention_days from client_sites table
  └── snapshots/{controller_id}/{endpoint_slug}/{ISO8601_timestamp}.json
```

One container per client site (not per MSP) gives:
- Independent immutability lock per client — healthcare client can have 3-year lock while a retail client has 30-day lock
- Clean deletion scope — when an MSP offboards a client, the entire container is the unit of deletion (after retention expires)
- Compliance isolation — MSP can demonstrate to an auditor that one client's data is physically separated from another's

The container is created automatically when an MSP adds a new Client Site. The immutability policy is set at creation time and cannot be shortened retroactively (Azure enforced).

### Controller credentials

Controller credentials (host, username, password) are never stored in PostgreSQL. They are stored in Azure Key Vault as secrets named `ctrl-{controller_id}`. The poller retrieves them at runtime via managed identity — no credentials in environment variables or config files in production.

---

## Retention Architecture

### Retention is configured per Client Site

Each client site has its own `retention_days` value. The MSP sets this when onboarding a client. It drives both the Blob immutability lock and the `expires_at` field on every snapshot.

### Tier minimums

| Tier | Minimum retention | Notes |
|---|---|---|
| Starter | 30 days | Below Essential Eight ML1 — dashboard warning shown |
| Growth / Pro | 90 days | Meets Essential Eight ML1 requirement |
| Scale | 365 days | Covers most APRA CPS 234 and SOCI requirements |
| Enterprise | Custom — up to 7 years | Regulated healthcare, defence-adjacent, financial services |

MSPs may set retention **longer** than their tier minimum for any client (e.g., a Growth tier MSP can set a specific healthcare client to 365 days). They cannot set it **shorter** than the tier minimum.

### Immutability is a hard floor

Once a Blob container's immutability policy is set, Azure prevents deletion of any blob before `captured_at + retention_days` — by anyone, including the platform operator. This is a compliance feature, not a soft policy. Communicate this clearly to MSPs during onboarding: changing a client site's retention period downward does not affect existing snapshots, only future ones.

### Cleanup lifecycle

A daily background job scans `snapshot_metadata` for rows where `expires_at < now()`. For each expired row, it verifies the Blob immutability lock has released, deletes the blob, then deletes the metadata row. The PostgreSQL row is never deleted before the blob is confirmed gone.

---

## Snapshot Strategy — All Snapshots Are Complete State Captures

**There are no incrementals.** The UniFi API always returns the complete current state of each config section — a full JSON array of every rule, VLAN, SSID, etc. It does not return deltas. Every snapshot we write is therefore a complete, independent, self-contained state capture — the equivalent of a full backup in every case.

This means:
- **No backup chain.** Each snapshot can be restored independently without any other snapshot.
- **No chain corruption risk.** A corrupted or missing snapshot only affects that single point in time. It cannot invalidate snapshots before or after it.
- **Any snapshot is a valid restore point.** You do not need to find a "base" and replay subsequent captures.

Two types of snapshots are written, distinguished by what triggered them — not by how complete they are (both are complete):

| Type | `snapshot_type` field | When written | Purpose |
|---|---|---|---|
| **Scheduled full** | `baseline` | Once per day per endpoint per controller, at midnight UTC | Guarantees a known restore point even on days with no changes. Proves continuous monitoring for compliance evidence. |
| **Event-triggered full** | `change` | Every time a diff is detected on any endpoint | Captures the complete config state at the exact moment a change occurred. Powers the change alert and diff view. |

### Catalog corruption — the real risk and its mitigations

The closest equivalent to a chain corruption risk in this architecture is **catalog corruption**: if the PostgreSQL `snapshot_metadata` table is lost, we lose the index of what snapshots exist. Mitigations:

1. **Self-describing blobs** — every file contains all metadata needed to reconstruct its catalog row. A full catalog rebuild is possible by scanning the blob containers.
2. **Dual integrity hashes** — SHA-256 of the payload is stored in both the blob file and PostgreSQL. Disagreement between the two flags tampering or corruption immediately.
3. **Azure Blob immutability** — blobs cannot be modified or deleted during the retention period. Write-time corruption is detected by hash verification before the snapshot is committed.
4. **Azure PostgreSQL automated backups** — point-in-time restore up to 35 days, built into the managed service.
5. **Periodic integrity sweep (Phase 2)** — a background job that samples stored blobs, recomputes SHA-256, and compares against the PostgreSQL hash. Detects silent corruption across the retention window, not just at write time. See Phase 2 deliverables in PRODUCT.md.

**Storage volume estimate per controller at 90-day retention:**
- 8 endpoints × 90 scheduled fulls × ~50KB = ~36MB
- Plus event-triggered fulls (varies — a quiet network adds 1–5MB)
- **Total: ~37–41MB per controller.** At 100 controllers: ~4GB. Azure Blob at ~$0.02/GB = ~$0.08/month. Negligible.

---

## Polling Frequency

Default is 15 minutes. Configurable per controller via `poll_interval_minutes` on the `controllers` table (not per client site — different controllers within the same client can have different frequencies).

| Frequency | Use case |
|---|---|
| 5 minutes | High-security environments, active change windows |
| 15 minutes | Default — satisfies Essential Eight, balanced API load |
| 30 minutes | Moderate environments |
| 60 minutes | Lower-cost option, quiet networks |
| 1440 minutes (daily) | Minimum viable — meets Essential Eight ML1 only |

**Controller API load at 15-minute polling:** 8 HTTP requests per poll × 4 polls/hour = 32 requests/hour to the customer's controller. Well within UniFi's limits. The 200ms inter-request delay is maintained regardless of poll frequency.

---

## Config Endpoints to Poll

All relative to `/proxy/network/api/s/{site}/`. Default site: `default`.

| Endpoint | Config domain | Phase |
|---|---|---|
| `/rest/networkconf` | VLANs, network segments | Phase 1 |
| `/rest/wlanconf` | Wireless SSIDs | Phase 1 |
| `/rest/firewallrule` | Firewall rules | Phase 1 |
| `/rest/firewallgroup` | Firewall groups/objects | Phase 1 |
| `/rest/routing` | Static routes | Phase 1 |
| `/rest/portconf` | Switch port profiles | Phase 1 |
| `/rest/setting` | Global site settings | Phase 1 |
| `/stat/device` | Device inventory + adoption state | Phase 1 |
| `/rest/user` | Client groups | Phase 2 |
| `/rest/portforward` | Port forwarding rules | Phase 2 |
| `/rest/trafficrule` | Traffic rules | Phase 2 |

---

## Connector Architecture (Wireframe)

```
packages/connector/src/
├── auth.ts          ← Authentication (cookie + API key)
├── client.ts        ← HTTP client (SSL, retries, rate limiting)
├── poller.ts        ← Azure Timer Function — orchestrates polling
├── endpoints.ts     ← Endpoint definitions and fetch logic
├── types.ts         ← TypeScript types for UniFi response shapes
└── errors.ts        ← AuthError, RateLimitError, ConnectionError, ParseError
```

### Polling cycle (every 15 minutes per controller)

```
Timer fires
  → Load active controllers from PostgreSQL
  → For each controller:
      → Retrieve credentials from Key Vault
      → Fetch/refresh session token
      → For each endpoint: GET → store in memory (200ms gap between requests)
      → Compare against last snapshot (from Blob Storage)
      → Write daily baseline if due (midnight UTC window)
      → If diff detected:
          → Write change-triggered snapshot to client's Blob container
          → Write snapshot_metadata row to PostgreSQL
          → Write change_event row to PostgreSQL
          → Push event to Service Bus (triggers diff-engine + alerts)
      → TLS connect to controller port 443 → read peer certificate
          → Write row to controller_certs
          → Alert if valid_to within 90 / 60 / 30 / 7 days
          → Alert if fingerprint256 changed since last poll (unexpected cert replacement)
      → Log result
```

### Rate limiting
- 200ms delay between endpoint fetches per controller
- Exponential backoff on errors or 429
- Never parallel requests to the same controller

---

## Diff Engine Architecture (Wireframe)

```
packages/diff-engine/src/
├── differ.ts        ← Raw JSON diff (object-level)
├── semantic.ts      ← Human-readable change descriptions
├── schemas/         ← Per-endpoint semantic rules + version translation rules
│   ├── networkconf.ts
│   ├── wlanconf.ts
│   ├── firewallrule.ts
│   └── ...
└── types.ts         ← DiffResult, ChangeEvent types
```

### Raw diff → Semantic diff

Raw diff (what changed in the data):
```json
{ "endpoint": "/rest/wlanconf", "modified": [{ "id": "abc123", "field": "x_passphrase", "before": "OldPW", "after": "NewPW" }] }
```

Semantic diff (what it means):
```
SSID "Guest WiFi" — password changed
```

### Semantic rules per endpoint

| Endpoint | Object identified by | Key semantic fields |
|---|---|---|
| `/rest/wlanconf` | `name` | `enabled`, `x_passphrase`, `security`, `vlan_id` |
| `/rest/networkconf` | `name` | `ip_subnet`, `vlan_id`, `purpose`, `dhcpd_enabled` |
| `/rest/firewallrule` | `name` | `action`, `enabled`, `dst_address`, `src_address` |
| `/rest/firewallgroup` | `name` | `group_members` |
| `/rest/routing` | `name` | `gateway_type`, `next_hop` |

---

## Snapshot Storage Format

### Design principle: self-describing snapshots

Every snapshot file must be independently recoverable without the Config Guard database or platform. The file contains everything needed to understand and restore it — controller identity, firmware version, endpoint, and integrity hash — even if Config Guard no longer exists. This is the same principle as Veeam's self-describing backup format: the backup is the source of truth, not the catalog.

The Blob Storage path is a navigational convenience. The file itself is authoritative.

### File path (within the client site's container)

```
Container:  client-{client_site_id}
Path:       snapshots/{controller_id}/{endpoint_slug}/{ISO8601_timestamp}.json
```

Example container `client-a1b2c3d4`, path `snapshots/ctrl-001/wlanconf/2026-05-04T10:30:00Z.json`

### File content: metadata envelope + payload

```json
{
  "schema_version": "1.0",
  "snapshot_id": "<uuid-v4>",
  "captured_at": "2026-05-04T10:30:00Z",
  "msp_tenant_id": "<uuid>",
  "client_site_id": "<uuid>",
  "controller": {
    "id": "<uuid>",
    "host": "192.168.0.1",
    "model": "UDM",
    "firmware_version": "3.2.12",
    "site": "default"
  },
  "endpoint": "/rest/firewallrule",
  "snapshot_type": "baseline",   
  "integrity": {
    "algorithm": "sha256",
    "hash": "<sha256 of payload field>"
  },
  "payload": {
    "...raw UniFi API response as-is..."
  }
}
```

### Field reference

| Field | Purpose |
|---|---|
| `schema_version` | Allows the restore engine to handle format evolution without breaking old snapshots |
| `snapshot_id` | Globally unique — matches `snapshot_metadata.id` in PostgreSQL |
| `msp_tenant_id` / `client_site_id` | Embedded for recovery — identifies the owner without needing the database |
| `controller.firmware_version` | Required for cross-controller restore — translation engine maps fields across firmware versions |
| `controller.model` | Required for cross-controller restore — different models support different feature sets |
| `snapshot_type` | `baseline` or `change` — indicates whether this was a scheduled baseline or a detected change |
| `integrity.hash` | SHA-256 of the `payload` field only. Verified on read. Also stored in PostgreSQL for independent tamper detection. |
| `payload` | Raw UniFi API response, stored as-is. No transformation at write time. |

### Cross-controller portability (Phase 2)

Because every snapshot records the source firmware version and model, the restore engine can apply translation rules when restoring to a different controller type or firmware version. This enables:

- **Hardware replacement restore** — UDM → UDM Pro SE, Cloud Key Gen2 → UDM
- **Firmware rollback safety** — restore to a downgraded firmware version if an upgrade fails
- **Phase 3+: cross-vendor config migration** — UniFi → Meraki using a normalised intermediate schema

Translation rules live in `packages/diff-engine/src/schemas/`, one file per endpoint, versioned by firmware range.

---

## Restore Granularity

The restore engine operates at three levels of granularity. Each level is a superset of the one above it.

```
Object      →  one named item (one rule, one SSID, one VLAN)
Endpoint    →  all objects in one config section (all firewall rules)
Full site   →  all endpoints on a controller
```

**Object restore** is the primary value proposition — the undo button. Directly linked to a change event. Uses `object_name` to match the target object (not `object_id` — because `_id` is reassigned if an object is deleted and recreated). The operation is: if the object exists in the snapshot but not in current state → POST it back; if it exists in both but differs → PUT the snapshot version; if it exists now but not in the snapshot → DELETE it (with explicit confirmation).

**Endpoint restore** replaces the entire current state of one config section with the snapshot version. Full overwrite — no diff. Used when a whole section needs rolling back and surgical precision isn't needed.

**Full site restore** restores all endpoints in dependency order. VLANs and networks must be restored before firewall groups, firewall groups before firewall rules, SSIDs after networks. The dependency graph is defined per-endpoint in `packages/diff-engine/src/schemas/`.

### Non-negotiable at every level

1. **Auto-snapshot before restore** — capture current state immediately before applying any restore. The restore is itself reversible.
2. **Preview before apply** — show exactly what will be added, updated, and deleted before the MSP confirms. Powered by the diff engine.

---

## Search & Discovery

Finding the right restore point is often harder than the restore itself. The data model is designed to support discovery without requiring full blob scans.

### Four discovery patterns

**Timeline browse** — all change events for a site or controller, newest first, filtered by time range and endpoint type. The entry point for "I know roughly when it broke." Powered directly by `change_events` with standard indexed queries.

**Object search** — "show me everything that ever happened to 'Guest WiFi'." Query: `WHERE object_name ILIKE '%Guest WiFi%'`. Returns the full change history for that object including adds, modifications, and deletions. The `object_name` index on `change_events` makes this fast at scale.

**Deleted object recovery** — "a firewall rule was deleted, I need to find it." Query: `WHERE change_type = 'deleted' AND endpoint = '/rest/firewallrule'`. Returns the last known state of the deleted object via `before_values`.

**Point-in-time state** — "what did our config look like last Tuesday at 3pm?" Not a change event query — a snapshot query. For each endpoint: `WHERE controller_id = X AND endpoint = Y AND captured_at <= $timestamp ORDER BY captured_at DESC LIMIT 1`. Returns the complete state of every endpoint at that moment. No reconstruction needed — every snapshot is a complete state capture.

### Full-text search on semantic descriptions

The `semantic_description` field (e.g. "Firewall rule 'Block IOT to LAN' — action changed from Accept to Drop") is a plain-English index of every change. PostgreSQL full-text search on this column covers the "I don't know what I'm looking for" scenario without additional infrastructure. Add a GIN index on `to_tsvector('english', semantic_description)` to keep it fast as history grows.

### Future: payload search

For finding patterns not anticipated at schema design time ("find any snapshot where this IP address appears anywhere in the config"), full-text search across blob payloads requires an external search index. Not needed for alpha or v1 — the structured fields and semantic descriptions cover the common cases. Designed to be added without schema changes.

---

## Error Handling

All connector errors must be typed:

```typescript
class AuthError extends Error { }       // credentials rejected
class ConnectionError extends Error { } // network unreachable
class RateLimitError extends Error { }  // too many requests
class ParseError extends Error { }      // unexpected response shape
```

Single controller failure must never stop the polling cycle for other controllers.

---

## Testing

### Integration test (against real UDM — manual only)
```bash
npm run test:integration --workspace=packages/connector
```

### Unit tests (mocked — runs in CI)
All unit tests mock the UniFi API using msw. Must cover:
- Successful auth and cookie extraction
- Session expiry and re-auth
- Each endpoint fetch returning expected shape
- Network error handling and retry
- SSL bypass in dev mode
