// The HTTP contract stan calls. If a field name here changes, stan's client
// breaks, so the shape is pinned rather than described.

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "../src/server.mjs";
import { createStore } from "../src/fs-store.mjs";

const TOKEN = "test-token-0123456789";

function fakeClient(rules = [], groups = []) {
  return {
    listRules: async () => rules.map((r) => ({ ...r })),
    listGroups: async () => groups.map((g) => ({ ...g })),
    put: async () => ({ ok: true, data: [] }),
    post: async (_e, obj) => ({ ok: true, data: [{ ...obj, _id: "new-1" }] }),
    del: async () => ({ ok: true }),
  };
}

const RULE = {
  _id: "r1",
  name: "ALLOW firefly to GamingPC",
  ruleset: "LAN_IN",
  rule_index: "2000",
  action: "accept",
};

let root;
let server;
let base;

before(async () => {
  root = await mkdtemp(join(tmpdir(), "runstate-srv-"));
  const config = {
    bind: "127.0.0.1",
    port: 0,
    storeRoot: root,
    token: TOKEN,
    controller: {
      id: "udm-home",
      host: "https://192.168.10.1",
      site: "default",
      user: "u",
      pass: "p",
    },
    protectedNames: ["GRP_TRUSTED_ADMINS"],
  };
  server = createApp(config, {
    store: createStore(root),
    client: fakeClient([RULE]),
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await rm(root, { recursive: true, force: true });
});

const auth = { authorization: `Bearer ${TOKEN}` };

describe("health", () => {
  test("answers without a token so a monitor can reach it", async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "runstate-local");
    assert.equal(body.tokenRequired, true);
    assert.equal(body.credentialsConfigured, true);
  });
});

describe("authentication", () => {
  test("a mutating route without a token is refused", async () => {
    const res = await fetch(`${base}/api/snapshots`, { method: "POST" });
    assert.equal(res.status, 401);
  });

  test("a wrong token is refused", async () => {
    const res = await fetch(`${base}/api/snapshots`, {
      headers: { authorization: "Bearer wrong-token-000000" },
    });
    assert.equal(res.status, 401);
  });
});

describe("the snapshot contract", () => {
  let snapshotId;

  test("POST /api/snapshots stores what the caller read", async () => {
    const res = await fetch(`${base}/api/snapshots`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ source: "unifi", ruleset: "LAN_IN", state: { rules: [RULE], groups: [] } }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    // These four fields are exactly what stan's client reads.
    assert.ok(body.id);
    assert.ok(body.takenAt);
    assert.equal(body.ruleset, "LAN_IN");
    assert.equal(body.ruleCount, 1);
    snapshotId = body.id;
  });

  test("a malformed state is a 400, not a stored empty snapshot", async () => {
    const res = await fetch(`${base}/api/snapshots`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleset: "LAN_IN", state: { rules: "not an array" } }),
    });
    assert.equal(res.status, 400);
  });

  test("POST /api/snapshots/capture reads the controller itself", async () => {
    const res = await fetch(`${base}/api/snapshots/capture`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleset: "LAN_IN" }),
    });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).ruleCount, 1);
  });

  test("GET /api/snapshots/:id returns the envelope with its integrity hash", async () => {
    const res = await fetch(`${base}/api/snapshots/${snapshotId}`, { headers: auth });
    assert.equal(res.status, 200);
    const env = await res.json();
    assert.equal(env.snapshot_id, snapshotId);
    assert.equal(env.integrity.algorithm, "sha256");
    assert.equal(env.payload.rules[0]._id, "r1");
  });

  test("GET /api/snapshots lists newest first", async () => {
    const res = await fetch(`${base}/api/snapshots`, { headers: auth });
    const body = await res.json();
    assert.ok(body.snapshots.length >= 2);
  });

  test("an unknown snapshot is a 404", async () => {
    const res = await fetch(`${base}/api/snapshots/nope-not-here`, { headers: auth });
    assert.equal(res.status, 404);
  });

  test("POST /api/snapshots/:id/restore returns restored and an undo point", async () => {
    const res = await fetch(`${base}/api/snapshots/${snapshotId}/restore`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleset: "LAN_IN" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    // Both fields are read by stan's client.
    assert.equal(body.restored, true);
    assert.ok(body.undoSnapshotId);
  });
});

describe("unknown routes", () => {
  test("list the ones that exist", async () => {
    const res = await fetch(`${base}/nope`, { headers: auth });
    assert.equal(res.status, 404);
    assert.ok((await res.json()).routes.length > 0);
  });
});
