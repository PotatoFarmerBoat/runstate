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

const RULE_ENDPOINT = "/rest/firewallrule";
const GROUP_ENDPOINT = "/rest/firewallgroup";

/** Volatile or server-owned fields that must not count as a difference. */
const IGNORED_ON_COMPARE = new Set(["_id", "site_id", "__v"]);

function comparable(obj) {
  const entries = Object.entries(obj)
    .filter(([k]) => !IGNORED_ON_COMPARE.has(k))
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
export function diffCollection(snapshotItems, currentItems, { protectedNames = [], guardUndeletable = false } = {}) {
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
    } else if (comparable(snap) !== comparable(cur)) {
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
