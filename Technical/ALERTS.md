# Technical/ALERTS.md — Alerting Architecture

> Read this before building any alerting or notification features.
> Status: Wireframe — fleshed out as packages/alerts/ is built.
> Last updated: 2026-05-05

---

## Package: packages/alerts/

The alerts package is a discrete, independently replaceable layer. It consumes change events from Azure Service Bus and dispatches notifications through one or more delivery channels. It has no knowledge of how changes were detected — only that a `change_event` exists and what it contains.

```
packages/alerts/src/
├── dispatcher.ts     ← receives Service Bus event, routes to channel(s)
├── channels/
│   ├── slack.ts      ← Slack webhook dispatch
│   ├── email.ts      ← SMTP / SendGrid dispatch
│   ├── teams.ts      ← Microsoft Teams webhook (Phase 2)
│   └── pagerduty.ts  ← PagerDuty Events API (Phase 2)
├── formatter.ts      ← builds human-readable alert body from change_event
├── severity.ts       ← severity classification rules
└── types.ts          ← AlertPayload, Channel types
```

---

## Alert Content Structure

Every alert must answer five questions without requiring the recipient to open the dashboard:

| Field | Content | Why |
|---|---|---|
| Controller | Display name + host | Identifies which client and device |
| What changed | Semantic description from `change_event` | Plain English — readable without platform context |
| Severity | Critical / Warning / Info | Signals urgency at a glance |
| Before / After | Key changed field values | Enough context to assess impact immediately |
| Timestamp | ISO 8601, MSP's local timezone | Unambiguous time reference |
| Link | Direct URL to the diff view in the dashboard | One click to full detail |

**Design rule:** A tech operator must be able to assess urgency and decide whether to act without leaving Slack or their inbox. If the alert requires opening the dashboard to understand what happened, it has failed.

---

## Severity Model

Severity is assigned by the diff engine at `change_event` write time and stored in the `severity` field on `change_events`. The alerts package dispatches based on stored severity — it does not reclassify.

| Severity | What triggers it | Examples |
|---|---|---|
| **Critical** | Security policy changes | Firewall rule added / modified / deleted; admin account added or removed; VPN config changed; RADIUS server changed |
| **Warning** | Config changes that affect network behaviour | VLAN created or deleted; SSID enabled, disabled, or password changed; port profile modified; static route added |
| **Info** | Operational / inventory changes | Device renamed; client group tag changed; switch port description updated |

MSPs can configure a per-client-site minimum severity threshold (e.g. "only send Critical alerts for this low-activity client"). This is a routing rule in the dispatcher — not a reclassification.

---

## Delivery Channels

### Phase 1

| Channel | Implementation | Notes |
|---|---|---|
| Slack | Incoming webhook POST | Per-client-site webhook URL stored in Key Vault. Rich block layout — severity colour-coded. |
| Email | SMTP or SendGrid | Fallback for MSPs without Slack. HTML template. |

### Phase 2

| Channel | Notes |
|---|---|
| Microsoft Teams | Adaptive Card format. Common in enterprise MSPs. |
| PagerDuty | Events API v2. For Critical alerts requiring on-call escalation. Deduplication key = `change_event.id`. |

Channel config is stored per-client-site — an MSP can route Critical alerts to PagerDuty and Info/Warning to Slack for the same client.

---

## Alert Routing

```
Service Bus event received
  → Load client_site alert config from PostgreSQL
  → Is severity >= configured threshold?
      No  → discard
      Yes → for each configured channel:
                → Format payload for channel
                → POST to channel endpoint
                → On success: update change_events.alert_sent = true
                → On failure: retry with exponential backoff (max 3 attempts)
                → On final failure: log to Application Insights, stop
```

Delivery is at-least-once (Service Bus guarantee). `alert_sent = true` means at least one channel succeeded — per-channel delivery tracking is a Phase 2 refinement.

---

## Alert Volume Management (Phase 2)

High-change environments (active change windows, automated deployments) can produce alert floods. Phase 2 should add:

- **Digest mode** — batch alerts within a configurable window (e.g. 5 minutes) into a single summary with a link to the full change list
- **Suppression windows** — MSP marks a planned change window; alerts are batched and sent as a summary at window close
- **Alert fatigue threshold** — if >N Critical alerts fire within X minutes for the same controller, suppress individuals and send a single "high change activity" summary

Phase 1 sends every alert immediately with no batching.

---

## Proactive Detection (Phase 3+)

Phase 1 alerts are reactive — one change, one alert. The `change_events` schema is designed to support a pattern-detection rules engine over time.

| Pattern | Signal | Rule |
|---|---|---|
| Rapid successive changes | Possible attack or misconfiguration cascade | ≥3 Critical events on the same controller within 60 minutes |
| Out-of-hours changes | Policy violation indicator | Critical event outside business hours (configurable per client site) |
| Repeated object deletion | Configuration conflict or scripted action | Same `object_name`, `change_type = deleted`, ≥2 times in 24 hours |
| Firewall rule count drop | Mass deletion / potential lockout preparation | `/rest/firewallrule` object count decreases >20% in one poll |

Pattern rules run as a separate Azure Function on a schedule, querying `change_events` directly. No schema changes required — the structured fields (`object_name`, `change_type`, `detected_at`, `severity`) already carry the necessary data.

Phase 3 milestone: configurable rules per client-site with an MSP-facing rules builder in the dashboard.
