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

export function createUnifiClient({ host, site = "default", user, pass, transport }) {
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

  async function call(method, url, payload) {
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
    return {
      ok: res.ok,
      status: res.status,
      data: json?.data,
      error: res.ok ? undefined : (json?.meta?.msg ?? `HTTP ${res.status}`),
    };
  }

  return {
    origin,
    login,

    async listRules() {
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
        return (await call("GET", rest("/rest/firewallrule"))).ok;
      } catch {
        return false;
      }
    },
  };
}
