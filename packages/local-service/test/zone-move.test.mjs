// Moving and deleting zone policies, against the fake built from the live
// 2026-12-06 capture.
//
// A move is "put policy X just before policy Y" (or at the top of its pair).
// It is sent as one batch-reorder carrying ids only, and then proved against a
// fresh read: the pair must read exactly as planned and every other pair as it
// was. Anything else is a 502 so the caller restores its snapshot.

import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "../src/server.mjs";
import { createUnifiClient, ZoneOrderError } from "../src/unifi.mjs";
import { ZoneMoveError, pairPolicies, planMove } from "../src/policies.mjs";
import { FIXTURE, HA_RULE, fakeController, internalOrder, zoneId } from "./zone-fake.mjs";

const INTERNAL = zoneId("internal");
const GATEWAY = zoneId("gateway");
const inInternal = (p) => p.source.zone_id === INTERNAL && p.destination.zone_id === INTERNAL;
const idOf = (policies, name) => policies.find((p) => p.name === name && inInternal(p))._id;
const HERMES = "ALLOW hermes to HA - HA API access";
const KUMA = "ACCEPT Kuma to Vaultwarden - VM108 liveness monitoring (8222)";
const DROP_ALL = "DROP Inter-VLAN Traffic";
const EST = "ALLOW Established/Related";

const client = (fake) =>
  createUnifiClient({ host: "https://udm.test", user: "u", pass: "p", transport: fake.transport, firewallMode: "auto" });

const expectMoveError = (fn, status, error) =>
  assert.throws(fn, (e) => e instanceof ZoneMoveError && e.status === status && (error === undefined || e.error === error));

// ---------------------------------------------------------------------------
// Planner
// ---------------------------------------------------------------------------

describe("planMove", () => {
  const all = FIXTURE.policies;
  const pair = pairPolicies(all, INTERNAL, INTERNAL);

  test("moves one policy to just before its anchor and nothing else", () => {
    const kuma = idOf(all, KUMA);
    const plan = planMove(all, kuma, { before: idOf(all, EST) });
    assert.equal(plan.order[0], kuma);
    assert.deepEqual(plan.order.slice(1), pair.map((p) => p._id).filter((id) => id !== kuma));
    assert.equal(plan.src, INTERNAL);
    assert.equal(plan.dst, INTERNAL);
  });

  test("the id set is the pair's full non-predefined set, in the before band", () => {
    const plan = planMove(all, idOf(all, KUMA), { before: idOf(all, DROP_ALL) });
    assert.deepEqual([...plan.before, ...plan.after].sort(), pair.map((p) => p._id).sort());
    assert.deepEqual(plan.after, []);
  });

  test("toTop puts it first", () => {
    const hermes = idOf(all, HERMES);
    assert.equal(planMove(all, hermes, { toTop: true }).order[0], hermes);
  });

  test("records which policies change precedence against the moved one", () => {
    const hermes = idOf(all, HERMES);
    const kuma = idOf(all, KUMA);
    const plan = planMove(all, hermes, { before: kuma });
    assert.deepEqual(plan.crossed, [kuma]);
  });

  test("a move that changes nothing is refused", () => {
    // Kuma sits immediately before hermes already.
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: idOf(all, HERMES) }), 409, "already in place");
    expectMoveError(() => planMove(all, idOf(all, EST), { toTop: true }), 409, "already in place");
  });

  test("missing policy or anchor is 404", () => {
    expectMoveError(() => planMove(all, "nope", { toTop: true }), 404);
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: "nope" }), 404);
  });

  test("predefined policy or anchor is 403", () => {
    const pre = all.find((p) => p.predefined && inInternal(p));
    expectMoveError(() => planMove(all, pre._id, { toTop: true }), 403, "predefined policy");
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: pre._id }), 403, "predefined anchor");
  });

  test("an anchor in another zone pair is 409", () => {
    const lanLocal = all.find((p) => !p.predefined && p.source.zone_id === INTERNAL && p.destination.zone_id === GATEWAY);
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: lanLocal._id }), 409, "cross-pair move");
  });

  test("the band after the predefined policies is refused, both into and out of it", () => {
    const shifted = structuredClone(all);
    const drop = shifted.find((p) => p.name === DROP_ALL && inInternal(p));
    drop.index = 30000;
    expectMoveError(() => planMove(shifted, idOf(shifted, KUMA), { before: drop._id }), 409, "into the after-predefined band");
    expectMoveError(() => planMove(shifted, drop._id, { toTop: true }), 409, "after-predefined band");
  });

  test("a protected policy cannot move, anchor, or be crossed", () => {
    const isProtected = (n) => n.includes("Admins to INFRA");
    const admins = idOf(all, "ALLOW Admins to INFRA");
    expectMoveError(() => planMove(all, admins, { toTop: true }, { isProtected }), 403, "protected rule");
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: admins }, { isProtected }), 403, "protected anchor");
    // DROP IOT to INFRA sits just below the admin accept; moving it to the top
    // would put a drop above the admin path.
    expectMoveError(
      () => planMove(all, idOf(all, "DROP IOT to INFRA"), { toTop: true }, { isProtected }),
      403,
      "crosses a protected rule",
    );
  });

  test("a malformed target is 400", () => {
    expectMoveError(() => planMove(all, idOf(all, KUMA), {}), 400);
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: idOf(all, EST), toTop: true }), 400);
    expectMoveError(() => planMove(all, idOf(all, KUMA), { before: idOf(all, KUMA) }), 400);
  });
});

