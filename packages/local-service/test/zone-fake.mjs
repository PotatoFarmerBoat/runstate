// A fake controller that speaks the zone-based firewall surface, seeded from a
// fixture captured off the live controller on 2026-12-06.
//
// It behaves the way the live one was observed to: a new policy is given an
// index by the controller (appended after the pair's last user policy, which
// is AFTER the catch-all drop), and `batch-reorder` rewrites indexes from the
// two ordered id lists, 10000+ before the predefined policies and 30000+ after.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const FIXTURE = JSON.parse(
  readFileSync(fileURLToPath(new URL("./fixtures/zone-live-2026-12-06.json", import.meta.url)), "utf8"),
);

const ok = (body, headers = {}) => ({ status: 200, ok: true, headers, text: JSON.stringify(body) });
const fail = (status, body) => ({ status, ok: false, headers: {}, text: JSON.stringify(body) });

export function fakeController({ failReorder = false, failCreate = false } = {}) {
  const state = {
    policies: structuredClone(FIXTURE.policies),
    zones: structuredClone(FIXTURE.zones),
    log: [],
    nextId: 1,
  };
  const key = (p) => `${p.source.zone_id}>${p.destination.zone_id}`;

  const transport = async (urlString, opts = {}) => {
    const { pathname } = new URL(urlString);
    const method = opts.method ?? "GET";
    const body = opts.body ? JSON.parse(opts.body) : undefined;
    state.log.push({ method, pathname, body });

    if (pathname === "/api/auth/login") {
      return ok({}, { "set-cookie": ["TOKEN=t; Path=/"], "x-csrf-token": "c" });
    }
    const v2 = pathname.replace("/proxy/network/v2/api/site/default", "");
    if (pathname.startsWith("/proxy/network/api/s/default/rest/firewallrule")) {
      return ok({ meta: { rc: "ok" }, data: [] });
    }
    if (pathname.startsWith("/proxy/network/api/s/default/rest/firewallgroup")) {
      return ok({ meta: { rc: "ok" }, data: FIXTURE.groups });
    }
    if (pathname.startsWith("/proxy/network/api/s/default/rest/networkconf")) {
      return ok({ meta: { rc: "ok" }, data: FIXTURE.networks });
    }
    if (v2 === "/firewall/zone" && method === "GET") return ok(state.zones);
    if (v2 === "/firewall-policies" && method === "GET") return ok(state.policies);
    if (v2 === "/firewall-policies" && method === "POST") {
      if (failCreate) return fail(400, { code: "api.err.Invalid" });
      const p = { ...body, _id: `new-${state.nextId++}`, predefined: false };
      const same = state.policies.filter((x) => !x.predefined && key(x) === key(p));
      p.index = Math.max(...same.map((x) => x.index)) + 1;
      state.policies.push(p);
      return ok(p);
    }
    if (v2 === "/firewall-policies/batch-reorder" && method === "PUT") {
      if (failReorder) return fail(400, { code: "api.err.Invalid" });
      const inPair = state.policies.filter(
        (p) => !p.predefined && p.source.zone_id === body.source_zone_id && p.destination.zone_id === body.destination_zone_id,
      );
      const ids = [...body.before_predefined_ids, ...body.after_predefined_ids].sort();
      if (ids.join() !== inPair.map((p) => p._id).sort().join()) {
        return fail(400, { code: "api.err.InvalidPolicyIdSet" });
      }
      body.before_predefined_ids.forEach((id, i) => (state.policies.find((p) => p._id === id).index = 10000 + i));
      body.after_predefined_ids.forEach((id, i) => (state.policies.find((p) => p._id === id).index = 30000 + i));
      return ok({});
    }
    const one = v2.match(/^\/firewall-policies\/([^/]+)$/);
    if (one && method === "DELETE") {
      state.policies = state.policies.filter((p) => p._id !== one[1]);
      return ok({});
    }
    if (one && method === "PUT") {
      const i = state.policies.findIndex((p) => p._id === one[1]);
      state.policies[i] = { ...state.policies[i], ...body };
      return ok(state.policies[i]);
    }
    if (one && method === "POST") return fail(405, {});
    return fail(404, { code: "api.err.NotFound", path: pathname });
  };
  return { state, transport };
}

export const zoneId = (key) => FIXTURE.zones.find((z) => z.zone_key === key)._id;

/** The Internal -> Internal order as [index, name] pairs. */
export function internalOrder(policies) {
  const i = zoneId("internal");
  return policies
    .filter((p) => !p.predefined && p.source.zone_id === i && p.destination.zone_id === i)
    .sort((a, b) => a.index - b.index)
    .map((p) => p.name);
}

export const HA_RULE = {
  ruleset: "LAN_IN",
  rule_index: "10021",
  name: "ALLOW claude-gw to HA - ha-mcp Twobotnik loop (9583)",
  enabled: true,
  action: "accept",
  protocol: "tcp",
  src_address: "192.168.10.109/32",
  dst_address: "192.168.30.121/32",
  dst_port: "9583",
  src_firewallgroup_ids: [],
  dst_firewallgroup_ids: [],
};
