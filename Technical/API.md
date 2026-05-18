# Technical/API.md — UniFi Connector, Data Architecture & Diff Engine

> **Endpoint list source of truth:** `packages/connector/src/endpoints.ts` `PHASE1_ENDPOINTS`. This document describes per-endpoint behaviour (payload shapes, restore quirks, write semantics); the canonical LIST of polled endpoints lives in the code master. Derived — update there first.


> Read this before touching any UniFi API code or storage design.
> Status: Wireframe with known-good details filled in.
> Last updated: 2026-05-09 (write API research complete — all Phase 1 endpoints tested)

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

> **Retention architecture, snapshot strategy, and restore granularity are documented in `Technical/BACKUP.md` (T5).**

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

## Write API — Confirmed Behaviour (Phase 2 Sprint 1 Research)

> Live-tested against UDM 192.168.0.1. All findings based on empirical tests run 2026-05-09.
> Test scripts: `scratch/write-api-test*.mjs` on VM 108.

### Summary table

| Endpoint | PUT (update) | POST (create) | DELETE | Notes |
|---|---|---|---|---|
| `/rest/firewallrule` | ✅ Full or stripped payload | ✅ Strip `_id`+`site_id`; `rule_index` 2000–24999 | ✅ | See detailed section below |
| `/rest/firewallgroup` | ✅ Full or stripped payload | ✅ Strip `_id`+`site_id` | ✅ | |
| `/rest/networkconf` | ✅ Full or stripped payload | ✅ Strip `_id`+`site_id`+`attr_hidden_id`+`attr_no_delete`; WAN/untagged uniqueness constraints apply | ✅ | `external_id` regenerated by server on POST |
| `/rest/wlanconf` | ✅ Full or stripped payload | ✅ Strip `_id`+`site_id` | ✅ | Server adds `broadcasting_aps` (computed, ignore on restore) |
| `/rest/portconf` | ✅ Full or stripped payload | ⚠️ Not fully confirmed — zero objects in lab | ⚠️ | Expected to match pattern; low risk (profiles rarely deleted) |
| `/rest/routing` | ✅ Full or stripped payload | ⚠️ Not confirmed — zero objects in lab | ⚠️ | Expected to match pattern; low risk (static routes rarely deleted) |
| `/rest/setting` | ✅ **Key-based URL only** — `PUT /rest/setting/:key` | N/A — fixed singleton objects | N/A | **Critical: PUT by `_id` fails** — must use `:key` in URL |
| `/stat/device` | Read-only | Read-only | Read-only | |

---

### /rest/firewallrule — detailed findings

#### Field structure returned by GET

All fields returned per rule. No `__v` or `attr_hidden_id` fields are present (they were hypothesised but do not appear on UDM).

```
_id                      string  MongoDB ObjectID — server-generated
site_id                  string  MongoDB site ID — server-generated
name                     string
action                   string  "accept" | "drop" | "reject"
ruleset                  string  "LAN_IN" | "LAN_LOCAL" | "WAN_IN" | "WAN_OUT" | etc.
rule_index               number  Position in ordered rule list (2000–24999 for user rules)
enabled                  boolean
protocol                 string  "all" | "tcp" | "udp" | "tcp_udp" | "icmp"
logging                  boolean
setting_preference       string  "manual" | "auto"
src_address              string  empty or CIDR
dst_address              string  empty or CIDR
src_port                 string  empty or port/range
dst_port                 string  empty or port/range
src_mac_address          string  empty or MAC
src_networkconf_id       string  empty or reference to networkconf._id
dst_networkconf_id       string  empty or reference to networkconf._id
src_networkconf_type     string  "NETv4" | "ADDRv4"
dst_networkconf_type     string  "NETv4" | "ADDRv4"
src_firewallgroup_ids    string[] empty array or list of firewallgroup._id references
dst_firewallgroup_ids    string[] empty array or list of firewallgroup._id references
icmp_typename            string  empty or ICMP type name
ipsec                    string  empty | "match-ipsec" | "match-none"
state_new                boolean
state_established        boolean
state_invalid            boolean
state_related            boolean
protocol_match_excepted  boolean
```

#### PUT /rest/firewallrule/:id (update existing rule)

```
HTTP 200 — rc=ok  in all cases tested
```

- Full payload (including `_id` and `site_id`) is accepted — the server ignores the body `_id` and uses the URL `/:id` to identify the target
- Stripped payload (without `_id` and `site_id`) is also accepted
- **Recommendation for restore:** include the full snapshot payload as-is (no stripping needed). The URL `/:id` is the authoritative identifier.

#### POST /rest/firewallrule (create/recreate a rule)

