/**
 * THROWAWAY -- Write API Research: rule_index ceiling binary search
 * Known: <=21000 works, >=25000 fails. Find exact ceiling.
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const envPath = resolve(dirname(fileURLToPath(import.meta.url)), "../.env");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const idx = l.indexOf("=");
      return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()];
    })
);

const HOST = env.UNIFI_HOST;
const USERNAME = env.UNIFI_USERNAME;
const PASSWORD = env.UNIFI_PASSWORD;
const SITE = env.UNIFI_SITE ?? "default";
const BASE = `${HOST}/proxy/network/api/s/${SITE}`;
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

async function login() {
  const res = await fetch(`${HOST}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  return {
    cookie: res.headers.get("set-cookie") ?? "",
    csrfToken: res.headers.get("x-csrf-token") ?? "",
  };
}

async function apiCall(method, path, session, body) {
  const url = `${BASE}${path}`;
  const headers = { Cookie: session.cookie, "Content-Type": "application/json" };
  if (session.csrfToken) headers["X-CSRF-Token"] = session.csrfToken;
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  let data;
  try { data = await res.json(); } catch (_) { data = null; }
  return { status: res.status, ok: res.ok, data };
}

const session = await login();
const getResult = await apiCall("GET", "/rest/firewallrule", session);
const base = getResult.data?.data?.find((r) => r.name === "ALLOW Established/Related") ?? getResult.data?.data?.[0];
const cleanPayload = Object.fromEntries(
  Object.entries(base).filter(([k]) => !["_id", "site_id"].includes(k))
);

const created = [];

async function probe(idx) {
  const payload = { ...cleanPayload, name: `RUNSTATE-PROBE-${idx}`, rule_index: idx, enabled: false };
  const r = await apiCall("POST", "/rest/firewallrule", session, payload);
  const ok = r.ok;
  const msg = r.data?.meta?.msg ?? "(none)";
  console.log(`rule_index=${idx.toString().padStart(6)}: ${ok ? "OK  " : "FAIL"}  ${msg}`);
  if (ok) {
    const id = r.data?.data?.[0]?._id;
    if (id) created.push(id);
  }
  return ok;
}

console.log("Binary search for rule_index ceiling (LAN_IN):");
// Test: 22000, 23000, 24000 -- narrow to 1000
for (const idx of [22000, 23000, 24000]) await probe(idx);

// Based on results, narrow further
// If 24000 fails, test 23500, 23700, 23900
// If 24000 works, test 24500, 24700, 24900
for (const idx of [23500, 23700, 23900, 24100, 24300, 24500]) await probe(idx);

// Cleanup
console.log("\nCleanup:");
for (const id of created) {
  const del = await apiCall("DELETE", `/rest/firewallrule/${id}`, session);
  console.log(`  DELETE ${id}: HTTP ${del.status}`);
}
if (created.length === 0) console.log("  Nothing to clean up.");
