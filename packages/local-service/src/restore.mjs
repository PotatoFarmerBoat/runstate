// Restore engine, scoped to firewall rules and groups.
//
// Ported from `packages/restore/src/endpoint-restore.ts`, keeping its proven
// order of operations:
//
//   1. capture a pre-restore auto-snapshot (the undo point)
//   2. deletes first — they free constraint space
//   3. updates
//   4. creates
//
// Two things are new here, because this scope spans two related endpoints
// rather than one. First, groups and rules interleave in a fixed order: a rule
// can reference a group, so groups are created before rules and deleted after
// them. Second, a re-created group comes back with a new `_id`, which would
// leave every rule that referenced the old one pointing at nothing — so the
// engine carries an id remap and rewrites group references before writing rules.

import { verifyIntegrity } from "./fs-store.mjs";
import {
  POLICY_VOLATILE,
  pairForRuleset,
  pairPolicies,
  policyToRule,
  splitBands,
  stripPolicy,
  zoneTable,
} from "./policies.mjs";

const RULE_ENDPOINT = "/rest/firewallrule";
const GROUP_ENDPOINT = "/rest/firewallgroup";

/** Volatile or server-owned fields that must not count as a difference. */
const IGNORED_ON_COMPARE = new Set(["_id", "site_id", "__v"]);

function comparable(obj, ignore = IGNORED_ON_COMPARE) {
  const entries = Object.entries(obj)
    .filter(([k]) => !ignore.has(k))
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}

function inRuleset(rule, ruleset) {
  return String(rule.ruleset ?? "").toUpperCase() === String(ruleset).toUpperCase();
}

/** Predefined rules the controller owns cannot be deleted through the API. */
function isUndeletable(rule) {
  return rule.attr_no_delete === true;
}

function isProtected(obj, protectedNames) {
  const name = String(obj.name ?? "");
  return protectedNames.some((p) => p !== "" && name.toLowerCase().includes(p.toLowerCase()));
}

/**
 * Diffs a snapshot against current state for one collection.
 * Returns the three action lists, keyed by `_id`.
 */
export function diffCollection(
  snapshotItems,
  currentItems,
  { protectedNames = [], guardUndeletable = false, ignore = IGNORED_ON_COMPARE } = {},
) {
  const snapById = new Map(snapshotItems.map((o) => [o._id, o]));
  const curById = new Map(currentItems.map((o) => [o._id, o]));

  const toCreate = [];
  const toUpdate = [];
  const toDelete = [];
  const skipped = [];

  for (const [id, snap] of snapById) {
    const cur = curById.get(id);
    if (!cur) {
      toCreate.push(snap);
    } else if (comparable(snap, ignore) !== comparable(cur, ignore)) {
      toUpdate.push(snap);
    }
  }

  for (const [id, cur] of curById) {
    if (snapById.has(id)) continue;
    if (guardUndeletable && isUndeletable(cur)) {
      skipped.push({ id, name: cur.name, reason: "controller-owned, not deletable" });
      continue;
    }
    if (isProtected(cur, protectedNames)) {
      skipped.push({ id, name: cur.name, reason: "protected name, never deleted by restore" });
      continue;
    }
    toDelete.push(cur);
  }

  return { toCreate, toUpdate, toDelete, skipped };
}

/** Rewrites a rule's group references through an old-id to new-id remap. */
export function remapGroupRefs(rule, remap) {
  if (remap.size === 0) return rule;
  const fix = (ids) =>
    Array.isArray(ids) ? ids.map((id) => remap.get(id) ?? id) : ids;
  const out = { ...rule };
  if (rule.src_firewallgroup_ids) out.src_firewallgroup_ids = fix(rule.src_firewallgroup_ids);
  if (rule.dst_firewallgroup_ids) out.dst_firewallgroup_ids = fix(rule.dst_firewallgroup_ids);
  return out;
}

/**
 * Restores one ruleset from a snapshot.
 *
 * `client` is a UniFi client from unifi.mjs. `store` is a filesystem store from
 * fs-store.mjs. Returns a result describing every action and any errors; a
 * "partial" status means some writes landed and some did not, which the caller
 * must surface rather than swallow.
 */