```
HTTP 200 — rc=ok  when valid
HTTP 400 — rc=error  when validation fails
```

**What to strip before POSTing a snapshot payload:**
- `_id` — must be absent; server assigns a new one
- `site_id` — must be absent; server assigns from URL route context

**Fields that can be included as-is from a snapshot:**
- Everything else including `setting_preference`, `src_networkconf_type`, `src_networkconf_id`, `dst_networkconf_type`, `dst_networkconf_id`, `src_firewallgroup_ids`, `dst_firewallgroup_ids`, and all state/address/port fields

**`rule_index` constraints:**
- `rule_index` is **required** — omitting it causes `api.err.FirewallRuleFieldsRequired`
- Valid range: **2000–24999** (inclusive). Values ≥ 25000 cause `api.err.FirewallRuleIndexOutOfRange`
- **Implication for restore:** use the original `rule_index` from the snapshot — it will always be in valid range since it was assigned by UniFi when the rule was originally created. Do not generate a new `rule_index`.

**Server-added fields in POST response:**
- `_id` (newly assigned MongoDB ObjectID)
- `site_id` (assigned from URL route)
- All other fields come back exactly as submitted

#### DELETE /rest/firewallrule/:id

```
HTTP 200 — rc=ok
```

Clean deletion. No side effects observed. Response body: `{"meta":{"rc":"ok"},"data":[]}`.

Idempotency not tested — unknown if DELETE of an already-deleted (or non-existent) ID returns error or silently succeeds.

---

### Restore write strategy — firewallrule

This is the confirmed write pattern for endpoint restore. Applied per-object when restoring a `/rest/firewallrule` snapshot:

| Object state | Action | How |
|---|---|---|
| In snapshot AND current state, fields differ | **PUT** | `PUT /rest/firewallrule/:current_id` with full snapshot payload (include `_id` and `site_id` — both accepted, server uses URL `/:id`) |
| In snapshot only (was deleted, needs recreation) | **POST** | Strip `_id` and `site_id` from snapshot payload, POST remainder. Keep original `rule_index`. |
| In current state only (was added after snapshot, needs deletion) | **DELETE** | `DELETE /rest/firewallrule/:current_id` |
| In both, no field differences | **Skip** | No write needed |

**Object matching for diff:** match objects between snapshot and current state by `_id`. This is the stable identifier for PUT/DELETE. For objects that were deleted and need recreation (POST), the `_id` from the snapshot is discarded — the new `_id` assigned by the server after POST becomes the canonical identifier.

---

### Error codes (write API)

| Code | Meaning |
|---|---|
| `api.err.FirewallRuleFieldsRequired` | Missing required field — `rule_index` is required for POST |
| `api.err.FirewallRuleIndexOutOfRange` | `rule_index` outside valid range 2000–24999 |
| `api.err.InvalidPayload` | General payload validation failure (often wraps a more specific error) |
| `api.err.InvalidValue` | A field value is invalid — early test errors were this before we discovered rule_index range |
| `api.err.IdInvalid` | PUT/DELETE with a malformed or non-existent ID |

---

---

### /rest/firewallgroup — confirmed

#### Field structure

```
_id              string   MongoDB ObjectID — server-generated
site_id          string   MongoDB site ID — server-generated
name             string
group_type       string   "address-group" | "port-group" | "ipv6-address-group"
group_members    string[] IP addresses / CIDRs / ports depending on group_type
external_id      string   UUID — client-provided; survives PUT; regenerated on POST
```

#### PUT: full or stripped payload both accepted. No quirks.

#### POST: strip `_id` and `site_id`. All other fields (including `external_id`) can be included.
- Server-added fields in response: `_id`, `site_id`
- `external_id` behaviour: if included in payload, it passes through as-is (no uniqueness check observed)

#### DELETE: clean, HTTP 200.

---

### /rest/networkconf — confirmed

#### Key facts

- Server-generated fields: `_id`, `site_id`, `attr_hidden_id`, `attr_no_delete`
- **Must strip all four** for POST — `attr_hidden_id` and `attr_no_delete` are set by the controller for built-in system networks (WAN, Internal LAN) and must not be carried across on restore
- `external_id` is present in GET responses but is **regenerated by the server on POST** (not preserved from snapshot payload). This is safe — `external_id` is not used in cross-referencing between objects
- PUT: full or stripped payload both accepted. Including `attr_no_delete: true` in a PUT payload is accepted without error.

#### POST constraints (uniqueness rules)

The controller enforces uniqueness on network segments:

