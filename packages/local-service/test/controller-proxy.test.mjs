// The controller passthrough.
//
// This exists so the controller password is stored in one file on one host
// instead of copied to every machine that wants to read or change a rule.
// Callers ask here and hold only a service token.

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp, isProtectedName } from "../src/server.mjs";
import { createStore } from "../src/fs-store.mjs";

const TOKEN = "proxy-test-token-000";

const ADMIN_RULE = {
  _id: "radmin",
  name: "ALLOW GRP_TRUSTED_ADMINS to UDM - management",
  ruleset: "LAN_IN",
  rule_index: "2000",
  action: "accept",
};
const PLAIN_RULE = {
  _id: "rplain",
  name: "ALLOW firefly to GamingPC",
  ruleset: "LAN_IN",
  rule_index: "2001",
  action: "accept",
};

let root;
let server;
let base;
let calls;

before(async () => {
  root = await mkdtemp(join(tmpdir(), "runstate-proxy-"));
  calls = [];
  const client = {
    listRules: async () => [ADMIN_RULE, PLAIN_RULE],
    listGroups: async () => [{ _id: "g1", name: "GRP_TRUSTED_ADMINS" }],
    post: async (endpoint, obj) => {
      calls.push({ op: "post", endpoint, obj });
      return { ok: true, data: [{ ...obj, _id: "created-1" }] };
    },
    del: async (endpoint, id) => {
      calls.push({ op: "del", endpoint, id });
      return { ok: true };
    },
    probe: async () => true,
  };
  server = createApp(
    {
      bind: "127.0.0.1",
      port: 0,
      storeRoot: root,
      token: TOKEN,
      controller: { id: "udm-home", host: "https://192.168.10.1", site: "default", user: "u", pass: "p" },
      protectedNames: ["GRP_TRUSTED_ADMINS"],
    },
    { store: createStore(root), client },
  );
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await rm(root, { recursive: true, force: true });
});

const auth = { authorization: `Bearer ${TOKEN}` };

describe("reads", () => {
  test("rules come back under the key the caller expects", async () => {
    const res = await fetch(`${base}/api/controller/rules`, { headers: auth });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.rules.length, 2);
    assert.equal(body.rules[0]._id, "radmin");
  });

  test("groups come back under the key the caller expects", async () => {
    const body = await (await fetch(`${base}/api/controller/groups`, { headers: auth })).json();
    assert.equal(body.groups[0].name, "GRP_TRUSTED_ADMINS");
  });

  test("probe reports controller liveness", async () => {
    const body = await (await fetch(`${base}/api/controller/probe`, { headers: auth })).json();
    assert.equal(body.ok, true);
  });
});

describe("writes", () => {
  test("a rule create is forwarded and the created rule returned", async () => {
    const res = await fetch(`${base}/api/controller/rules`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ rule: { name: "n", ruleset: "LAN_IN", rule_index: "2998" } }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.rule._id, "created-1");
    assert.equal(calls.at(-1).endpoint, "/rest/firewallrule");
  });

  test("a missing rule body is a 400", async () => {
    const res = await fetch(`${base}/api/controller/rules`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  });

  test("an ordinary rule can be deleted", async () => {
    const res = await fetch(`${base}/api/controller/rules/rplain`, {
      method: "DELETE",
      headers: auth,
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).deleted, "rplain");
  });
});

describe("the admin path is guarded on this side too", () => {
  test("deleting the protected rule is refused, whoever asks", async () => {
    const before = calls.length;
    const res = await fetch(`${base}/api/controller/rules/radmin`, {
      method: "DELETE",
      headers: auth,
    });
    assert.equal(res.status, 403);
    assert.match((await res.json()).detail, /protected admin path/);
    assert.equal(calls.length, before, "nothing was forwarded to the controller");
  });

  test("the name match is case-insensitive and matches on substring", () => {
    assert.equal(isProtectedName("allow grp_trusted_admins to udm", ["GRP_TRUSTED_ADMINS"]), true);
    assert.equal(isProtectedName("ALLOW firefly to GamingPC", ["GRP_TRUSTED_ADMINS"]), false);
    assert.equal(isProtectedName(undefined, ["GRP_TRUSTED_ADMINS"]), false);
  });
});

describe("authentication", () => {
  test("every passthrough route needs the token", async () => {
    for (const [method, path] of [
      ["GET", "/api/controller/rules"],
      ["GET", "/api/controller/groups"],
      ["GET", "/api/controller/probe"],
      ["POST", "/api/controller/rules"],
      ["DELETE", "/api/controller/rules/rplain"],
    ]) {
      const res = await fetch(`${base}${path}`, { method });
      assert.equal(res.status, 401, `${method} ${path} should need a token`);
    }
  });
});