export async function restoreSnapshot({
  client,
  store,
  snapshotId,
  controller,
  protectedNames = [],
  dryRun = false,
}) {
  const envelope = await store.get(snapshotId);
  if (!envelope) {
    return { status: "failed", errors: [`snapshot ${snapshotId} not found`], items: [] };
  }

  const integrity = verifyIntegrity(envelope);
  if (!integrity.ok) {
    // Restoring a corrupt snapshot is worse than not restoring at all: it would
    // write unknown state over known-bad state.
    return { status: "failed", errors: [integrity.reason], items: [] };
  }

  const ruleset = envelope.ruleset;

  // Zone-based firewall: the snapshot must carry the policies themselves. The
  // legacy rule list in it is a translation and cannot be written back.
  if (typeof client.mode === "function" && (await client.mode()) === "zone") {
    if (!Array.isArray(envelope.payload?.policies)) {
      return {
        status: "failed",
        errors: [
          "this controller runs the zone-based firewall and the snapshot holds no policies " +
            "(it was taken before policy support). Refusing to restore from a translation.",
        ],
        items: [],
      };
    }
    return restoreZonePolicies({ client, store, envelope, controller, protectedNames, dryRun });
  }

  const snapRules = (envelope.payload?.rules ?? []).filter((r) => inRuleset(r, ruleset));
  const snapGroups = envelope.payload?.groups ?? [];

  // Step 1 — the undo point, captured before anything is written.
  let undoSnapshotId;
  try {
    const [rules, groups] = await Promise.all([client.listRules(), client.listGroups()]);
    const entry = await store.put({
      controller,
      ruleset,
      snapshotType: "pre-restore",
      payload: { rules, groups },
    });
    undoSnapshotId = entry.id;
  } catch (err) {
    return {
      status: "failed",
      errors: [`failed to capture the pre-restore snapshot: ${String(err)}`],
      items: [],
    };
  }

  const [currentRulesAll, currentGroups] = await Promise.all([
    client.listRules(),
    client.listGroups(),
  ]);
  const currentRules = currentRulesAll.filter((r) => inRuleset(r, ruleset));

  const ruleDiff = diffCollection(snapRules, currentRules, {
    protectedNames,
    guardUndeletable: true,
  });
  const groupDiff = diffCollection(snapGroups, currentGroups, { protectedNames });

  const items = [];
  const errors = [];
  const record = (action, endpoint, obj, res) => {
    const name = obj.name ?? obj._id;
    if (res.ok) {
      items.push({ action, endpoint, objectId: obj._id, objectName: name, status: "ok" });
    } else {
      const msg = `${action.toUpperCase()} ${endpoint} "${name}" failed: ${res.error ?? "unknown"}`;
      items.push({ action, endpoint, objectId: obj._id, objectName: name, status: "error", error: msg });
      errors.push(msg);
    }
  };

  // Step 2 — deletes. Rules before groups: a group cannot be removed while a
  // rule still references it.
  for (const rule of ruleDiff.toDelete) {
    record("delete", RULE_ENDPOINT, rule, await client.del(RULE_ENDPOINT, rule._id));
  }
  for (const group of groupDiff.toDelete) {
    record("delete", GROUP_ENDPOINT, group, await client.del(GROUP_ENDPOINT, group._id));
  }

  // Step 3 — creates for groups, before any rule that might reference them.
  // A re-created group returns a new _id, so build the remap as we go.
  const groupIdRemap = new Map();
  for (const group of groupDiff.toCreate) {
    const res = await client.post(GROUP_ENDPOINT, group);
    record("create", GROUP_ENDPOINT, group, res);
    const newId = res.data?.[0]?._id;
    if (res.ok && newId && newId !== group._id) groupIdRemap.set(group._id, newId);
  }
  for (const group of groupDiff.toUpdate) {
    record("update", GROUP_ENDPOINT, group, await client.put(GROUP_ENDPOINT, group._id, group));
  }

  // Step 4 — rule updates, then rule creates, both through the remap.
  for (const rule of ruleDiff.toUpdate) {
    const mapped = remapGroupRefs(rule, groupIdRemap);
    record("update", RULE_ENDPOINT, rule, await client.put(RULE_ENDPOINT, rule._id, mapped));
  }
  for (const rule of ruleDiff.toCreate) {
    const mapped = remapGroupRefs(rule, groupIdRemap);
    record("create", RULE_ENDPOINT, rule, await client.post(RULE_ENDPOINT, mapped));
  }

  const skipped = [...ruleDiff.skipped, ...groupDiff.skipped];
  const hasErrors = errors.length > 0;
  const hasSuccess = items.some((i) => i.status === "ok");
  const status = hasErrors ? (hasSuccess ? "partial" : "failed") : "success";

  return {
    status,
    restored: status === "success",
    snapshotId,
    undoSnapshotId,
    ruleset,
    items,
    skipped,
    errors,
  };
}


/**
 * Restores one zone pair's user-defined policies from a snapshot.
 *
 * Same order of work as the legacy path: undo point first, then deletes,
 * updates, creates. Then one more step the legacy model never needed: put the
 * pair back in the snapshot's order, because a policy's place in the chain is
 * part of what it does. A re-created policy comes back with a new id, so the
 * order is mapped through the same old-to-new remap.
 *
 * With `dryRun` nothing is written, not even the undo point: it reports what a
 * restore would do, which is how a snapshot is proven readable before it is
 * needed.
 */