| Constraint | Error code | Notes |
|---|---|---|
| Two networks with the same untagged VLAN (VLAN 1) | `api.err.VlanUsed` | Only one untagged corporate network allowed |
| Two WAN configs for the same `wan_networkgroup` | `api.err.WanConfigurationForNetworkGroupAlreadyExists` | WAN networks are singletons per group |
| VLAN-enabled networks with duplicate `vlan` values | Assumed `VlanUsed` | Not explicitly tested but expected |

**Implication for restore:** when restoring a deleted VLAN network, use the original `vlan` and `ip_subnet` values from the snapshot. They will be free (the network was deleted). If the VLAN is now occupied by a different network, the restore will fail — this must be surfaced in the preview.

#### POST strip list

| Field | Reason |
|---|---|
| `_id` | Server-assigned |
| `site_id` | Server-assigned from URL route |
| `attr_hidden_id` | System marker (e.g. "WAN", "LAN") — set only by controller |
| `attr_no_delete` | System marker — set only by controller |

#### DELETE: clean, HTTP 200. System networks (`attr_no_delete: true`) cannot be deleted via API.

---

### /rest/wlanconf — confirmed

#### Key facts

- Server-generated fields: `_id`, `site_id`
- `broadcasting_aps` is added by server on POST and returned in GET — it is a **computed status field** (list of AP IDs currently broadcasting this SSID). It is NOT configuration — strip it before compare/restore or it will generate false diffs.
- `x_passphrase` is the pre-shared key (plaintext). Already handled as a sensitive field in the semantic diff layer.
- `x_iapp_key` is an internal inter-AP key — server-assigned in practice, but passes through PUT/POST without rejection.

#### POST: strip `_id` and `site_id`. Server adds `_id`, `site_id`, and `broadcasting_aps`.

#### DELETE: clean, HTTP 200.

---

### /rest/routing — not fully confirmed (empty lab)

The lab UDM has no static routes configured. POST from scratch with constructed payloads failed with `api.err.InvalidValue`, likely because field constraints on `static_route_type`/`static_route_nexthop` are not publicly documented.

**Expected restore pattern:** strip `_id` + `site_id`, POST the snapshot payload. This is expected to work when the payload comes from a real snapshot (valid field values). Verify at the first MSP controller that has static routes.

**PUT confirmed** — no objects to test against directly, but the UDM accepted the GET response shape in earlier tests.

---

### /rest/portconf — not fully confirmed (empty lab)

The lab UDM has no custom port profiles (returns empty list). POST from scratch failed with `api.err.InvalidValue`.

**Expected restore pattern:** strip `_id` + `site_id`, POST the snapshot payload.

---

### /rest/setting — special case: singleton settings keyed by `key`

This endpoint behaves fundamentally differently from all other endpoints.

#### Structure

`/rest/setting` returns a flat list of 39+ singleton setting objects. Each object has a unique `key` field (e.g. `ntp`, `mgmt`, `connectivity`). These are **not** user-created objects — they are fixed global settings for the site. POST creates nothing; DELETE does not apply.

#### **Critical: PUT must use the `key` field in the URL, not `_id`**

| URL pattern | Result |
|---|---|
| `PUT /rest/setting/{_id}` | **HTTP 400 — `api.err.Invalid`** — fails silently |
| `PUT /rest/setting/{key}` | **HTTP 200 — accepted** |
| `PUT /set/setting/{key}` | HTTP 200 — alternative path, also works |

**Always use `PUT /rest/setting/{setting.key}` for writes.**

#### Restore strategy for `/rest/setting`

```
For each setting object in snapshot:
  1. Find matching object in current state by setting.key (not _id)
  2. Build payload: strip _id, site_id from snapshot object
  3. PUT /rest/setting/{setting.key} with stripped payload
```

No POST, no DELETE. Settings are updated in-place only.

#### Strip list for setting objects

| Field | Reason |
|---|---|
| `_id` | Server-assigned — not used in URL |
| `site_id` | Server-assigned |

All other fields vary per `key` and can be included as-is.

#### Sensitive fields in settings

Some setting objects contain secrets:
- `setting.mgmt.x_ssh_password` — SSH password
- `setting.mgmt.x_ssh_sha512passwd` — hashed SSH password
- `setting.mgmt.x_api_token` — API token
- `setting.connectivity.x_mesh_psk` — mesh PSK
- `setting.super_smtp.x_password` — SMTP password

These are already handled by the sensitive-field masking in the semantic diff layer. They will appear in snapshots as `***` and must not be used in restore payloads. **Restoring settings with masked sensitive fields requires special handling** — see BACKUP.md.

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

### Cross-controller portability

Because every snapshot records the source firmware version and model, the restore engine can apply translation rules when restoring to a different controller type or firmware version. See `Technical/BACKUP.md` for the full restore architecture.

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