// ---------------------------------------------------------------------------
// Client against the fake controller
// ---------------------------------------------------------------------------

describe("movePolicy against the fake controller", () => {
  test("one batch-reorder with ids only; the pair reads as planned", async () => {
    const fake = fakeController();
    const c = client(fake);
    await c.createPolicyRule(HA_RULE); // the live pair since 2026-12-06: claude-gw at 10021
    const claudeGw = fake.state.policies.find((p) => p.name === HA_RULE.name)._id;
    const before = internalOrder(fake.state.policies);
    fake.state.log.length = 0;

    const r = await c.movePolicy(claudeGw, { before: idOf(fake.state.policies, HERMES) });
    assert.equal(r.fromIndex, 10021);
    assert.equal(r.toIndex, 10020);
    const writes = fake.state.log.filter((e) => e.method !== "GET" && e.pathname !== "/api/auth/login");
    assert.equal(writes.length, 1);
    assert.match(writes[0].pathname, /batch-reorder$/);
    assert.deepEqual(Object.keys(writes[0].body).sort(), [
      "after_predefined_ids", "before_predefined_ids", "destination_zone_id", "source_zone_id",
    ]);

    const now = internalOrder(fake.state.policies);
    const hermesAt = before.indexOf(HERMES);
    const expected = [...before];
    expected.splice(expected.indexOf(HA_RULE.name), 1);
    expected.splice(hermesAt, 0, HA_RULE.name);
    assert.deepEqual(now, expected);

    // And back: just before the terminal deny.
    await c.movePolicy(claudeGw, { before: idOf(fake.state.policies, DROP_ALL) });
    assert.deepEqual(internalOrder(fake.state.policies), before);
  });

  test("the fake enforces the full id set: a partial set is InvalidPolicyIdSet", async () => {
    const fake = fakeController();
    const c = client(fake);
    const ids = pairPolicies(fake.state.policies, INTERNAL, INTERNAL).map((p) => p._id);
    const r = await c.callV2("PUT", "/firewall-policies/batch-reorder", {
      source_zone_id: INTERNAL,
      destination_zone_id: INTERNAL,
      before_predefined_ids: ids.slice(1),
      after_predefined_ids: [],
    });
    assert.equal(r.status, 400);
    assert.equal(r.error, "api.err.InvalidPolicyIdSet");
  });

  test("a policy added between read and write: InvalidPolicyIdSet, thrown, nothing moved", async () => {
    const fake = fakeController();
    const inner = fake.transport;
    let raced = false;
    fake.transport = async (url, opts = {}) => {
      if (!raced && String(url).endsWith("/firewall-policies/batch-reorder")) {
        raced = true;
        const drop = fake.state.policies.find((p) => p.name === DROP_ALL && inInternal(p));
        fake.state.policies.push({ ...structuredClone(drop), _id: "racer", name: "racer", index: 10099 });
      }
      return inner(url, opts);
    };
    const c = client(fake);
    const before = internalOrder(fake.state.policies);
    await assert.rejects(
      c.movePolicy(idOf(fake.state.policies, KUMA), { toTop: true }),
      (e) => e instanceof ZoneOrderError && /InvalidPolicyIdSet/.test(e.message),
    );
    assert.deepEqual(internalOrder(fake.state.policies), [...before, "racer"]);
  });

  test("a controller that accepts the reorder but reads back differently is caught", async () => {
    const fake = fakeController();
    const inner = fake.transport;
    fake.transport = async (url, opts = {}) => {
      const r = await inner(url, opts);
      if (String(url).endsWith("/firewall-policies/batch-reorder") && r.ok) {
        const est = fake.state.policies.find((p) => p.name === EST && inInternal(p));
        est.index = 10050; // the controller shuffles something else
      }
      return r;
    };
    await assert.rejects(
      client(fake).movePolicy(idOf(fake.state.policies, KUMA), { before: idOf(fake.state.policies, EST) }),
      (e) => e instanceof ZoneOrderError && /planned order/.test(e.message),
    );
  });

  test("another pair changing during the move is caught", async () => {
    const fake = fakeController();
    const inner = fake.transport;
    fake.transport = async (url, opts = {}) => {
      const r = await inner(url, opts);
      if (String(url).endsWith("/firewall-policies/batch-reorder") && r.ok) {
        const local = fake.state.policies
          .filter((p) => !p.predefined && p.source.zone_id === INTERNAL && p.destination.zone_id === GATEWAY)
          .sort((a, b) => a.index - b.index);
        [local[0].index, local[1].index] = [local[1].index, local[0].index];
      }
      return r;
    };
    await assert.rejects(
      client(fake).movePolicy(idOf(fake.state.policies, KUMA), { before: idOf(fake.state.policies, EST) }),
      (e) => e instanceof ZoneOrderError && /changed order/.test(e.message),
    );
  });

  test("a failed reorder throws", async () => {
    const fake = fakeController({ failReorder: true });
    await assert.rejects(
      client(fake).movePolicy(idOf(fake.state.policies, KUMA), { toTop: true }),
      ZoneOrderError,
    );
  });
});

