// UniFi read/write client for the local service.
//
// The write half is a faithful port of `packages/restore/src/write-client.ts`.
// The strip tables below were derived from real UniFi write rejections during
// Sprint 3 — each one cost a debug session to find, so they are copied verbatim
// rather than re-derived. Provenance is noted per constant.
//
// Zero dependencies, plain ESM: this has to run on a homelab host with nothing
// but node. Scope is firewall rules and firewall groups only.

import { request as httpsRequest } from "node:https";
import {
  orderIds,
  pairOrders,
  pairPolicies,
  planMove,
  planPlacement,
  policyToRule,
  ruleToPolicy,
  zoneTable,
} from "./policies.mjs";

/** Fields always stripped before a PUT or POST. From write-client.ts BASE_STRIP. */
const BASE_STRIP = new Set(["_id", "site_id", "__v"]);

/**
 * Server-generated identifiers the API rejects on create but accepts on PUT.
 * From write-client.ts POST_ONLY_STRIP.
 */
const POST_ONLY_STRIP = new Set(["attr_hidden_id", "attr_no_delete", "attr_no_edit"]);

/** From write-client.ts ENDPOINTS_REQUIRING_POST_STRIP. */
const ENDPOINTS_REQUIRING_POST_STRIP = new Set(["/rest/networkconf"]);

/** From write-client.ts ALWAYS_STRIP_BY_ENDPOINT. */
const ALWAYS_STRIP_BY_ENDPOINT = {
  "/rest/wlanconf": new Set(["broadcasting_aps"]),
};

export function stripForPut(endpoint, obj) {
  const extra = ALWAYS_STRIP_BY_ENDPOINT[endpoint] ?? new Set();
  return Object.fromEntries(
    Object.entries(obj).filter(([k]) => !BASE_STRIP.has(k) && !extra.has(k)),
  );
}

export function stripForPost(endpoint, obj) {
  const extra = ALWAYS_STRIP_BY_ENDPOINT[endpoint] ?? new Set();
  const needsPostStrip = ENDPOINTS_REQUIRING_POST_STRIP.has(endpoint);
  return Object.fromEntries(
    Object.entries(obj).filter(([k]) => {
      if (BASE_STRIP.has(k)) return false;
      if (POST_ONLY_STRIP.has(k) && needsPostStrip) return false;
      if (extra.has(k)) return false;
      return true;
    }),
  );
}

/**
 * Collects every Set-Cookie value, not just the first.
 *
 * UniFi OS returns more than one cookie on login. Keeping only the first pair
 * produces a half-authenticated session that fails like a bad password. stan's
 * lib carries the same fix; keep the two in step.
 */
export function parseSetCookies(setCookieValues) {
  const raw = Array.isArray(setCookieValues)
    ? setCookieValues
    : setCookieValues
      ? [setCookieValues]
      : [];
  const pairs = [];
  for (const value of raw) {
    const first = String(value).split(";")[0]?.trim();
    if (first && first.includes("=")) pairs.push(first);
  }
  return pairs.join("; ");
}

/**
 * Minimal HTTPS transport on node:https.
 *
 * Deliberately not global fetch: the UDM presents a self-signed certificate and
 * fetch has no per-request TLS option, so using it would mean setting
 * NODE_TLS_REJECT_UNAUTHORIZED for the whole process. Here the exemption is
 * scoped to these requests, and every URL is checked against the configured
 * controller origin before it is sent.
 */
