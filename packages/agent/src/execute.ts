import https from "https";

const agent = new https.Agent({ rejectUnauthorized: false });

export interface HttpDescriptor {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  body?: Record<string, unknown>;
  label: string;
}

export interface ExecuteCommandResult {
  success: boolean;
  status: "success" | "partial" | "failed";
  endpoint: string;
  autoSnapshotId: string;
  items: { action: "create" | "update" | "delete"; objectName: string; status: "ok" | "error"; error?: string }[];
  errors: string[];
}

interface RestorePayload {
  snapshotId: string;
  endpoint: string;
  autoSnapshotId: string;
  requests: HttpDescriptor[];
}

interface Session {
  cookie: string;
  csrfToken: string;
}

function methodToAction(method: string): "create" | "update" | "delete" {
  if (method === "DELETE") return "delete";
  if (method === "POST") return "create";
  return "update";
}

function parseCookies(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return headers.map((h) => h.split(";")[0]).join("; ");
}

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

async function login(controllerUrl: string, username: string, password: string): Promise<Session> {
  const url = new URL(controllerUrl);
  const loginBody = JSON.stringify({ username, password, strict: true });
  const loginRes = await request({
    hostname: url.hostname,
    port: Number(url.port) || 443,
    path: "/api/auth/login",
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(loginBody) },
  }, loginBody);
  if (loginRes.status !== 200) {
    throw new Error(`UniFi login failed: HTTP ${loginRes.status}`);
  }
  return {
    cookie: parseCookies(loginRes.headers["set-cookie"]),
    csrfToken: (loginRes.headers["x-csrf-token"] as string | undefined) ?? "",
  };
}

async function callUnifi(
  controllerUrl: string,
  site: string,
  session: Session,
  descriptor: HttpDescriptor
): Promise<{ ok: boolean; status: number; errorMsg?: string }> {
  const url = new URL(controllerUrl);
  const fullPath = `/proxy/network/api/s/${site}${descriptor.path}`;
  const bodyStr = descriptor.body !== undefined ? JSON.stringify(descriptor.body) : undefined;
  const headers: Record<string, string> = {
    Cookie: session.cookie,
    "Content-Type": "application/json",
  };
  if (session.csrfToken) headers["X-CSRF-Token"] = session.csrfToken;
  if (bodyStr !== undefined) headers["Content-Length"] = String(Buffer.byteLength(bodyStr));

  const res = await request({
    hostname: url.hostname,
    port: Number(url.port) || 443,
    path: fullPath,
    method: descriptor.method,
    headers,
  }, bodyStr);

  let errorMsg: string | undefined;
  if (res.status >= 400) {
    try {
      const json = JSON.parse(res.body) as { meta?: { msg?: string } };
      errorMsg = json.meta?.msg ?? `HTTP ${res.status}`;
    } catch {
      errorMsg = `HTTP ${res.status}`;
    }
  }
  return { ok: res.status < 400, status: res.status, errorMsg };
}

export async function executeRestore(
  controllerUrl: string,
  username: string,
  password: string,
  payload: RestorePayload
): Promise<ExecuteCommandResult> {
  const items: ExecuteCommandResult["items"] = [];
  const errors: string[] = [];

  let session: Session;
  try {
    session = await login(controllerUrl, username, password);
  } catch (err) {
    const msg = `Login failed: ${err instanceof Error ? err.message : String(err)}`;
    return {
      success: false,
      status: "failed",
      endpoint: payload.endpoint,
      autoSnapshotId: payload.autoSnapshotId,
      items: [],
      errors: [msg],
    };
  }

  const site = "default";

  for (const req of payload.requests) {
    const action = methodToAction(req.method);
    const objectName = req.label.replace(/^(DELETE|UPDATE|CREATE)\s+/, "");
    try {
      const res = await callUnifi(controllerUrl, site, session, req);
      if (res.ok) {
        items.push({ action, objectName, status: "ok" });
      } else {
        const msg = `${req.label} failed: ${res.errorMsg ?? "unknown"}`;
        items.push({ action, objectName, status: "error", error: msg });
        errors.push(msg);
      }
    } catch (err) {
      const msg = `${req.label} threw: ${err instanceof Error ? err.message : String(err)}`;
      items.push({ action, objectName, status: "error", error: msg });
      errors.push(msg);
    }
  }

  const hasErrors = errors.length > 0;
  const hasSuccesses = items.some((i) => i.status === "ok");
  const status = hasErrors ? (hasSuccesses ? "partial" : "failed") : "success";

  return {
    success: !hasErrors,
    status,
    endpoint: payload.endpoint,
    autoSnapshotId: payload.autoSnapshotId,
    items,
    errors,
  };
}
