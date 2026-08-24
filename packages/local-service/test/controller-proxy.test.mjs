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
// A second ruleset, because the real controller has one and its indices sit in
// their own band. A collision check scoped to one ruleset would miss this.
const LOCAL_RULE = {
  _id: "rlocal",
  name: "ALLOW IOT to gateway - DNS",
  ruleset: "LAN_LOCAL",
  rule_index: "2600",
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
    listRules: async () => [ADMIN_RULE, PLAIN_RULE, LOCAL_RULE],
    listGroups: async () => [{ _id: "g1", name: "GRP_TRUSTED_ADMINS" }],
    post: async (endpoint, obj) => {
      calls.push({ op: "post", endpoint, obj });
      return { ok: true, data: [{ ...obj, _id: "created-1" }] };
    },
    del: async (endpoint, id) => {
      calls.push({ op: "del", endpoint, id });
      return { ok: true };
    },
    put: async (endpoint, id, obj) => {
      calls.push({ op: "put", endpoint, id, obj });
      return { ok: true, data: [obj] };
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
    assert.equal(body.rules.length, 3);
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

describe("moving a rule", () => {
  test("the move is forwarded and the moved rule returned", async () => {
    const res = await fetch(`${base}/api/controller/rules/rplain`, {
      method: "PUT",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleIndex: 2500 }),
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).rule.rule_index, "2500");
    assert.equal(calls.at(-1).op, "put");
    assert.equal(calls.at(-1).id, "rplain");
  });

  test("only the index moves, whatever else the caller sends", async () => {
    const res = await fetch(`${base}/api/controller/rules/rplain`, {
      method: "PUT",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({
        ruleIndex: 2500,
        action: "drop",
        rule: { action: "drop", src_address: "0.0.0.0/0" },
      }),
    });
    assert.equal(res.status, 200);
    // The body sent onward is the stored rule with one field changed. The
    // action the caller tried to smuggle in is not in it anywhere.
    const sent = calls.at(-1).obj;
    assert.equal(sent.action, "accept");
    assert.equal(sent.name, PLAIN_RULE.name);
    assert.equal(sent.rule_index, "2500");
    assert.equal(sent.src_address, undefined);
  });

  test("a non-integer or out-of-range index is a 400", async () => {
    for (const ruleIndex of ["2500", 2500.5, -1, 100000, null]) {
      const res = await fetch(`${base}/api/controller/rules/rplain`, {
        method: "PUT",
        headers: { ...auth, "content-type": "application/json" },
        body: JSON.stringify({ ruleIndex }),
      });
      assert.equal(res.status, 400, `ruleIndex ${JSON.stringify(ruleIndex)} should be refused`);
    }
  });

  test("moving a rule that is not there is a 404", async () => {
    const res = await fetch(`${base}/api/controller/rules/nosuchrule`, {
      method: "PUT",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleIndex: 2500 }),
    });
    assert.equal(res.status, 404);
  });

  test("an index a rule in ANOTHER ruleset holds is also a 409", async () => {
    const before = calls.length;
    const res = await fetch(`${base}/api/controller/rules/rplain`, {
      method: "PUT",
      headers: { ...auth, "content-type": "application/json" },
      // 2600 is LAN_LOCAL's. rplain is LAN_IN. A check scoped to one ruleset
      // would let this through.
      body: JSON.stringify({ ruleIndex: 2600 }),
    });
    assert.equal(res.status, 409);
    assert.equal(calls.length, before, "nothing was forwarded to the controller");
  });

  test("an index another rule already holds is a 409", async () => {
    const before = calls.length;
    const res = await fetch(`${base}/api/controller/rules/rplain`, {
      method: "PUT",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleIndex: 2000 }),
    });
    assert.equal(res.status, 409);
    assert.equal(calls.length, before, "nothing was forwarded to the controller");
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

  test("moving the protected rule is refused, whoever asks", async () => {
    const before = calls.length;
    const res = await fetch(`${base}/api/controller/rules/radmin`, {
      method: "PUT",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ ruleIndex: 2500 }),
    });
    assert.equal(res.status, 403);
    assert.match((await res.json()).detail, /not movable/);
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
      ["PUT", "/api/controller/rules/rplain"],
      ["DELETE", "/api/controller/rules/rplain"],
    ]) {
      const res = await fetch(`${base}${path}`, { method });
      assert.equal(res.status, 401, `${method} ${path} should need a token`);
    }
  });
});
