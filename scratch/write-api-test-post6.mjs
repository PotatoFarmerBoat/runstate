/**
 * THROWAWAY -- rule_index ceiling: narrow from 24500..25000
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const envPath = resolve(dirname(fileURLToPath(import.meta.url)), "../.env");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8").split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => { const idx = l.indexOf("="); return [l.slice(0, idx).trim(), l.slice(idx+1).trim()]; })
);

const HOST = env.UNIFI_HOST, USERNAME = env.UNIFI_USERNAME, PASSWORD = env.UNIFI_PASSWORD;
const SITE = env.UNIFI_SITE ?? "default", BASE = `${HOST}/proxy/network/api/s/${SITE}`;
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

async function login() {
  const res = await fetch(`${HOST}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: USERNAME, password: PASSWORD }) });
  return { cookie: res.headers.get("set-cookie") ?? "", csrfToken: res.headers.get("x-csrf-token") ?? "" };
}
async function apiCall(method, path, session, body) {
  const url = `${BASE}${path}`;
  const headers = { Cookie: session.cookie, "Content-Type": "application/json" };
  if (session.csrfToken) headers["X-CSRF-Token"] = session.csrfToken;
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  let data; try { data = await res.json(); } catch (_) { data = null; }
  return { status: res.status, ok: res.ok, data };
}

const session = await login();
const getResult = await apiCall("GET", "/rest/firewallrule", session);
const base = getResult.data?.data?.find((r) => r.name === "ALLOW Established/Related") ?? getResult.data?.data?.[0];
const clean = Object.fromEntries(Object.entries(base).filter(([k]) => !["_id", "site_id"].includes(k)));

const created = [];
async function probe(idx) {
  const r = await apiCall("POST", "/rest/firewallrule", session, { ...clean, name: `RUNSTATE-P-${idx}`, rule_index: idx, enabled: false });
  const ok = r.ok;
  console.log(`rule_index=${String(idx).padStart(6)}: ${ok ? "OK  " : "FAIL"}  ${r.data?.meta?.msg ?? ""}`);
  if (ok) { const id = r.data?.data?.[0]?._id; if (id) created.push(id); }
  return ok;
}

for (const idx of [24600, 24700, 24800, 24900, 24950, 24990, 24999, 25000]) await probe(idx);

console.log("\nCleanup:");
for (const id of created) {
  const d = await apiCall("DELETE", `/rest/firewallrule/${id}`, session);
  console.log(`  DELETE ${id}: ${d.status}`);
}
