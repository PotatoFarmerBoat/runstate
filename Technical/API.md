# Technical/API.md — UniFi Connector & Diff Engine

> Read this before touching any UniFi API code.
> Status: Wireframe with known-good details filled in.
> Last updated: May 2026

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
  → Fetch/refresh session token
  → For each endpoint: GET → store in memory
  → Compare against last snapshot (from Blob Storage)
  → If diff detected:
      → Write new snapshot to Blob Storage
      → Push event to Service Bus (triggers diff-engine + alerts)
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
├── schemas/         ← Per-endpoint semantic rules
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

```
snapshots/{tenant_id}/{controller_id}/{endpoint_slug}/{ISO8601_timestamp}.json
```

Example: `snapshots/msp-001/ctrl-home-udm/wlanconf/2026-05-03T14:30:00Z.json`

Raw JSON response stored as-is. No transformation at write time.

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