describe("deletePolicy against the fake controller", () => {
  test("deletes and proves the rest unchanged", async () => {
    const fake = fakeController();
    const before = internalOrder(fake.state.policies);
    await client(fake).deletePolicy(idOf(fake.state.policies, KUMA));
    assert.deepEqual(internalOrder(fake.state.policies), before.filter((n) => n !== KUMA));
  });

  test("a policy that is still there after the delete is caught", async () => {
    const fake = fakeController();
    const inner = fake.transport;
    fake.transport = async (url, opts = {}) =>
      opts.method === "DELETE" ? { status: 200, ok: true, headers: {}, text: "{}" } : inner(url, opts);
    await assert.rejects(client(fake).deletePolicy(idOf(fake.state.policies, KUMA)), /still reads back/);
  });

  test("an unknown id is refused before anything is sent", async () => {
    const fake = fakeController();
    await assert.rejects(client(fake).deletePolicy("nope"), /no such policy/);
    assert.equal(fake.state.log.filter((e) => e.method === "DELETE").length, 0);
  });
});

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

const TOKEN = "zone-move-token-000";
const servers = [];
after(() => servers.forEach((s) => s.close()));

async function startApp(fake, protectedNames = ["GRP_TRUSTED_ADMINS"]) {
  const config = {
    bind: "127.0.0.1", port: 0, token: TOKEN,
    storeRoot: await mkdtemp(join(tmpdir(), "runstate-zone-move-")),
    controller: { id: "t", host: "https://udm.test", site: "default", user: "u", pass: "p" },
    protectedNames,
  };
  const server = createApp(config, { client: client(fake) });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  servers.push(server);
  const base = `http://127.0.0.1:${server.address().port}`;
  return (method, path, body) =>
    fetch(`${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).then(async (r) => ({ status: r.status, body: await r.json() }));
}

describe("POST /api/controller/rules/:id/move", () => {
  test("moves, answers the indexes, and moves back", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    await call("POST", "/api/controller/rules", { rule: HA_RULE });
    const original = internalOrder(fake.state.policies);
    const gw = fake.state.policies.find((p) => p.name === HA_RULE.name)._id;

    const up = await call("POST", `/api/controller/rules/${gw}/move`, { before: idOf(fake.state.policies, HERMES) });
    assert.equal(up.status, 200, JSON.stringify(up.body));
    assert.equal(up.body.fromIndex, 10021);
    assert.equal(up.body.toIndex, 10020);
    assert.equal(up.body.rule.rule_index, "10020");

    const back = await call("POST", `/api/controller/rules/${gw}/move`, { before: idOf(fake.state.policies, DROP_ALL) });
    assert.equal(back.status, 200, JSON.stringify(back.body));
    assert.deepEqual(internalOrder(fake.state.policies), original);
  });

  test("a body with anything but one neighbour is 400 and sends nothing", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    const kuma = idOf(fake.state.policies, KUMA);
    for (const body of [
      {},
      { before: idOf(fake.state.policies, EST), action: "ALLOW" },
      { before: idOf(fake.state.policies, EST), toTop: true },
      { toTop: "yes" },
      { ruleIndex: 10000 },
      { before: "../x" },
    ]) {
      const r = await call("POST", `/api/controller/rules/${kuma}/move`, body);
      assert.equal(r.status, 400, JSON.stringify(body));
    }
    assert.equal(fake.state.log.filter((e) => e.method === "PUT").length, 0);
  });

  test("refusals carry the planner's status", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    const kuma = idOf(fake.state.policies, KUMA);
    const pre = fake.state.policies.find((p) => p.predefined && inInternal(p))._id;
    const lanLocal = fake.state.policies.find((p) => !p.predefined && p.destination.zone_id === GATEWAY)._id;
    assert.equal((await call("POST", `/api/controller/rules/${pre}/move`, { toTop: true })).status, 403);
    assert.equal((await call("POST", `/api/controller/rules/${kuma}/move`, { before: pre })).status, 403);
    assert.equal((await call("POST", `/api/controller/rules/${kuma}/move`, { before: lanLocal })).status, 409);
    assert.equal((await call("POST", `/api/controller/rules/nope/move`, { toTop: true })).status, 404);
    assert.equal(
      (await call("POST", `/api/controller/rules/${kuma}/move`, { before: idOf(fake.state.policies, HERMES) })).status,
      409,
    );
    assert.equal(fake.state.log.filter((e) => e.method === "PUT").length, 0);
  });

  test("a protected policy is not movable over HTTP", async () => {
    const fake = fakeController();
    const call = await startApp(fake, ["Admins to INFRA"]);
    const admins = idOf(fake.state.policies, "ALLOW Admins to INFRA");
    const r = await call("POST", `/api/controller/rules/${admins}/move`, { toTop: true });
    assert.equal(r.status, 403);
    assert.equal(r.body.error, "protected rule");
  });

  test("a reorder the controller rejects is 502", async () => {
    const fake = fakeController({ failReorder: true });
    const call = await startApp(fake);
    const r = await call("POST", `/api/controller/rules/${idOf(fake.state.policies, KUMA)}/move`, { toTop: true });
    assert.equal(r.status, 502);
  });

  test("PUT with an index is still refused on a zone controller, and points at the move route", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    const r = await call("PUT", `/api/controller/rules/${idOf(fake.state.policies, KUMA)}`, { ruleIndex: 10000 });
    assert.equal(r.status, 501);
    assert.match(r.body.detail, /\/move/);
  });

  test("snapshot, move, dry-run restore, restore: the pair is back", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    const original = internalOrder(fake.state.policies);
    const snap = await call("POST", "/api/snapshots", { ruleset: "LAN_IN", state: { rules: [], groups: [] } });
    assert.equal(snap.status, 201);

    const moved = await call("POST", `/api/controller/rules/${idOf(fake.state.policies, KUMA)}/move`, { toTop: true });
    assert.equal(moved.status, 200, JSON.stringify(moved.body));
    assert.notDeepEqual(internalOrder(fake.state.policies), original);

    const dry = await call("POST", `/api/snapshots/${snap.body.id}/restore`, { dryRun: true });
    assert.equal(dry.body.status, "dry-run");
    assert.equal(dry.body.plan.reorder, true);
    assert.deepEqual([dry.body.plan.create, dry.body.plan.update, dry.body.plan.delete], [[], [], []]);

    const real = await call("POST", `/api/snapshots/${snap.body.id}/restore`, {});
    assert.equal(real.body.status, "success", JSON.stringify(real.body.errors));
    assert.deepEqual(internalOrder(fake.state.policies), original);
  });
});

describe("DELETE /api/controller/rules/:id on a zone controller", () => {
  test("deletes a user policy", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    const kuma = idOf(fake.state.policies, KUMA);
    const r = await call("DELETE", `/api/controller/rules/${kuma}`);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(fake.state.policies.some((p) => p._id === kuma), false);
  });

  test("an unknown id is 404 and nothing is sent", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    assert.equal((await call("DELETE", "/api/controller/rules/nope")).status, 404);
    assert.equal(fake.state.log.filter((e) => e.method === "DELETE").length, 0);
  });

  test("a protected policy is 403", async () => {
    const fake = fakeController();
    const call = await startApp(fake, ["Admins to INFRA"]);
    const r = await call("DELETE", `/api/controller/rules/${idOf(fake.state.policies, "ALLOW Admins to INFRA")}`);
    assert.equal(r.status, 403);
  });

  test("a delete the controller does not honour is 502", async () => {
    const fake = fakeController();
    const inner = fake.transport;
    fake.transport = async (url, opts = {}) =>
      opts.method === "DELETE" ? { status: 200, ok: true, headers: {}, text: "{}" } : inner(url, opts);
    const call = await startApp(fake);
    const r = await call("DELETE", `/api/controller/rules/${idOf(fake.state.policies, KUMA)}`);
    assert.equal(r.status, 502);
  });

  test("snapshot, delete, restore: the policy is back in its place", async () => {
    const fake = fakeController();
    const call = await startApp(fake);
    const original = internalOrder(fake.state.policies);
    const snap = await call("POST", "/api/snapshots", { ruleset: "LAN_IN", state: { rules: [], groups: [] } });
    await call("DELETE", `/api/controller/rules/${idOf(fake.state.policies, KUMA)}`);
    const real = await call("POST", `/api/snapshots/${snap.body.id}/restore`, {});
    assert.equal(real.body.status, "success", JSON.stringify(real.body.errors));
    assert.deepEqual(internalOrder(fake.state.policies), original);
  });
});
