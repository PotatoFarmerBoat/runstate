import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { getEndpoint } from "../client.js";
import { ConnectionError, ParseError, RateLimitError } from "../errors.js";
import type { UnifiCredentials, UnifiSession } from "../types.js";

const UDM_HOST = "https://192.168.0.1";
const SITE = "default";
const ENDPOINT = "/rest/firewallrule";
const ENDPOINT_URL = `${UDM_HOST}/proxy/network/api/s/${SITE}${ENDPOINT}`;

const credentials: UnifiCredentials = {
  host: UDM_HOST,
  username: "backup",
  password: "x",
  site: SITE,
};
const session: UnifiSession = {
  cookie: "TOKEN=abc; Path=/",
  csrfToken: "csrf-xyz",
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("getEndpoint", () => {
  it("returns data array on success", async () => {
    server.use(
      http.get(ENDPOINT_URL, () =>
        HttpResponse.json({
          data: [{ _id: "1", name: "Block IOT" }],
          meta: { rc: "ok" },
        })
      )
    );

    const data = await getEndpoint(credentials, session, ENDPOINT);
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ _id: "1", name: "Block IOT" });
  });

  it("returns empty array when data is empty", async () => {
    server.use(
      http.get(ENDPOINT_URL, () =>
        HttpResponse.json({ data: [], meta: { rc: "ok" } })
      )
    );

    const data = await getEndpoint(credentials, session, ENDPOINT);
    expect(data).toHaveLength(0);
  });

  it("sends Cookie and X-CSRF-Token headers", async () => {
    let receivedCookie: string | null = null;
    let receivedCsrf: string | null = null;

    server.use(
      http.get(ENDPOINT_URL, ({ request }) => {
        receivedCookie = request.headers.get("cookie");
        receivedCsrf = request.headers.get("x-csrf-token");
        return HttpResponse.json({ data: [], meta: { rc: "ok" } });
      })
    );

    await getEndpoint(credentials, session, ENDPOINT);
    expect(receivedCookie).toBe("TOKEN=abc; Path=/");
    expect(receivedCsrf).toBe("csrf-xyz");
  });

  it("omits X-CSRF-Token when csrfToken is undefined", async () => {
    let receivedCsrf: string | null = "sentinel";

    server.use(
      http.get(ENDPOINT_URL, ({ request }) => {
        receivedCsrf = request.headers.get("x-csrf-token");
        return HttpResponse.json({ data: [], meta: { rc: "ok" } });
      })
    );

    await getEndpoint(credentials, { cookie: "TOKEN=abc", csrfToken: undefined }, ENDPOINT);
    expect(receivedCsrf).toBeNull();
  });

  it("throws RateLimitError on 429", async () => {
    server.use(http.get(ENDPOINT_URL, () => HttpResponse.json({}, { status: 429 })));
    await expect(getEndpoint(credentials, session, ENDPOINT)).rejects.toThrow(RateLimitError);
  });

  it("throws ConnectionError on non-ok HTTP status", async () => {
    server.use(http.get(ENDPOINT_URL, () => HttpResponse.json({}, { status: 503 })));
    await expect(getEndpoint(credentials, session, ENDPOINT)).rejects.toThrow(ConnectionError);
  });

  it("throws ConnectionError on network failure", async () => {
    server.use(http.get(ENDPOINT_URL, () => HttpResponse.error()));
    await expect(getEndpoint(credentials, session, ENDPOINT)).rejects.toThrow(ConnectionError);
  });

  it("throws ParseError when meta.rc is not ok", async () => {
    server.use(
      http.get(ENDPOINT_URL, () =>
        HttpResponse.json({ data: [], meta: { rc: "error", msg: "api.err.Ubic" } })
      )
    );
    await expect(getEndpoint(credentials, session, ENDPOINT)).rejects.toThrow(ParseError);
  });
});
