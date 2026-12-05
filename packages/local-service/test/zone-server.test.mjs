// The HTTP surface on a zone-based controller.

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "../src/server.mjs";
import { createUnifiClient } from "../src/unifi.mjs";
import { HA_RULE, fakeController, internalOrder } from "./zone-fake.mjs";

const TOKEN = "zone-test-token-0000";
let server;
let base;
let fake;

const call = (method, path, body) =>
  fetch(`${base}${path}`, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, body: await r.json() }));

before(async () => {
  fake = fakeController();
  const client = createUnifiClient({
    host: "https://udm.test", user: "u", pass: "p", transport: fake.transport, firewallMode: "auto",
  });
  const config = {
    bind: "127.0.0.1", port: 0, token: TOKEN,
    storeRoot: await mkdtemp(join(tmpdir(), "runstate-zone-srv-")),
    controller: { id: "t", host: "https://udm.test", site: "default", user: "u", pass: "p" },
    protectedNames: ["GRP_TRUSTED_ADMINS"],
  };
  server = createApp(config, { client });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

describe("zone controller over HTTP", () => {
  test("mode says zone-policies and rules are the policies", async () => {
    assert.deepEqual((await call("GET", "/api/controller/mode")).body, { mode: "zone-policies" });
    const { body } = await call("GET", "/api/controller/rules");
    assert.ok(body.rules.length > 30);
  });

  test("a snapshot carries the raw policies, read by this host", async () => {
    const snap = await call("POST", "/api/snapshots", { ruleset: "LAN_IN", state: { rules: [], groups: [] } });
    assert.equal(snap.status, 201);
    const stored = await call("GET", `/api/snapshots/${snap.body.id}`);
    assert.ok(Array.isArray(stored.body.payload.policies));
    assert.ok(stored.body.payload.policies.length > 30);
  });

  test("create, then restore the snapshot: the pair is back to where it was", async () => {
    const original = internalOrder(fake.state.policies);
    const snap = await call("POST", "/api/snapshots", { ruleset: "LAN_IN", state: { rules: [], groups: [] } });
    const made = await call("POST", "/api/controller/rules", { rule: HA_RULE });
    assert.equal(made.status, 201);
    assert.equal(made.body.rule.rule_index, "10021");
    const dry = await call("POST", `/api/snapshots/${snap.body.id}/restore`, { ruleset: "LAN_IN", dryRun: true });
    assert.equal(dry.body.status, "dry-run");
    const real = await call("POST", `/api/snapshots/${snap.body.id}/restore`, { ruleset: "LAN_IN" });
    assert.equal(real.body.status, "success", JSON.stringify(real.body.errors));
    assert.deepEqual(internalOrder(fake.state.policies), original);
  });

  test("reindex is refused on a zone controller", async () => {
    const { body } = await call("GET", "/api/controller/rules");
    const r = await call("PUT", `/api/controller/rules/${body.rules[0]._id}`, { ruleIndex: 5 });
    assert.equal(r.status, 501);
  });

  test("a predefined policy is not deletable", async () => {
    const { body } = await call("GET", "/api/controller/rules");
    const pre = body.rules.find((r) => r.predefined);
    const r = await call("DELETE", `/api/controller/rules/${pre._id}`);
    assert.equal(r.status, 403);
  });
});