export function nodeTransport(urlString, { method = "GET", headers = {}, body, timeoutMs = 30000 } = {}) {
  const url = new URL(urlString);
  return new Promise((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || 443,
        path: `${url.pathname}${url.search}`,
        method,
        headers,
        rejectUnauthorized: false,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            ok: (res.statusCode ?? 0) >= 200 && (res.statusCode ?? 0) < 300,
            headers: res.headers,
            text: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("timeout", () => req.destroy(new Error(`request timed out after ${timeoutMs}ms`)));
    req.on("error", reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

export class ZoneOrderError extends Error {}

/**
 * `firewallMode` is "legacy" (the `rest/firewallrule` list), "zone" (firewall
 * policies between zones), or "auto" (ask the controller once). It defaults to
 * "legacy" so a caller that does not know about zones sees exactly what it saw
 * before; the service passes "auto".
 */
export function createUnifiClient({ host, site = "default", user, pass, transport, firewallMode = "legacy" }) {
  const send = transport ?? nodeTransport;

  let origin;
  try {
    origin = new URL(host).origin;
  } catch {
    throw new Error(`Invalid controller host: ${host}`);
  }

  function scoped(url) {
    if (new URL(url).origin !== origin) {
      throw new Error(
        `Refusing to send a controller request to ${new URL(url).origin}; configured controller is ${origin}.`,
      );
    }
    return url;
  }

  const rest = (endpoint) => `${origin}/proxy/network/api/s/${site}${endpoint}`;
  const v2 = (path) => `${origin}/proxy/network/v2/api/site/${site}${path}`;

  let session = null;

  async function login(force = false) {
    if (session && !force) return session;
    if (!user || !pass) {
      throw new Error("Controller credentials not configured (RUNSTATE_UDM_USER / RUNSTATE_UDM_PASS)");
    }
    const res = await send(scoped(`${origin}/api/auth/login`), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: user, password: pass }),
    });
    if (!res.ok) throw new Error(`controller login failed: ${res.status}`);
    const cookie = parseSetCookies(res.headers?.["set-cookie"]);
    if (!cookie) throw new Error("controller login returned no session cookie");
    session = { cookie, csrf: res.headers?.["x-csrf-token"] ?? "" };
    return session;
  }

  function authHeaders(s, withBody) {
    const h = { cookie: s.cookie };
    if (s.csrf) h["x-csrf-token"] = s.csrf;
    if (withBody) h["content-type"] = "application/json";
    return h;
  }

  async function raw(method, url, payload) {
    const attempt = async (force) => {
      const s = await login(force);
      const body = payload === undefined ? undefined : JSON.stringify(payload);
      const headers = authHeaders(s, body !== undefined);
      if (body !== undefined) headers["content-length"] = Buffer.byteLength(body);
      return send(scoped(url), { method, headers, body });
    };

    let res = await attempt(false);

    // The controller expires sessions on its own clock. Before this, the cached
    // session was never refreshed, so the first expiry turned every later call
    // into a 401 for the life of the process — silently, because nothing logged
    // it, and invisibly, because the service's own /health never touches the
    // controller. This is the recovery hand: the moment it is needed is a
    // rollback, which is exactly the moment nobody is watching a log. One
    // forced re-login. If that also fails, login() throws and it is loud,
    // which is correct, because then the credential really is wrong.
    if (res.status === 401) {
      console.error(
        `[controller] 401 on ${method} ${new URL(url).pathname} — session expired, re-authenticating`,
      );
      session = null;
      res = await attempt(true);
      if (res.status === 401) {
        console.error(`[controller] still 401 after re-authenticating`);
      }
    }

    if (!res.ok) {
      console.error(`[controller] ${method} ${new URL(url).pathname} -> ${res.status}`);
    }

    let json = null;
    try {
      json = JSON.parse(res.text);
    } catch {
      // DELETE can answer 200 with an empty body.
    }
    return { res, json };
  }

  async function call(method, url, payload) {
    const { res, json } = await raw(method, url, payload);
    return {
      ok: res.ok,
      status: res.status,
      data: json?.data,
      error: res.ok ? undefined : (json?.meta?.msg ?? `HTTP ${res.status}`),
    };
  }

  /** The v2 surface answers with bare JSON, not the `{meta, data}` envelope. */
  async function callV2(method, path, payload) {
    const { res, json } = await raw(method, v2(path), payload);
    return {
      ok: res.ok,
      status: res.status,
      data: json,
      error: res.ok ? undefined : (json?.code ?? json?.message ?? json?.meta?.msg ?? `HTTP ${res.status}`),
    };
  }

  // -------------------------------------------------------------------------
  // Mode: legacy rules, or zone-based firewall policies.
  // -------------------------------------------------------------------------

  let detected = firewallMode === "zone" || firewallMode === "legacy" ? firewallMode : null;

  /**
   * Which firewall model the controller runs. "auto" asks once and remembers.
   * A failed question is not remembered and not guessed: the caller sees the
   * error, because reading the wrong model reads an empty ruleset as a real one.
   */
  async function mode() {
    if (detected) return detected;
    const zones = await callV2("GET", "/firewall/zone");
    const policies = zones.ok && Array.isArray(zones.data) && zones.data.length > 0
      ? await callV2("GET", "/firewall-policies")
      : null;
    if (policies?.ok && Array.isArray(policies.data)) {
      detected = "zone";
    } else if (zones.status === 404 || (zones.ok && Array.isArray(zones.data) && zones.data.length === 0)) {
      detected = "legacy";
    } else {
      throw new Error(`could not tell which firewall model the controller runs: zones ${zones.status}`);
    }
    return detected;
  }

  async function listZones() {
    const r = await callV2("GET", "/firewall/zone");
    if (!r.ok) throw new Error(`list firewall zones failed: ${r.error}`);
    return r.data ?? [];
  }

  /** Raw policies, exactly as the controller returns them. */
  async function listPolicies() {
    const r = await callV2("GET", "/firewall-policies");
    if (!r.ok) throw new Error(`list firewall policies failed: ${r.error}`);
    return r.data ?? [];
  }

  async function listPolicyRules() {
    const [zones, policies] = await Promise.all([listZones(), listPolicies()]);
    const table = zoneTable(zones);
    return policies.map((p) => policyToRule(p, table));
  }

  /**
   * Creates one policy from a legacy-shaped body and puts it where the body's
   * `rule_index` says, then proves the order.
   *
   * The controller assigns a new policy's index itself and ignores one in the
   * body, so placement is a separate reorder call. `rule_index` here means
   * "insert here": the policy lands immediately before whichever one holds that
   * index now. The pair's existing policies keep their relative order, and that
   * is checked against a fresh read, not assumed.
   */
  async function createPolicyRule(rule) {
    const zones = await listZones();
    const table = zoneTable(zones);
    const body = ruleToPolicy(rule, table);
    const pair = pairForPolicy(body);
    const atIndex = Number(rule.rule_index);
    if (!Number.isFinite(atIndex)) throw new ZoneOrderError("rule_index must be a number");

    const beforeAll = await listPolicies();
    const existing = pairPolicies(beforeAll, pair.src, pair.dst);

    const made = await callV2("POST", "/firewall-policies", body);
    if (!made.ok || !made.data?._id) {
      throw new Error(`create firewall policy failed: ${made.error ?? "no policy returned"}`);
    }
    const created = made.data;

    // The new policy's own index is whatever the controller gave it; planning
    // uses the pre-existing ones plus its id.
    const plan = planPlacement(existing, created, atIndex);
    const nowAll = await listPolicies();
    const current = orderIds(nowAll, pair.src, pair.dst);
    if (current.join(">") !== plan.order.join(">")) {
      const moved = await callV2("PUT", "/firewall-policies/batch-reorder", {
        source_zone_id: pair.src,
        destination_zone_id: pair.dst,
        before_predefined_ids: plan.before,
        after_predefined_ids: plan.after,
      });
      if (!moved.ok) throw new ZoneOrderError(`reorder failed: ${moved.error}`);
    }

    const afterAll = await listPolicies();
    const applied = orderIds(afterAll, pair.src, pair.dst);
    if (applied.join(">") !== plan.order.join(">")) {
      throw new ZoneOrderError(
        `The pair reads ${applied.length} policies in an order that is not the planned one after the write. ` +
          `Planned: ${plan.order.join(" > ")}. Read: ${applied.join(" > ")}.`,
      );
    }
    const final = afterAll.find((p) => p._id === created._id);
    return policyToRule(final ?? created, table);
  }

  /**
   * Moves one policy to just before another of its pair (or to the top), with
   * one batch-reorder, then proves it against a fresh read.
   *
   * The plan is built from what the controller holds now, by `planMove`, which
   * refuses anything but a same-pair, user-owned, unprotected move. The write
   * carries ids only: no field of any policy rides along. Afterwards the pair
   * must read exactly as planned and every other pair exactly as it was, or this
   * throws a ZoneOrderError and the caller restores.
   */
  async function movePolicy(id, target, opts = {}) {
    const [zones, beforeAll] = await Promise.all([listZones(), listPolicies()]);
    const plan = planMove(beforeAll, id, target, opts);
    const fromIndex = Number(plan.moved.index);

    const res = await callV2("PUT", "/firewall-policies/batch-reorder", {
      source_zone_id: plan.src,
      destination_zone_id: plan.dst,
      before_predefined_ids: plan.before,
      after_predefined_ids: plan.after,
    });
    if (!res.ok) throw new ZoneOrderError(`reorder failed: ${res.error}`);

    const afterAll = await listPolicies();
    const applied = orderIds(afterAll, plan.src, plan.dst);
    if (applied.join(">") !== plan.order.join(">")) {
      throw new ZoneOrderError(
        `The pair does not read in the planned order after the move. ` +
          `Planned: ${plan.order.join(" > ")}. Read: ${applied.join(" > ")}.`,
      );
    }
    const pairKey = `${plan.src}>${plan.dst}`;
    const was = pairOrders(beforeAll);
    const now = pairOrders(afterAll);
    for (const k of new Set([...was.keys(), ...now.keys()])) {
      if (k !== pairKey && was.get(k) !== now.get(k)) {
        throw new ZoneOrderError(`zone pair ${k} changed order during a move in ${pairKey}.`);
      }
    }
    const final = afterAll.find((p) => p._id === id);
    const table = zoneTable(zones);
    return {
      rule: policyToRule(final ?? plan.moved, table),
      fromIndex,
      toIndex: Number(final?.index),
      order: applied,
    };
  }

  /**
   * Deletes one policy, then proves it: the policy is gone, its pair reads as
   * it did minus that one id, and every other pair is exactly as it was. The
   * caller has already refused predefined and protected policies.
   */
  async function deletePolicy(id) {
    const beforeAll = await listPolicies();
    const target = beforeAll.find((p) => p._id === id);
    if (!target) throw new ZoneOrderError(`no such policy: ${id}`);
    const r = await callV2("DELETE", `/firewall-policies/${id}`);
    if (!r.ok) throw new Error(`delete firewall policy failed: ${r.error}`);

    const afterAll = await listPolicies();
    if (afterAll.some((p) => p._id === id)) {
      throw new ZoneOrderError(`policy ${id} still reads back after the delete.`);
    }
    const pairKey = `${target.source?.zone_id}>${target.destination?.zone_id}`;
    const was = pairOrders(beforeAll);
    const now = pairOrders(afterAll);
    for (const k of new Set([...was.keys(), ...now.keys()])) {
      const expected = k === pairKey
        ? (was.get(k) ?? "").split(">").filter((x) => x !== "" && x !== id).join(">")
        : was.get(k);
      if ((now.get(k) ?? "") !== (expected ?? "")) {
        throw new ZoneOrderError(`zone pair ${k} does not read as expected after deleting ${id}.`);
      }
    }
  }

  function pairForPolicy(body) {
    return { src: body.source.zone_id, dst: body.destination.zone_id };
  }

  return {
    origin,
    login,
    mode,
    listZones,
    listPolicies,
    createPolicyRule,
    movePolicy,
    deletePolicy,
    callV2,

    async listRules() {
      if ((await mode()) === "zone") return listPolicyRules();
      const r = await call("GET", rest("/rest/firewallrule"));
      if (!r.ok) throw new Error(`list firewallrule failed: ${r.error}`);
      return r.data ?? [];
    },

    async listGroups() {
      const r = await call("GET", rest("/rest/firewallgroup"));
      if (!r.ok) throw new Error(`list firewallgroup failed: ${r.error}`);
      return r.data ?? [];
    },

    /**
     * The VLAN / network objects that `src_networkconf_id` refers to. A caller
     * that cannot resolve these reads a VLAN-scoped rule as unconstrained,
     * which is how a narrow drop gets mistaken for a catch-all.
     */
    async listNetworks() {
      const r = await call("GET", rest("/rest/networkconf"));
      if (!r.ok) throw new Error(`list networkconf failed: ${r.error}`);
      return r.data ?? [];
    },

    put(endpoint, id, obj) {
      return call("PUT", `${rest(endpoint)}/${id}`, stripForPut(endpoint, obj));
    },

    post(endpoint, obj) {
      return call("POST", rest(endpoint), stripForPost(endpoint, obj));
    },

    del(endpoint, id) {
      return call("DELETE", `${rest(endpoint)}/${id}`);
    },

    async probe() {
      try {
        if ((await mode()) === "zone") return (await callV2("GET", "/firewall-policies")).ok;
        return (await call("GET", rest("/rest/firewallrule"))).ok;
      } catch {
        return false;
      }
    },
  };
}
