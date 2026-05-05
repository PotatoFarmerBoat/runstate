import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { pollController, PHASE1_ENDPOINTS } from "../endpoints.js";
import { AuthError } from "../errors.js";
import type { UnifiCredentials } from "../types.js";

const UDM_HOST = "https://192.168.0.1";
const SITE = "default";
const credentials: UnifiCredentials = {
  host: UDM_HOST,
  username: "backup",
  password: "correct",
  site: SITE,
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function mockSuccessfulPoll(): void {
  server.use(
    http.post(`${UDM_HOST}/api/auth/login`, () =>
      new HttpResponse(JSON.stringify({ data: {}, meta: { rc: "ok" } }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie": "TOKEN=abc123; Path=/; HttpOnly",
          "x-csrf-token": "csrf-xyz",
        },
      })
    ),
    ...PHASE1_ENDPOINTS.map((endpoint) =>
      http.get(
        `${UDM_HOST}/proxy/network/api/s/${SITE}${endpoint}`,
        () => HttpResponse.json({ data: [{ _id: "mock" }], meta: { rc: "ok" } })
      )
    )
  );
}

describe("pollController", () => {
  it("returns a PollResult with all 8 endpoints", async () => {
    mockSuccessfulPoll();

    const result = await pollController(credentials);

    expect(result.host).toBe(UDM_HOST);
    expect(result.site).toBe(SITE);
    expect(result.polledAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(Object.keys(result.endpoints)).toHaveLength(8);
  });

  it("includes all Phase 1 endpoints in the result", async () => {
    mockSuccessfulPoll();

    const result = await pollController(credentials);

    for (const endpoint of PHASE1_ENDPOINTS) {
      expect(result.endpoints[endpoint]).toBeDefined();
      expect(result.endpoints[endpoint]?.data).toHaveLength(1);
      expect(result.endpoints[endpoint]?.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
  });

  it("defaults site to 'default' when not provided", async () => {
    mockSuccessfulPoll();

    const result = await pollController({
      host: UDM_HOST,
      username: "backup",
      password: "correct",
    });

    expect(result.site).toBe("default");
  });

  it("propagates AuthError when login fails", async () => {
    server.use(
      http.post(`${UDM_HOST}/api/auth/login`, () =>
        HttpResponse.json({ meta: { rc: "error" } }, { status: 401 })
      )
    );

    await expect(pollController(credentials)).rejects.toThrow(AuthError);
  });
});
