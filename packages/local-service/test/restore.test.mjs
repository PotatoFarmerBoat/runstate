// The restore engine — ordering, guards, and the group id remap.

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createStore } from "../src/fs-store.mjs";
import { diffCollection, remapGroupRefs, restoreSnapshot } from "../src/restore.mjs";
import { parseSetCookies, stripForPost, stripForPut } from "../src/unifi.mjs";

const CONTROLLER = { id: "udm-home", host: "https://192.168.10.1", site: "default" };

function rule(over = {}) {
  return {
    _id: "r1",
    name: "ALLOW a to b",
    ruleset: "LAN_IN",
    rule_index: "2000",
    action: "accept",
    enabled: true,
    ...over,
  };
}

/** Records every write in order so the ordering contract can be asserted. */
function fakeClient({ rules = [], groups = [], failOn = null } = {}) {
  const calls = [];
  let created = 0;
  return {
    calls,
    listRules: async () => rules.map((r) => ({ ...r })),
    listGroups: async () => groups.map((g) => ({ ...g })),
    put: async (endpoint, id, obj) => {
      calls.push({ op: "put", endpoint, id, obj });
      if (failOn === "put") return { ok: false, error: "api.err.Invalid" };
      return { ok: true, data: [{ ...obj, _id: id }] };
    },
    post: async (endpoint, obj) => {
      calls.push({ op: "post", endpoint, obj });
      if (failOn === "post") return { ok: false, error: "api.err.Invalid" };
      created += 1;
      return { ok: true, data: [{ ...obj, _id: `new-${created}` }] };
    },
    del: async (endpoint, id) => {
      calls.push({ op: "del", endpoint, id });
      if (failOn === "del") return { ok: false, error: "api.err.Invalid" };
      return { ok: true };
    },
  };
}

