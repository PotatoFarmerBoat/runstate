# PLAN — Phase 2 Sprint 1: Config Recover — Endpoint Restore

> Status: DRAFT — awaiting Zac confirmation before any code is written.
> Author: Claude Code
> Created: 2026-05-08

---

## What This Sprint Delivers

A working endpoint restore: an MSP can pick any snapshot from history, see a preview of exactly what will change, confirm, and have the controller's config restored to that point in time. Automatically snapshots current state before applying, so the restore itself is reversible.

**In scope:**
- Write API research — confirm what the UniFi API accepts for PUT/POST/DELETE on each endpoint
- Auto-snapshot before restore — non-negotiable safety net
- Restore preview — diff current state vs chosen snapshot, show before confirming
- Endpoint restore — full overwrite of one config section (e.g. all firewall rules) from a snapshot

**Out of scope (later sprints):**
- Object restore — restoring a single named item (one rule, one SSID)
- Full site restore — all endpoints in dependency order
- Retention/cleanup job
- Periodic integrity sweep
- Restore test automation / compliance evidence packs

---

## Why Endpoint Restore First

Object restore (the "undo button") is the primary value proposition long-term, but it requires matching objects by name across state versions and handling adds/modifies/deletes surgically. Endpoint restore is simpler — replace the whole section — and is still extremely useful for rollback scenarios. It also de-risks the write API first on the simpler operation before adding surgical logic on top.

---

## Step 1 — Write API Research (Before Any Restore Code)

The read API is proven. The write API has not been tested. This step must happen first.

**What to test against the lab UDM:**

| Endpoint | Read (GET) | Create (POST) | Update (PUT /:id) | Delete (DELETE /:id) |
|---|---|---|---|---|
| `/rest/firewallrule` | ✅ Confirmed | ? | ? | ? |
| `/rest/firewallgroup` | ✅ Confirmed | ? | ? | ? |
| `/rest/networkconf` | ✅ Confirmed | ? | ? | ? |
| `/rest/wlanconf` | ✅ Confirmed | ? | ? | ? |
| `/rest/portconf` | ✅ Confirmed | ? | ? | ? |
| `/rest/routing` | ✅ Confirmed | ? | ? | ? |
| `/rest/setting` | ✅ Confirmed | ? | ? | ? |
| `/stat/device` | ✅ Confirmed | Read-only | Read-only | Read-only |

**What we need to know for each endpoint:**
- Does PUT /:id update an existing object? What fields are required vs optional?
- Does POST create a new object? Does it return the new `_id`?
- Does DELETE /:id remove it cleanly?
- Are there any fields that must be stripped before writing back (e.g. `_id`, `site_id`, server-generated fields)?
- Are there write restrictions on `/rest/setting` (global settings may be partial-update only)?

**Method:** Use the existing `client.ts` HTTP client against the lab UDM. Write a throwaway test script on VM 108 — not production code. Document results in API.md.

---

## Step 2 — New Package: `packages/restore`

```
packages/restore/src/
├── write-client.ts    ← PUT/POST/DELETE against UniFi API (informed by Step 1)
├── snapshot-fetch.ts  ← Pull a snapshot from Azure Blob and parse it
├── preview.ts         ← Diff snapshot state vs current live state → RestorePreview
├── auto-snapshot.ts   ← Capture current state immediately before applying restore
├── endpoint-restore.ts ← Apply full endpoint overwrite: delete removed, update modified, create added
└── types.ts           ← RestorePreview, RestoreResult, RestoreStatus types
```

**`RestorePreview` type:**
```typescript
type RestorePreview = {
  endpoint: string;
  snapshotId: string;
  capturedAt: string;
  toCreate: object[];   // in snapshot, not in current state → will POST
  toUpdate: object[];   // in both, different → will PUT
  toDelete: object[];   // in current state, not in snapshot → will DELETE
  unchanged: number;    // count only — not shown to avoid noise
}
```

**`RestoreResult` type:**
```typescript
type RestoreResult = {
  success: boolean;
  preSnapshotId: string;   // snapshot taken before restore — the undo point
  created: number;
  updated: number;
  deleted: number;
  errors: string[];        // partial success is possible — log failures, don't abort all
}
```

---

## Step 3 — New API Routes on the Dashboard

Two new Next.js API routes in `packages/dashboard/src/app/api/restore/`:

| Route | Method | Purpose |
|---|---|---|
| `/api/restore/preview` | GET | Returns RestorePreview for a given snapshotId + endpoint |
| `/api/restore/apply` | POST | Executes the restore. Takes snapshotId + endpoint + confirmed=true |

The `confirmed=true` flag is a hard requirement on the apply route — the frontend must show the preview and require explicit confirmation before this endpoint will execute.

---

## Step 4 — Dashboard UI (Minimal)

Two additions to the dashboard — both minimal, functional over pretty:

**Snapshot history panel** (new page: `/dashboard/snapshots`)
- List of snapshots for a controller, grouped by endpoint
- Each row: timestamp, endpoint, type (baseline / change-triggered), "Preview restore" button

**Restore preview modal**
- Shows the RestorePreview: what will be created, updated, deleted
- "Confirm restore" button — calls `/api/restore/apply`
- Shows RestoreResult after completion: success/failure counts, link to the pre-restore snapshot (the undo point)

---

## Files That Will Change

| File / Package | Change |
|---|---|
| `packages/restore/` | New package — all files new |
| `packages/dashboard/src/app/api/restore/preview/route.ts` | New API route |
| `packages/dashboard/src/app/api/restore/apply/route.ts` | New API route |
| `packages/dashboard/src/app/dashboard/snapshots/page.tsx` | New page |
| `packages/dashboard/src/app/dashboard/snapshots/[id]/restore/page.tsx` | Preview + confirm modal |
| `Technical/API.md` | Write API findings from Step 1 |
| `package.json` (root) | Add `packages/restore` to workspaces |

---

## How We'll Know It Works

Sprint is complete when all of the following are true:

1. **Write API research documented** — API.md updated with confirmed PUT/POST/DELETE behaviour for each endpoint
2. **Auto-snapshot fires** — before any restore, a new snapshot appears in the Blob container and snapshot_metadata table
3. **Preview is accurate** — make a known change to the lab UDM (e.g. add a firewall rule), then preview a restore to a pre-change snapshot — the preview shows exactly that rule in "toDelete"
4. **Endpoint restore applies** — confirm the restore, verify in the UDM UI that the config section matches the snapshot
5. **Pre-restore snapshot is the undo point** — after restore, preview a restore to the pre-restore snapshot and confirm it shows the reverse change
6. **Tests** — unit tests for preview logic, integration test for the full restore cycle against the lab UDM

---

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Write API rejects requests with read-only fields in payload | High | Strip known server-generated fields (`_id`, `site_id`, `attr_hidden_id`) before PUT/POST — document exact list in Step 1 |
| `/rest/setting` uses PATCH semantics, not full PUT | Medium | Test first — may need endpoint-specific write logic |
| Restore leaves controller in partially-applied state if mid-operation failure | Low-Medium | Log each operation independently; report partial success; pre-restore snapshot is always the undo point |
| UDM rejects operations in certain order (dependency) | Low for endpoint restore | Full-site restore (later sprint) handles dependency order — endpoint restore is single-section only |

---

---

## Queued Sprints (After This One)

| Priority | Sprint | What It Is |
|---|---|---|
| 🔴 Urgent | **MSP Onboarding Flow** | The end-to-end flow for an MSP to sign up, add their first controller, and connect it to RunState. Without this, design partners can only be onboarded manually by Zac. Covers: sign-up page, add controller form (host, credentials), first poll triggered, first snapshot confirmed, first alert configured. This is the gate before any design partner can self-serve. |
| 🔴 Urgent | **User Documentation** | How-to guide for MSPs: what RunState does, how to connect a controller, how to read an alert, how to use the restore flow, what the snapshots mean. Required before any design partner onboarding — they need to be able to use the product without Zac on the phone. Format: web-based docs (simple Markdown → static site, or a `/docs` section in the dashboard). |
| 🟠 High | **Dashboard UI Polish** | After backup and restore is functionally complete, invest in UI quality: proper navigation, mobile layout, loading states, error handling, empty states, branding. Not a blocker for design partners (functional over pretty is fine for MVP) but required before any public-facing demo or paying customer. |

---

## Confirmation Required

Before any code is written, confirm:
1. Scope is correct — endpoint restore in Sprint 1, object restore deferred
2. Dashboard UI approach — minimal functional page, not a polished UI
3. Anything from the UniFi user conversations that changes priorities
