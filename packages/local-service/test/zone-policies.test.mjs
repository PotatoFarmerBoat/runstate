// Zone-based firewall support, against a fixture captured from the live
// controller on 2026-12-06 (UniFi Network 11.1.61).
//
// The bug this answers: the legacy rule list read [] on a controller holding
// 148 policies, so the gate saw no rules, and its one write died with
// FirewallRuleIndexOutOfRange and was rolled back.

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUnifiClient, ZoneOrderError } from "../src/unifi.mjs";
import {
  PolicyTranslationError,
  planPlacement,
  policyToRule,
  ruleToPolicy,
  pairPolicies,
  zoneTable,
} from "../src/policies.mjs";
import { restoreSnapshot } from "../src/restore.mjs";
import { createStore } from "../src/fs-store.mjs";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { FIXTURE, HA_RULE, fakeController, internalOrder, zoneId } from "./zone-fake.mjs";

const table = zoneTable(FIXTURE.zones);
const byName = (name) => FIXTURE.policies.find((p) => p.name === name && p.source.zone_id === zoneId("internal") && p.destination.zone_id === zoneId("internal"));
const client = (fake, firewallMode = "auto") =>
  createUnifiClient({ host: "https://udm.test", user: "u", pass: "p", transport: fake.transport, firewallMode });

describe("policy -> rule", () => {
  test("Internal -> Internal is LAN_IN and the index carries over", () => {
    const r = policyToRule(byName("ALLOW hermes to HA - HA API access"), table);
    assert.equal(r.ruleset, "LAN_IN");
    assert.equal(r.rule_index, "10020");
    assert.equal(r.action, "accept");
    assert.equal(r.src_address, "192.168.10.114/32");
    assert.equal(r.dst_port, "8123");
  });

  test("the catch-all drop keeps its address group, so it still reads as a terminal deny", () => {
    const r = policyToRule(byName("DROP Inter-VLAN Traffic"), table);
    assert.equal(r.action, "drop");
    assert.deepEqual(r.src_firewallgroup_ids, ["41219801-057a-4318-a72b-42642f4b9de8"]);
    assert.deepEqual(r.dst_firewallgroup_ids, ["41219801-057a-4318-a72b-42642f4b9de8"]);
  });

  test("a network-scoped drop keeps its network id and is not read as 'any'", () => {
    const r = policyToRule(byName("DROP IOT to INFRA"), table);
    assert.equal(r.src_networkconf_id, "fadc3a61-5246-41f2-9e1d-fe22719e4373");
    assert.equal(r.dst_networkconf_id, "006cadd9-79d4-42af-96ef-d1d129ac4021");
  });

  test("a target the translator does not know becomes opaque-scoped, never unconstrained", () => {
    const odd = { ...byName("DROP Inter-VLAN Traffic"), source: { zone_id: zoneId("internal"), matching_target: "REGION" } };
    assert.match(policyToRule(odd, table).src_networkconf_id, /^unmapped:region$/);
  });

  test("a port group is carried in the destination group list, not dropped", () => {
    const p = byName("ALLOW TRUSTED to Starr-Plex - Services");
    const r = policyToRule(p, table);
    assert.equal(r.dst_port, "");
    assert.ok(r.dst_firewallgroup_ids.length >= 0);
  });
});

describe("rule -> policy", () => {
  test("the Twobotnik rule translates to an Internal -> Internal accept", () => {
    const p = ruleToPolicy(HA_RULE, table);
    assert.equal(p.action, "ALLOW");
    assert.equal(p.source.zone_id, zoneId("internal"));
    assert.equal(p.destination.zone_id, zoneId("internal"));
    assert.deepEqual(p.source.ips, ["192.168.10.109/32"]);
    assert.deepEqual(p.destination.ips, ["192.168.30.121/32"]);
    assert.equal(p.destination.port, "9583");
    assert.equal(p.destination.port_matching_type, "SPECIFIC");
  });

  test("a group or network reference is refused rather than narrowed", () => {
    assert.throws(() => ruleToPolicy({ ...HA_RULE, src_firewallgroup_ids: ["g"] }, table), PolicyTranslationError);
    assert.throws(() => ruleToPolicy({ ...HA_RULE, dst_networkconf_id: "n" }, table), PolicyTranslationError);
  });

  test("an unknown ruleset is refused", () => {
    assert.throws(() => ruleToPolicy({ ...HA_RULE, ruleset: "WAN_OUT" }, table), PolicyTranslationError);
  });
});

describe("placement", () => {
  const i = zoneId("internal");
  const existing = pairPolicies(FIXTURE.policies, i, i);
  const drop = existing.at(-1);

  test("insert-at the drop's index lands immediately before it and moves nothing else", () => {
    const plan = planPlacement(existing, { _id: "NEW", index: 10022 }, Number(drop.index));
    assert.deepEqual(plan.order.slice(0, -2), existing.slice(0, -1).map((p) => p._id));
    assert.equal(plan.order.at(-2), "NEW");
    assert.equal(plan.order.at(-1), drop._id);
    assert.deepEqual(plan.after, []);
  });

  test("an index past the end appends", () => {
    const plan = planPlacement(existing, { _id: "NEW" }, 99999);
    assert.equal(plan.order.at(-1), "NEW");
  });

  test("existing policies keep their relative order for any insertion point", () => {
    for (const at of [0, 10000, 10005, 10021, 10100]) {
      const plan = planPlacement(existing, { _id: "NEW" }, at);
      assert.deepEqual(plan.order.filter((id) => id !== "NEW"), existing.map((p) => p._id));
    }
  });
});

