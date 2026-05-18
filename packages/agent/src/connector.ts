import https from "https";

const ENDPOINTS = [
  // Source of truth: packages/connector/src/endpoints.ts PHASE1_ENDPOINTS.
  // Derived — update there first. Aligned 2026-05-19 (Sprint 12 / Phase B.3).
  "/rest/networkconf",
  "/rest/wlanconf",
  "/rest/firewallrule",
  "/rest/firewallgroup",
  "/rest/routing",
  "/rest/portconf",
  "/rest/setting",
  "/stat/device",
] as const;

type EndpointData = Record<string, { data: unknown[] }>;

const agent = new https.Agent({ rejectUnauthorized: false });

function request(options: https.RequestOptions, body?: string): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: string }> {
  return new Promise((resolve, reject) => {
    const req = https.request({ ...options, agent }, (res) => {
      let data = "";
      res.on("data", (chunk: Buffer) => { data += chunk.toString(); });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers as Record<string, string | string[] | undefined>, body: data }));
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

function parseCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return headers.map((h) => h.split(";")[0]).join("; ");
}

export async function pollController(controllerUrl: string, username: string, password: string): Promise<EndpointData> {
  const url = new URL(controllerUrl);
  const baseOpts: https.RequestOptions = { hostname: url.hostname, port: Number(url.port) || 443 };

  // Login
  const loginBody = JSON.stringify({ username, password, strict: true });
  const loginRes = await request({
    ...baseOpts,
    path: "/api/auth/login",
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(loginBody) },
  }, loginBody);

  if (loginRes.status !== 200) {
    throw new Error(`UniFi login failed: HTTP ${loginRes.status}`);
  }

  const cookie = parseCookies(loginRes.headers["set-cookie"]);
  const csrf = loginRes.headers["x-csrf-token"] as string | undefined ?? "";

  // Fetch each endpoint
  const results: EndpointData = {};
  for (const endpoint of ENDPOINTS) {
    const apiPath = `/proxy/network/api/s/default${endpoint}`;
    const res = await request({
      ...baseOpts,
      path: apiPath,
      method: "GET",
      headers: { Cookie: cookie, "X-CSRF-Token": csrf },
    });
    if (res.status === 200) {
      const parsed = JSON.parse(res.body) as { data?: unknown[] };
      results[endpoint] = { data: parsed.data ?? [] };
    } else {
      results[endpoint] = { data: [] };
    }
  }

  // Logout
  await request({
    ...baseOpts,
    path: "/api/auth/logout",
    method: "POST",
    headers: { Cookie: cookie, "X-CSRF-Token": csrf },
  });

  return results;
}
