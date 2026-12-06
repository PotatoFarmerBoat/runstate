# runstate local

Filesystem-backed snapshot and restore for UniFi firewall rules. No cloud
storage, no database, no dependencies — plain ESM on `node >= 20`.

## Why this exists

`packages/storage` writes snapshots to Azure Blob and tracks them in Postgres.
That is right for the SaaS, and wrong for a single operator running a single
controller at home: the `rs-dev` Azure environment was torn down on 2026-07-27,
and standing it back up to protect one homelab firewall is not proportionate.

This package is the local mode. It replaces the Azure blob layer with a
filesystem store and drops the metadata database entirely. Snapshots are JSON
files under a dated directory tree with a flat `index.json` manifest, and that
is the whole store.

It exists to serve [stan](https://github.com/PotatoFarmerBoat/stan), the
local-LLM firewall-change gatekeeper. stan applies changes; this holds the
rollback point. The two run on **different hosts on purpose**: a rule bad enough
to need a rollback is a rule that can cut the applying host off from the
controller, and a recovery path living on the locked-out host is not a recovery
path.

## What is ported, and from where

The write behaviour is not re-derived. It is copied from the packages that
already proved it against a live controller:

| Here | Ported from | Why it matters |
|---|---|---|
| `stripForPut` / `stripForPost` tables | `packages/restore/src/write-client.ts` | Each entry came from a real UniFi write rejection during Sprint 3. Re-deriving them costs a debug session each. |
| deletes → updates → creates | `packages/restore/src/endpoint-restore.ts` | Deletes free constraint space first, e.g. duplicate VLAN ids. |
| pre-restore auto-snapshot | `packages/restore/src/auto-snapshot.ts` | The undo point, captured before any write. |
| sha256 integrity envelope | `packages/storage/src/blob.ts` | Same envelope shape, so a local snapshot reads like a cloud one. |

Two behaviours are new, because this scope spans two related endpoints rather
than one:

- **Group and rule ordering.** A rule can reference a firewall group, so groups
  are created *before* rules and deleted *after* them.
- **Group id remap.** A re-created group comes back with a new `_id`, which
  would leave every rule that referenced the old one pointing at nothing. The
  engine carries the remap and rewrites group references before writing rules.

## Store layout

```
<root>/index.json
<root>/snapshots/<controllerId>/<ruleset>/<YYYY-MM-DD>/<timestamp>__<id>.json
```

`index.json` is a convenience, not the source of truth. If it is lost or
corrupted it is rebuilt by walking the tree.

## Configuration

All via environment. Nothing is read from a file this package ships.

| Variable | Default | Notes |
|---|---|---|
| `RUNSTATE_BIND` | `0.0.0.0` | Must be LAN-reachable — the caller is on another host. |
| `RUNSTATE_PORT` | `8811` | |
| `RUNSTATE_STORE` | `/var/lib/runstate-local` | Snapshot root. |
| `RUNSTATE_TOKEN` | *(empty)* | Bearer token for every route except `/health`. **Empty means open**, and the service says so loudly at startup. |
| `RUNSTATE_CONTROLLER_ID` | `udm-home` | Names the controller in the store tree. |
| `RUNSTATE_UDM_HOST` | `https://192.168.10.1` | |
| `RUNSTATE_UDM_SITE` | `default` | |
| `RUNSTATE_UDM_USER` / `_PASS` | *(empty)* | Least-privilege account, not super-admin. Without these the service still stores snapshots a caller hands it, but cannot read from or write to the controller. |
| `RUNSTATE_PROTECTED_RULE_NAMES` | `GRP_TRUSTED_ADMINS,...` | Rules matching these names are never deleted by a restore, even when absent from the snapshot. The recovery hand must not cause the lockout it exists to fix. |

## Routes

| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | no | Liveness, snapshot count, whether credentials and a token are set. |
| `GET /api/snapshots` | yes | Manifest, newest first. |
| `POST /api/snapshots` | yes | Store state the caller already read. Body: `{ruleset, state:{rules,groups}}`. |
| `POST /api/snapshots/capture` | yes | Read the controller directly and snapshot it. Body: `{ruleset}`. |
| `GET /api/snapshots/:id` | yes | The full envelope, integrity hash included. |
| `POST /api/snapshots/:id/restore` | yes | Restore. Captures an undo point first, refuses a snapshot whose hash does not verify. |

## Run

```bash
RUNSTATE_STORE=/var/lib/runstate-local RUNSTATE_TOKEN=... node src/server.mjs
```

```bash
npm test
```

41 tests, no dependencies, no network.

## Safety properties

- A snapshot whose sha256 does not verify is **never restored**. Writing unknown
  state over known-bad state is worse than doing nothing.
- A restore always captures an undo point **before** its first write, and returns
  that id.
- Rules outside the target ruleset are never touched.
- Controller-owned rules (`attr_no_delete`) and protected names are never deleted.
- A partial failure is reported as `partial`, never as success.

## Zone-based firewall (added 2026-12-06)

When the controller runs the zone-based firewall (UniFi Network 9.x and later),
the legacy `rest/firewallrule` list is empty and every rule is a policy under
`/v2/api/site/{site}/firewall-policies`. `RUNSTATE_FIREWALL_MODE` is `auto`
(default: ask the controller once), `legacy` or `zone`.

In zone mode the same routes keep their shape and callers see policies as
legacy rules (`src/policies.mjs`): Internal to Internal is `LAN_IN`, Internal to
Gateway is `LAN_LOCAL`, External to Internal is `WAN_IN`, Hotspot to Internal is
`GUEST_IN`. What differs:

- `GET /api/controller/mode` answers `zone-policies` or `legacy`.
- `POST /api/controller/rules` creates the policy, then places it with
  `PUT .../firewall-policies/batch-reorder`. `rule_index` means "insert here":
  immediately before the policy that holds that index now. The pair's other
  policies keep their relative order, checked against a fresh read.
- `PUT /api/controller/rules/:id` (reindex by number) answers 501: a policy's
  index is controller-assigned.
- `POST /api/controller/rules/:id/move` (zone mode only, added 2026-12-06) moves
  one policy to just before another, body exactly `{"before":"<policyId>"}`, or
  to the top of its pair, `{"toTop":true}`. The zone pair is the moved policy's
  own. It refuses a missing (404), predefined or protected (403), cross-pair
  (409) target or anchor, anything in or into the band after the predefined
  policies (409), a move across a protected policy (403) and a no-op (409). It
  sends one `batch-reorder` carrying the pair's full user-policy id set and
  nothing else, re-reads, and answers 502 unless the pair reads exactly as
  planned and every other pair as it was. 200 answers
  `{rule, fromIndex, toIndex, order}`.
- `DELETE /api/controller/rules/:id` answers 404 for an unknown policy and 403
  for a predefined or protected one. After the delete it re-reads: the policy
  must be gone and every pair must read as before minus that id, or it is 502.
- A snapshot also stores the raw policies, read by this host. Restore deletes
  policies that were not in the snapshot, re-creates missing ones, then puts the
  pair back in the snapshot's order. `POST .../restore` with `{"dryRun": true}`
  reports what it would do and writes nothing; it is how a snapshot is proven
  readable before it is needed. A snapshot taken before this change holds no
  policies and is refused on a zone controller.

Run the tests with `node --test test/*.test.mjs` (a bare `test/` fails on
Windows).
