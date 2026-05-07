/**
 * THROWAWAY -- Write API Research: POST round 5
 * Find the valid rule_index range and confirm POST works.
 * Error from round 4: rule_index 29000 is "out of range".
 * All existing rules are in 20000-20101 range.
 * Testing progressively lower values to find the valid ceiling.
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

function sep(label) {
  console.log("\n" + "=".repeat(60));
  console.log("  " + label);
  console.log("=".repeat(60));
}
function printJSON(label, obj) {
  console.log("\n[" + label + "]");
  console.log(JSON.stringify(obj, null, 2));
}

async function login() {
  const res = await fetch(`${HOST}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  if (!res.ok) throw new Error("Login failed");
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
console.log("Authenticated");

const getResult = await apiCall("GET", "/rest/firewallrule", session);
const rules = getResult.data?.data ?? [];
const base = rules.find((r) => r.name === "ALLOW Established/Related") ?? rules[0];
// Build a clean stripped payload to reuse
const cleanPayload = Object.fromEntries(
  Object.entries(base).filter(([k]) => !["_id", "site_id"].includes(k))
);

const created = [];

async function tryIndex(idx) {
  const payload = { ...cleanPayload, name: `RUNSTATE-TEST-IDX-${idx}`, rule_index: idx, enabled: false };
  const r = await apiCall("POST", "/rest/firewallrule", session, payload);
  const msg = r.data?.meta?.msg ?? "(none)";
  console.log(`rule_index=${idx.toString().padStart(6)}:  HTTP ${r.status}  ${msg}`);
  if (r.ok) {
    const id = r.data?.data?.[0]?._id;
    if (id) created.push({ id, idx });
  }
  return r;
}

sep("BINARY SEARCH: Find valid rule_index ceiling");
console.log("Known: 29000 is out of range. Existing rules top out at ~20101.");
console.log("Testing candidates...\n");

// Test progressively: 20200, 21000, 25000, 27000, 28000, 28500, 28700, 28900
const candidates = [20200, 21000, 25000, 27000, 28000, 28500, 28700, 28900, 28990, 28999];
for (const idx of candidates) {
  await tryIndex(idx);
}

sep("CONFIRM: If any succeeded, print full created object");
for (const { id, idx } of created) {
  const getOne = await apiCall("GET", `/rest/firewallrule/${id}`, session);
  printJSON(`Created rule (rule_index=${idx})`, getOne.data?.data?.[0]);
  const serverAdded = Object.keys(getOne.data?.data?.[0] ?? {}).filter((k) => !(k in cleanPayload));
  console.log("Server-added fields: " + serverAdded.join(", "));
}

sep("CLEANUP -- DELETE all test rules");
for (const { id } of created) {
  const del = await apiCall("DELETE", `/rest/firewallrule/${id}`, session);
  console.log(`DELETE ${id}: HTTP ${del.status}  rc=${del.data?.meta?.rc}`);
}
if (created.length === 0) console.log("Nothing to clean up.");
