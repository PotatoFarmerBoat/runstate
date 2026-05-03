import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { login } from "../auth.js";
import { AuthError, ConnectionError } from "../errors.js";

const UDM_HOST = "https://192.168.0.1";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("login", () => {
  it("returns cookie and csrfToken on valid credentials", async () => {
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
      )
    );

    const session = await login({
      host: UDM_HOST,
      username: "admin",
      password: "correct",
    });

    expect(session.cookie).toContain("TOKEN=abc123");
    expect(session.csrfToken).toBe("csrf-xyz");
  });

  it("throws AuthError on 401 (wrong password)", async () => {
    server.use(
      http.post(`${UDM_HOST}/api/auth/login`, () =>
        HttpResponse.json({ meta: { rc: "error", msg: "api.err.Invalid" } }, { status: 401 })
      )
    );

    await expect(
      login({ host: UDM_HOST, username: "admin", password: "wrong" })
    ).rejects.toThrow(AuthError);
  });

  it("throws AuthError on 400 (bad request)", async () => {
    server.use(
      http.post(`${UDM_HOST}/api/auth/login`, () =>
        HttpResponse.json({}, { status: 400 })
      )
    );

    await expect(
      login({ host: UDM_HOST, username: "", password: "" })
    ).rejects.toThrow(AuthError);
  });

  it("throws ConnectionError on network failure", async () => {
    server.use(
      http.post(`${UDM_HOST}/api/auth/login`, () => HttpResponse.error())
    );

    await expect(
      login({ host: UDM_HOST, username: "admin", password: "any" })
    ).rejects.toThrow(ConnectionError);
  });

  it("throws AuthError when response has no Set-Cookie", async () => {
    server.use(
      http.post(`${UDM_HOST}/api/auth/login`, () =>
        HttpResponse.json({ data: {}, meta: { rc: "ok" } }, { status: 200 })
      )
    );

    await expect(
      login({ host: UDM_HOST, username: "admin", password: "correct" })
    ).rejects.toThrow(AuthError);
  });

  it("returns undefined csrfToken when header is absent", async () => {
    server.use(
      http.post(`${UDM_HOST}/api/auth/login`, () =>
        new HttpResponse(JSON.stringify({ data: {}, meta: { rc: "ok" } }), {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Set-Cookie": "TOKEN=abc123; Path=/; HttpOnly",
          },
        })
      )
    );

    const session = await login({
      host: UDM_HOST,
      username: "admin",
      password: "correct",
    });

    expect(session.csrfToken).toBeUndefined();
  });
});