async function restoreZonePolicies({ client, store, envelope, controller, protectedNames, dryRun }) {
  const ruleset = envelope.ruleset;
  const table = zoneTable(await client.listZones());
  const pair = pairForRuleset(ruleset, table);
  if (!pair) {
    return { status: "failed", errors: [`ruleset ${ruleset} has no zone pair on this controller`], items: [] };
  }
  const srcId = pair.src._id;
  const dstId = pair.dst._id;
  const snapPolicies = pairPolicies(envelope.payload.policies, srcId, dstId);

  const currentAll = await client.listPolicies();
  const current = pairPolicies(currentAll, srcId, dstId);
  const diff = diffCollection(snapPolicies, current, { protectedNames, ignore: POLICY_VOLATILE });

  const snapOrder = snapPolicies.map((p) => p._id);
  const orderNow = current.map((p) => p._id);
  const wantsReorder =
    diff.toCreate.length > 0 ||
    diff.toDelete.length > 0 ||
    snapOrder.filter((id) => orderNow.includes(id)).join(">") !==
      orderNow.filter((id) => snapOrder.includes(id)).join(">");

  if (dryRun) {
    return {
      status: "dry-run",
      restored: false,
      snapshotId: envelope.snapshot_id,
      ruleset,
      plan: {
        create: diff.toCreate.map((p) => p.name),
        update: diff.toUpdate.map((p) => p.name),
        delete: diff.toDelete.map((p) => p.name),
        reorder: wantsReorder,
        snapshotPolicies: snapPolicies.length,
        currentPolicies: current.length,
      },
      skipped: diff.skipped,
      items: [],
      errors: [],
    };
  }

  let undoSnapshotId;
  try {
    const groups = await client.listGroups();
    const entry = await store.put({
      controller,
      ruleset,
      snapshotType: "pre-restore",
      payload: {
        rules: currentAll.map((p) => policyToRule(p, table)),
        groups,
        policies: currentAll,
      },
    });
    undoSnapshotId = entry.id;
  } catch (err) {
    return {
      status: "failed",
      errors: [`failed to capture the pre-restore snapshot: ${String(err)}`],
      items: [],
    };
  }

  const items = [];
  const errors = [];
  const record = (action, obj, res) => {
    const name = obj.name ?? obj._id;
    if (res.ok) {
      items.push({ action, endpoint: "firewall-policies", objectId: obj._id, objectName: name, status: "ok" });
    } else {
      const msg = `${action.toUpperCase()} firewall-policies "${name}" failed: ${res.error ?? "unknown"}`;
      items.push({ action, endpoint: "firewall-policies", objectId: obj._id, objectName: name, status: "error", error: msg });
      errors.push(msg);
    }
  };

  for (const p of diff.toDelete) {
    record("delete", p, await client.callV2("DELETE", `/firewall-policies/${p._id}`));
  }
  for (const p of diff.toUpdate) {
    record("update", p, await client.callV2("PUT", `/firewall-policies/${p._id}`, stripPolicy(p)));
  }
  const remap = new Map();
  for (const p of diff.toCreate) {
    const res = await client.callV2("POST", "/firewall-policies", stripPolicy(p));
    record("create", p, res);
    if (res.ok && res.data?._id && res.data._id !== p._id) remap.set(p._id, res.data._id);
  }

  // Back into the snapshot's order. Read what is there now, not what we expect.
  if (errors.length === 0) {
    const wanted = snapPolicies.map((p) => ({ ...p, _id: remap.get(p._id) ?? p._id }));
    const now = pairPolicies(await client.listPolicies(), srcId, dstId).map((p) => p._id);
    if (now.join(">") !== wanted.map((p) => p._id).join(">")) {
      const { before, after } = splitBands(wanted);
      const res = await client.callV2("PUT", "/firewall-policies/batch-reorder", {
        source_zone_id: srcId,
        destination_zone_id: dstId,
        before_predefined_ids: before,
        after_predefined_ids: after,
      });
      record("reorder", { _id: `${srcId}>${dstId}`, name: `${ruleset} order` }, res);
    }
    const read = pairPolicies(await client.listPolicies(), srcId, dstId).map((p) => p._id);
    if (errors.length === 0 && read.join(">") !== wanted.map((p) => p._id).join(">")) {
      errors.push(`the pair does not read in the snapshot's order after the restore`);
    }
  }

  const hasErrors = errors.length > 0;
  const hasSuccess = items.some((i) => i.status === "ok");
  const status = hasErrors ? (hasSuccess ? "partial" : "failed") : "success";
  return {
    status,
    restored: status === "success",
    snapshotId: envelope.snapshot_id,
    undoSnapshotId,
    ruleset,
    items,
    skipped: diff.skipped,
    errors,
  };
}
