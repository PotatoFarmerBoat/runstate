# Phase 1 Build Roadmap — UniFi Config Guard

> Maps Phase 1 features to packages, dependencies, and build order.
> Source of truth for `/plan-feature` and `/execute-feature` sequencing.
> See CLAUDE.md Current Sprint for overall phase status.

---

## Phase 1 Goal

A working MVP that: polls a UniFi controller → detects config changes → stores snapshots → dispatches a Slack alert. No UI required for Phase 1 completion.

---

## Build Order

Features must be built in dependency order. Do not start a feature until its dependencies are complete.

### Wave 1 — Foundation (no dependencies)

| # | Feature | Package | Plan file | Status |
|---|---|---|---|---|
| 1.1 | **auth** | `packages/connector` | _(exists — auth.ts written)_ | ✅ Done |
| 1.2 | **endpoint-fetcher** | `packages/connector` | `.planning/endpoint-fetcher-PLAN.md` | ⏳ Not started |

**endpoint-fetcher**: fetch all Phase 1 config endpoints from UDM (networkconf, wlanconf, firewallrule, portforward, routing, portconf, setting/mgmt). Returns typed JSON per endpoint. Depends on auth.ts session.

---

### Wave 2 — Core logic (depends on Wave 1)

| # | Feature | Package | Plan file | Status |
|---|---|---|---|---|
| 2.1 | **poller** | `packages/connector` | `.planning/poller-PLAN.md` | ⏳ Not started |
| 2.2 | **diff-engine** | `packages/diff-engine` | `.planning/diff-engine-PLAN.md` | ⏳ Not started |

**poller**: Azure Timer Function wrapper. Calls auth → endpoint-fetcher → stores snapshot → triggers diff. Depends on 1.1, 1.2.

**diff-engine**: raw JSON diff between two snapshots. Returns structured diff object. Depends on 1.2 (needs typed snapshot format).

---

### Wave 3 — Persistence (depends on Wave 2)

| # | Feature | Package | Plan file | Status |
|---|---|---|---|---|
| 3.1 | **snapshot-storage** | `packages/storage` | `.planning/snapshot-storage-PLAN.md` | ⏳ Not started |
| 3.2 | **semantic-diff** | `packages/diff-engine` | `.planning/semantic-diff-PLAN.md` | ⏳ Not started |

**snapshot-storage**: write raw JSON snapshot to Azure Blob Storage (immutable). Store metadata in PostgreSQL. Depends on 2.1.

**semantic-diff**: human-readable descriptions for each diff type (SSID added, firewall rule changed, etc.). Depends on 2.2.

---

### Wave 4 — Alerting (depends on Wave 3)

| # | Feature | Package | Plan file | Status |
|---|---|---|---|---|
| 4.1 | **slack-alert** | `packages/alerts` | `.planning/slack-alert-PLAN.md` | ⏳ Not started |
| 4.2 | **alert-dispatcher** | `packages/alerts` | `.planning/alert-dispatcher-PLAN.md` | ⏳ Not started |

**slack-alert**: format and POST a Slack message for a semantic diff. Webhook-based (no Slack SDK needed at MVP).

**alert-dispatcher**: route diff events to configured alert channels. Depends on 3.2, 4.1.

---

### Wave 5 — Azure deployment (depends on Wave 4)

| # | Feature | Package | Plan file | Status |
|---|---|---|---|---|
| 5.1 | **azure-infra** | `infra/` | `.planning/azure-infra-PLAN.md` | ⏳ Not started |
| 5.2 | **ci-cd** | `.github/workflows/` | `.planning/ci-cd-PLAN.md` | ⏳ Not started |

**Blocked by OI-04** — Azure tenant must be set up before infra work begins.

---

## Phase 1 Complete When

- [ ] Poller running on Azure Timer Function (5-min interval)
- [ ] Config changes on UDM trigger a Slack alert within 10 minutes
- [ ] Snapshots stored in Azure Blob with immutable policy
- [ ] Full test suite passing at coverage targets
- [ ] At least one design partner has seen a live demo
