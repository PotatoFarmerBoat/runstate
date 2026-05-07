import type { UnifiSession } from "@unifi-config-guard/connector";

export interface WriteClientConfig {
  host: string;
  site: string;
  session: UnifiSession;
}

/**
 * Fields always stripped before sending a PUT or POST to the UniFi API.
 * Additional endpoint-specific fields are handled in stripForPost.
 */
const BASE_STRIP = new Set(["_id", "site_id", "__v"]);

/**
 * Fields stripped only before POST (create) — these are server-generated
 * identifiers that the API rejects on creation but accepts on PUT.
 */
const POST_ONLY_STRIP = new Set(["attr_hidden_id", "attr_no_delete", "attr_no_edit"]);

/**
 * Endpoints where POST_ONLY_STRIP fields must also be removed.
 * For /rest/networkconf the server generates attr_hidden_id and attr_no_delete
 * on certain system networks — sending them back on POST causes rejection.
 */
const ENDPOINTS_REQUIRING_POST_STRIP = new Set(["/rest/networkconf"]);

/**
 * wlanconf: the server computes broadcasting_aps from actual AP associations.
 * Sending it back causes a mismatch — always strip from all writes.
 */
const ALWAYS_STRIP_BY_ENDPOINT: Record<string, Set<string>> = {
  "/rest/wlanconf": new Set(["broadcasting_aps"]),
};

export function stripForPut(
  endpoint: string,
  obj: Record<string, unknown>
): Record<string, unknown> {
  const extraStrip = ALWAYS_STRIP_BY_ENDPOINT[endpoint] ?? new Set<string>();
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([k]) => !BASE_STRIP.has(k) && !extraStrip.has(k)
    )
  );
}

export function stripForPost(
  endpoint: string,
  obj: Record<string, unknown>
): Record<string, unknown> {
  const extraStrip = ALWAYS_STRIP_BY_ENDPOINT[endpoint] ?? new Set<string>();
  const needsPostStrip = ENDPOINTS_REQUIRING_POST_STRIP.has(endpoint);
  return Object.fromEntries(
    Object.entries(obj).filter(([k]) => {
      if (BASE_STRIP.has(k)) return false;
      if (POST_ONLY_STRIP.has(k) && needsPostStrip) return false;
      if (extraStrip.has(k)) return false;
      return true;
    })
  );
}

function baseUrl(config: WriteClientConfig): string {
  return `${config.host}/proxy/network/api/s/${config.site}`;
}

function headers(session: UnifiSession): Record<string, string> {
  const h: Record<string, string> = {
    Cookie: session.cookie,
    "Content-Type": "application/json",
  };
  if (session.csrfToken) h["X-CSRF-Token"] = session.csrfToken;
  return h;
}

export interface WriteResponse {
  ok: boolean;
  status: number;
  /** The created/updated object data array from the API response */
  data: unknown[] | undefined;
  /** Error message from meta.msg if ok=false */
  error?: string;
}

async function callApi(
  method: string,
  url: string,
  session: UnifiSession,
  body?: unknown
): Promise<WriteResponse> {
  const opts: RequestInit = {
    method,
    headers: headers(session),
  };
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);
  type ApiJson = { meta?: { rc?: string; msg?: string }; data?: unknown[] };
  let json: ApiJson | null = null;
  try {
    json = (await res.json()) as ApiJson;
  } catch {
    // body may be empty on DELETE 200
  }
  const errorMsg = res.ok ? undefined : (json?.meta?.msg ?? `HTTP ${res.status}`);
  return {
    ok: res.ok,
    status: res.status,
    data: json?.data,
    ...(errorMsg !== undefined ? { error: errorMsg } : {}),
  };
}

/**
 * PUT an existing object by its _id.
 * Strips base fields before sending.
 */
export async function putObject(
  config: WriteClientConfig,
  endpoint: string,
  objectId: string,
  obj: Record<string, unknown>
): Promise<WriteResponse> {
  const payload = stripForPut(endpoint, obj);
  const url = `${baseUrl(config)}${endpoint}/${objectId}`;
  return callApi("PUT", url, config.session, payload);
}

/**
 * PUT a setting by its key (not its _id).
 * The UniFi API routes setting writes by key — PUT by _id fails with api.err.Invalid.
 * Strips _id, site_id, __v before sending.
 */
export async function putSetting(
  config: WriteClientConfig,
  settingKey: string,
  obj: Record<string, unknown>
): Promise<WriteResponse> {
  const payload = stripForPut("/rest/setting", obj);
  const url = `${baseUrl(config)}/rest/setting/${settingKey}`;
  return callApi("PUT", url, config.session, payload);
}

/**
 * POST a new object (create).
 * Strips _id, site_id, __v, and endpoint-specific server fields before sending.
 */
export async function postObject(
  config: WriteClientConfig,
  endpoint: string,
  obj: Record<string, unknown>
): Promise<WriteResponse> {
  const payload = stripForPost(endpoint, obj);
  const url = `${baseUrl(config)}${endpoint}`;
  return callApi("POST", url, config.session, payload);
}

/**
 * DELETE an object by its _id.
 */
export async function deleteObject(
  config: WriteClientConfig,
  endpoint: string,
  objectId: string
): Promise<WriteResponse> {
  const url = `${baseUrl(config)}${endpoint}/${objectId}`;
  return callApi("DELETE", url, config.session);
}
