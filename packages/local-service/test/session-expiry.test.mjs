// The controller expires sessions on its own clock.
//
// Before this, the client logged in once and cached the session forever. The
// first expiry turned every later call into a 401 for the life of the process.
// Nothing logged it, and the service's own /health never touches the
// controller, so it went on reporting healthy with a dead controller path.
//
// This is the recovery hand. The moment it is needed is a rollback, which is
// exactly the moment nobody is reading a log. Found live on 2026-08-23: reads
// that worked at 06:40 UTC returned 401 by 07:25, and only a restart fixed it.

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUnifiClient } from "../src/unifi.mjs";

const HOST = "https://192.168.10.1";
const RULES = "/proxy/network/api/s/default/rest/firewallrule";

function ok(body, headers = {}) {
  return { status: 200, ok: true, headers, text: JSON.stringify(body) };
}

function unauthorized() {
  return {
    status: 401,
    ok: false,
    headers: {},
    text: JSON.stringify({ meta: { msg: "api.err.LoginRequired" } }),
  };
}

function loginOk(cookie) {
  return ok({ meta: { rc: "ok" } }, {
    "set-cookie": [`TOKEN=${cookie}; Path=/; HttpOnly`],
    "x-csrf-token": `csrf-${cookie}`,
  });
}

/** Records every request and answers from a per-path script. */
function recorder(handler) {
  const calls = [];
  const transport = async (urlString, opts = {}) => {
    const { pathname } = new URL(urlString);
    const method = opts.method ?? "GET";
    calls.push({ pathname, method, headers: opts.headers ?? {} });
    return handler({ pathname, method, calls });
  };
  return { calls, transport };
}

const client = (transport) =>
  createUnifiClient({ host: HOST, user: "u", pass: "p", transport });

describe("an expired controller session recovers by itself", () => {
  test("a 401 forces one fresh login and the call then succeeds", async () => {
    let logins = 0;
    let ruleCalls = 0;
    const { calls, transport } = recorder(({ pathname }) => {
      if (pathname === "/api/auth/login") {
        logins += 1;
        return loginOk(`session-${logins}`);
      }
      ruleCalls += 1;
      // The cached session has expired by the time the first call lands.
      if (ruleCalls === 1) return unauthorized();
      return ok({ data: [{ _id: "r1", name: "a rule" }] });
    });

    const rules = await client(transport).listRules();

    assert.deepEqual(rules, [{ _id: "r1", name: "a rule" }]);
    assert.equal(logins, 2, "should re-authenticate exactly once");
    assert.equal(ruleCalls, 2, "should retry the call exactly once");

    // The retry must carry the NEW cookie. Retrying with the dead one would
    // look like a fix and fail identically.
    const retried = calls.filter((c) => c.pathname === RULES).at(-1);
    assert.match(retried.headers.cookie, /session-2/);
    assert.equal(retried.headers["x-csrf-token"], "csrf-session-2");
  });

  test("a genuinely bad credential fails loudly instead of looping", async () => {
    let ruleCalls = 0;
    const { transport } = recorder(({ pathname }) => {
      if (pathname === "/api/auth/login") return loginOk("always-stale");
      ruleCalls += 1;
      return unauthorized();
    });

    await assert.rejects(
      () => client(transport).listRules(),
      /list firewallrule failed/,
    );
    assert.equal(ruleCalls, 2, "one retry, then give up — never a retry loop");
  });

  test("a login that itself fails surfaces as a login error", async () => {
    const { transport } = recorder(({ pathname }) => {
      if (pathname === "/api/auth/login") {
        return { status: 401, ok: false, headers: {}, text: "{}" };
      }
      return ok({ data: [] });
    });

    await assert.rejects(
      () => client(transport).listRules(),
      /controller login failed: 401/,
    );
  });

  test("a non-401 failure is not retried", async () => {
    let ruleCalls = 0;
    const { transport } = recorder(({ pathname }) => {
      if (pathname === "/api/auth/login") return loginOk("s1");
      ruleCalls += 1;
      return { status: 500, ok: false, headers: {}, text: "{}" };
    });

    await assert.rejects(() => client(transport).listRules());
    assert.equal(ruleCalls, 1, "a server error is not a session problem");
  });

  test("a successful call does not re-authenticate", async () => {
    let logins = 0;
    const { transport } = recorder(({ pathname }) => {
      if (pathname === "/api/auth/login") {
        logins += 1;
        return loginOk("s1");
      }
      return ok({ data: [] });
    });

    const c = client(transport);
    await c.listRules();
    await c.listRules();

    assert.equal(logins, 1, "the session cache is still a cache");
  });
});
