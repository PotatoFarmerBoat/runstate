import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  stripForPut,
  stripForPost,
  putObject,
  postObject,
  deleteObject,
  putSetting,
} from "../write-client.js";

const MOCK_HOST = "https://unifi.test";
const MOCK_SITE = "default";
const MOCK_SESSION = { cookie: "TOKEN=abc", csrfToken: "csrf123" };
const BASE = `${MOCK_HOST}/proxy/network/api/s/${MOCK_SITE}`;

const okResponse = (data: unknown[] = []) =>
  HttpResponse.json({ meta: { rc: "ok" }, data });

const errorResponse = (msg: string) =>
  HttpResponse.json({ meta: { rc: "error", msg } }, { status: 400 });

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ---------------------------------------------------------------------------
// stripForPut
// ---------------------------------------------------------------------------

describe("stripForPut", () => {
  it("removes _id, site_id, __v", () => {
    const result = stripForPut("/rest/firewallrule", {
      _id: "abc",
      site_id: "default",
      __v: 0,
      name: "Allow SSH",
      action: "accept",
    });
    expect(result).toEqual({ name: "Allow SSH", action: "accept" });
  });

  it("removes broadcasting_aps for wlanconf", () => {
    const result = stripForPut("/rest/wlanconf", {
      _id: "abc",
      name: "MySSID",
      broadcasting_aps: ["ap1", "ap2"],
      enabled: true,
    });
    expect(result).toEqual({ name: "MySSID", enabled: true });
  });

  it("does NOT remove attr_no_delete from PUT payload", () => {
    const result = stripForPut("/rest/networkconf", {
      _id: "abc",
      name: "INFRA",
      attr_no_delete: true,
    });
    expect(result).toEqual({ name: "INFRA", attr_no_delete: true });
  });
});

// ---------------------------------------------------------------------------
// stripForPost
// ---------------------------------------------------------------------------

describe("stripForPost", () => {
  it("removes base strip fields", () => {
    const result = stripForPost("/rest/firewallrule", {
      _id: "abc",
      site_id: "s1",
      name: "rule",
      rule_index: 20100,
    });
    expect(result).toEqual({ name: "rule", rule_index: 20100 });
  });

  it("removes attr_hidden_id, attr_no_delete, attr_no_edit for networkconf POST", () => {
    const result = stripForPost("/rest/networkconf", {
      _id: "abc",
      site_id: "s1",
      name: "INFRA",
      attr_hidden_id: "hidden",
      attr_no_delete: true,
      attr_no_edit: false,
      purpose: "corporate",
    });
    expect(result).toEqual({ name: "INFRA", purpose: "corporate" });
  });

  it("does NOT strip attr_no_delete for firewallrule POST", () => {
    const result = stripForPost("/rest/firewallrule", {
      _id: "abc",
      site_id: "s1",
      name: "rule",
      attr_no_delete: false,
    });
    expect(result).toEqual({ name: "rule", attr_no_delete: false });
  });

  it("removes broadcasting_aps for wlanconf POST", () => {
    const result = stripForPost("/rest/wlanconf", {
      _id: "abc",
      name: "SSID",
      broadcasting_aps: [],
    });
    expect(result).toEqual({ name: "SSID" });
  });
});

// ---------------------------------------------------------------------------
// putObject
// ---------------------------------------------------------------------------

describe("putObject", () => {
  it("sends PUT to correct URL with stripped payload", async () => {
    let captured: { url: string; body: unknown } | undefined;
    server.use(
      http.put(`${BASE}/rest/firewallrule/rule-1`, async ({ request }) => {
        captured = { url: request.url, body: await request.json() };
        return okResponse([{ _id: "rule-1", name: "Allow SSH" }]);
      })
    );

    const config = { host: MOCK_HOST, site: MOCK_SITE, session: MOCK_SESSION };
    const res = await putObject(config, "/rest/firewallrule", "rule-1", {
      _id: "rule-1",
      site_id: "default",
      name: "Allow SSH",
      action: "accept",
    });

    expect(res.ok).toBe(true);
    expect(captured?.body).toEqual({ name: "Allow SSH", action: "accept" });
  });

  it("returns error message on 400", async () => {
    server.use(
      http.put(`${BASE}/rest/firewallrule/bad`, () =>
        errorResponse("FirewallRuleFieldsRequired")
      )
    );

    const config = { host: MOCK_HOST, site: MOCK_SITE, session: MOCK_SESSION };
    const res = await putObject(config, "/rest/firewallrule", "bad", { name: "x" });

    expect(res.ok).toBe(false);
    expect(res.error).toBe("FirewallRuleFieldsRequired");
  });
});

// ---------------------------------------------------------------------------
// putSetting
// ---------------------------------------------------------------------------

describe("putSetting", () => {
  it("sends PUT to /rest/setting/:key (not /:id)", async () => {
    let capturedUrl: string | undefined;
    server.use(
      http.put(`${BASE}/rest/setting/ntp`, async ({ request }) => {
        capturedUrl = request.url;
        return okResponse([{ key: "ntp" }]);
      })
    );

    const config = { host: MOCK_HOST, site: MOCK_SITE, session: MOCK_SESSION };
    const res = await putSetting(config, "ntp", {
      _id: "some-id",
      site_id: "default",
      key: "ntp",
      ntp_server_1: "pool.ntp.org",
    });

    expect(res.ok).toBe(true);
    expect(capturedUrl).toContain("/rest/setting/ntp");
  });
});

// ---------------------------------------------------------------------------
// postObject
// ---------------------------------------------------------------------------

describe("postObject", () => {
  it("sends POST with stripped payload", async () => {
    let captured: unknown;
    server.use(
      http.post(`${BASE}/rest/firewallgroup`, async ({ request }) => {
        captured = await request.json();
        return okResponse([{ _id: "new-id", name: "TEST-GROUP" }]);
      })
    );

    const config = { host: MOCK_HOST, site: MOCK_SITE, session: MOCK_SESSION };
    const res = await postObject(config, "/rest/firewallgroup", {
      _id: "old-id",
      site_id: "default",
      name: "TEST-GROUP",
      group_type: "address-group",
      group_members: [],
    });

    expect(res.ok).toBe(true);
    expect(captured).toEqual({
      name: "TEST-GROUP",
      group_type: "address-group",
      group_members: [],
    });
  });
});

// ---------------------------------------------------------------------------
// deleteObject
// ---------------------------------------------------------------------------

describe("deleteObject", () => {
  it("sends DELETE to correct URL", async () => {
    let capturedUrl: string | undefined;
    server.use(
      http.delete(`${BASE}/rest/firewallgroup/del-1`, ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse(null, { status: 200 });
      })
    );

    const config = { host: MOCK_HOST, site: MOCK_SITE, session: MOCK_SESSION };
    const res = await deleteObject(config, "/rest/firewallgroup", "del-1");

    expect(res.ok).toBe(true);
    expect(capturedUrl).toContain("/rest/firewallgroup/del-1");
  });
});