let root;
before(async () => {
  root = await mkdtemp(join(tmpdir(), "runstate-restore-"));
});
after(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("field stripping (ported from write-client.ts)", () => {
  test("base fields never reach the controller", () => {
    const out = stripForPut("/rest/firewallrule", { _id: "x", site_id: "s", __v: 0, name: "n" });
    assert.deepEqual(out, { name: "n" });
  });

  test("post-only fields are stripped for networkconf and kept elsewhere", () => {
    const obj = { _id: "x", attr_no_delete: true, name: "n" };
    assert.equal(stripForPost("/rest/networkconf", obj).attr_no_delete, undefined);
    assert.equal(stripForPost("/rest/firewallrule", obj).attr_no_delete, true);
  });

  test("wlanconf drops the server-computed field on every write", () => {
    const obj = { _id: "x", broadcasting_aps: ["a"], name: "n" };
    assert.equal(stripForPut("/rest/wlanconf", obj).broadcasting_aps, undefined);
    assert.equal(stripForPost("/rest/wlanconf", obj).broadcasting_aps, undefined);
  });
});

describe("multi-cookie login parsing", () => {
  test("every cookie value is kept", () => {
    const out = parseSetCookies(["TOKEN=abc; Path=/; HttpOnly", "UBIC_AUTH=def; Path=/"]);
    assert.equal(out, "TOKEN=abc; UBIC_AUTH=def");
  });

  test("a single string value still parses", () => {
    assert.equal(parseSetCookies("TOKEN=abc; Path=/"), "TOKEN=abc");
  });

  test("no cookies yields an empty string", () => {
    assert.equal(parseSetCookies(undefined), "");
  });
});

describe("diff", () => {
  test("missing objects are creates, changed ones updates, extras deletes", () => {
    const snap = [rule({ _id: "r1", name: "keep" }), rule({ _id: "r2", name: "changed-new" })];
    const cur = [rule({ _id: "r2", name: "changed-old" }), rule({ _id: "r3", name: "extra" })];
    const d = diffCollection(snap, cur);
    assert.deepEqual(d.toCreate.map((o) => o._id), ["r1"]);
    assert.deepEqual(d.toUpdate.map((o) => o._id), ["r2"]);
    assert.deepEqual(d.toDelete.map((o) => o._id), ["r3"]);
  });

  test("volatile fields do not count as a difference", () => {
    const snap = [rule({ _id: "r1", site_id: "old", __v: 1 })];
    const cur = [rule({ _id: "r1", site_id: "new", __v: 9 })];
    assert.equal(diffCollection(snap, cur).toUpdate.length, 0);
  });

  test("a controller-owned rule is never deleted", () => {
    const cur = [rule({ _id: "r9", name: "predefined", attr_no_delete: true })];
    const d = diffCollection([], cur, { guardUndeletable: true });
    assert.equal(d.toDelete.length, 0);
    assert.match(d.skipped[0].reason, /not deletable/);
  });

  test("a protected rule is never deleted, even when absent from the snapshot", () => {
    const cur = [rule({ _id: "r9", name: "ALLOW GRP_TRUSTED_ADMINS to UDM" })];
    const d = diffCollection([], cur, { protectedNames: ["GRP_TRUSTED_ADMINS"] });
    assert.equal(d.toDelete.length, 0);
    assert.match(d.skipped[0].reason, /protected name/);
  });
});

describe("group id remap", () => {
  test("rule references follow a re-created group to its new id", () => {
    const remap = new Map([["g-old", "g-new"]]);
    const out = remapGroupRefs(
      rule({ src_firewallgroup_ids: ["g-old"], dst_firewallgroup_ids: ["g-other"] }),
      remap,
    );
    assert.deepEqual(out.src_firewallgroup_ids, ["g-new"]);
    assert.deepEqual(out.dst_firewallgroup_ids, ["g-other"]);
  });

  test("an empty remap leaves the rule untouched", () => {
    const r = rule({ src_firewallgroup_ids: ["g1"] });
    assert.equal(remapGroupRefs(r, new Map()), r);
  });
});

describe("restore", () => {
  async function seed(payload, ruleset = "LAN_IN") {
    const store = createStore(root);
    const entry = await store.put({ controller: CONTROLLER, ruleset, payload });
    return { store, snapshotId: entry.id };
  }

  test("the undo point is captured before any write", async () => {
    const { store, snapshotId } = await seed({ rules: [rule()], groups: [] });
    const client = fakeClient({ rules: [rule({ _id: "r-live", name: "live only" })] });
    const result = await restoreSnapshot({ client, store, snapshotId, controller: CONTROLLER });

    assert.ok(result.undoSnapshotId, "an undo snapshot id is returned");
    const undo = await store.get(result.undoSnapshotId);
    assert.equal(undo.snapshot_type, "pre-restore");
    assert.equal(undo.payload.rules[0]._id, "r-live", "the undo point holds pre-restore state");
  });

  test("order is deletes, then group creates, then rule writes", async () => {
    const { store, snapshotId } = await seed({
      rules: [rule({ _id: "r-new", name: "to create" })],
      groups: [{ _id: "g-new", name: "to create" }],
    });
    const client = fakeClient({
      rules: [rule({ _id: "r-extra", name: "to delete" })],
      groups: [{ _id: "g-extra", name: "to delete" }],
    });
    const result = await restoreSnapshot({ client, store, snapshotId, controller: CONTROLLER });
    assert.equal(result.status, "success");

    const seq = client.calls.map((c) => `${c.op}:${c.endpoint.split("/").pop()}`);
    assert.deepEqual(seq, [
      "del:firewallrule",
      "del:firewallgroup",
      "post:firewallgroup",
      "post:firewallrule",
    ]);
  });

  test("a rule created after its group carries the group's new id", async () => {
    const { store, snapshotId } = await seed({
      rules: [rule({ _id: "r-new", src_firewallgroup_ids: ["g-old"] })],
      groups: [{ _id: "g-old", name: "admins" }],
    });
    const client = fakeClient();
    await restoreSnapshot({ client, store, snapshotId, controller: CONTROLLER });

    const rulePost = client.calls.find((c) => c.op === "post" && c.endpoint.includes("firewallrule"));
    assert.deepEqual(rulePost.obj.src_firewallgroup_ids, ["new-1"]);
  });

  test("rules outside the target ruleset are left alone", async () => {
    const { store, snapshotId } = await seed({ rules: [rule()], groups: [] });
    const client = fakeClient({
      rules: [rule(), rule({ _id: "r-other", ruleset: "LAN_LOCAL", name: "other ruleset" })],
    });
    await restoreSnapshot({ client, store, snapshotId, controller: CONTROLLER });
    assert.equal(
      client.calls.some((c) => c.id === "r-other"),
      false,
      "a rule in another ruleset is never touched",
    );
  });

  test("a corrupt snapshot is refused before anything is written", async () => {
    const dir = await mkdtemp(join(tmpdir(), "runstate-corrupt-"));
    const store = createStore(dir);
    const entry = await store.put({
      controller: CONTROLLER,
      ruleset: "LAN_IN",
      payload: { rules: [rule()], groups: [] },
    });
    const original = store.get.bind(store);
    store.get = async (id) => {
      const env = await original(id);
      if (env) env.payload.rules.push(rule({ _id: "injected" }));
      return env;
    };
    const client = fakeClient();
    const result = await restoreSnapshot({
      client,
      store,
      snapshotId: entry.id,
      controller: CONTROLLER,
    });
    assert.equal(result.status, "failed");
    assert.match(result.errors[0], /integrity check failed/);
    assert.equal(client.calls.length, 0, "nothing was written");
    await rm(dir, { recursive: true, force: true });
  });

  test("an unknown snapshot fails rather than restoring nothing quietly", async () => {
    const store = createStore(root);
    const client = fakeClient();
    const result = await restoreSnapshot({
      client,
      store,
      snapshotId: "not-a-snapshot",
      controller: CONTROLLER,
    });
    assert.equal(result.status, "failed");
    assert.equal(client.calls.length, 0);
  });

  test("a partial failure is reported as partial, not as success", async () => {
    const { store, snapshotId } = await seed({
      rules: [rule({ _id: "r-new" })],
      groups: [],
    });
    const client = fakeClient({
      rules: [rule({ _id: "r-extra", name: "to delete" })],
      failOn: "post",
    });
    const result = await restoreSnapshot({ client, store, snapshotId, controller: CONTROLLER });
    assert.equal(result.status, "partial");
    assert.equal(result.restored, false);
    assert.ok(result.errors.length > 0);
  });

  test("a clean restore reports success and restored=true", async () => {
    const { store, snapshotId } = await seed({ rules: [rule()], groups: [] });
    const client = fakeClient({ rules: [rule()] });
    const result = await restoreSnapshot({ client, store, snapshotId, controller: CONTROLLER });
    assert.equal(result.status, "success");
    assert.equal(result.restored, true);
  });
});