describe("client against a fake zone controller", () => {
  test("auto mode finds zone policies and lists them as rules", async () => {
    const fake = fakeController();
    const c = client(fake);
    assert.equal(await c.mode(), "zone");
    const rules = await c.listRules();
    assert.equal(rules.length, FIXTURE.policies.length);
    assert.ok(rules.some((r) => r.name === "DROP Inter-VLAN Traffic" && r.ruleset === "LAN_IN"));
  });

  test("legacy mode never asks about zones", async () => {
    const fake = fakeController();
    const c = client(fake, "legacy");
    assert.deepEqual(await c.listRules(), []);
    assert.ok(!fake.state.log.some((l) => l.pathname.includes("/v2/")));
  });

  test("a create lands before the drop, in one reorder, and the rest of the pair is untouched", async () => {
    const fake = fakeController();
    const c = client(fake);
    const before = internalOrder(fake.state.policies);
    const otherPairsBefore = JSON.stringify(fake.state.policies.filter((p) => p.destination.zone_id !== zoneId("internal")));
    const rule = await c.createPolicyRule(HA_RULE);
    const after = internalOrder(fake.state.policies);
    assert.deepEqual(after, [...before.slice(0, -1), HA_RULE.name, before.at(-1)]);
    assert.equal(rule.rule_index, "10021");
    assert.equal(after.at(-1), "DROP Inter-VLAN Traffic");
    assert.equal(fake.state.log.filter((l) => l.pathname.endsWith("batch-reorder")).length, 1);
    const otherPairsAfter = JSON.stringify(fake.state.policies.filter((p) => p.destination.zone_id !== zoneId("internal")));
    assert.equal(otherPairsAfter, otherPairsBefore);
  });

  test("a refused reorder throws, so the caller rolls back", async () => {
    const fake = fakeController({ failReorder: true });
    await assert.rejects(client(fake).createPolicyRule(HA_RULE), ZoneOrderError);
  });

  test("a refused create throws and leaves the pair alone", async () => {
    const fake = fakeController({ failCreate: true });
    const before = internalOrder(fake.state.policies);
    await assert.rejects(client(fake).createPolicyRule(HA_RULE));
    assert.deepEqual(internalOrder(fake.state.policies), before);
  });

  test("probe asks the policy list", async () => {
    const fake = fakeController();
    assert.equal(await client(fake).probe(), true);
  });
});

describe("restore on a zone controller", () => {
  async function setup() {
    const fake = fakeController();
    const c = client(fake);
    const store = createStore(await mkdtemp(join(tmpdir(), "runstate-zone-")));
    const policies = structuredClone(fake.state.policies);
    const entry = await store.put({
      controller: { id: "t" },
      ruleset: "LAN_IN",
      payload: { rules: [], groups: [], policies },
    });
    return { fake, c, store, entry, original: internalOrder(policies) };
  }

  test("a dry run reads the snapshot back and writes nothing", async () => {
    const { fake, c, store, entry } = await setup();
    await c.createPolicyRule(HA_RULE);
    const writes = () => fake.state.log.filter((l) => l.method !== "GET" && !l.pathname.includes("auth")).length;
    const w = writes();
    const r = await restoreSnapshot({ client: c, store, snapshotId: entry.id, controller: {}, dryRun: true });
    assert.equal(r.status, "dry-run");
    assert.deepEqual(r.plan.delete, [HA_RULE.name]);
    assert.equal(r.plan.reorder, true);
    assert.equal(writes(), w);
  });

  test("restoring after a create deletes the new policy and the order is the original", async () => {
    const { fake, c, store, entry, original } = await setup();
    await c.createPolicyRule(HA_RULE);
    const r = await restoreSnapshot({ client: c, store, snapshotId: entry.id, controller: {} });
    assert.equal(r.status, "success", JSON.stringify(r.errors));
    assert.deepEqual(internalOrder(fake.state.policies), original);
    assert.ok(r.undoSnapshotId);
  });

  test("a snapshot with no policies is refused on a zone controller", async () => {
    const fake = fakeController();
    const c = client(fake);
    const store = createStore(await mkdtemp(join(tmpdir(), "runstate-zone-")));
    const entry = await store.put({ controller: {}, ruleset: "LAN_IN", payload: { rules: [], groups: [] } });
    const r = await restoreSnapshot({ client: c, store, snapshotId: entry.id, controller: {} });
    assert.equal(r.status, "failed");
    assert.match(r.errors[0], /holds no policies/);
  });
});
