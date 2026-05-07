/**
 * THROWAWAY -- Write API Research: POST round 4
 * Testing hypotheses for why POST is always rejected.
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
console.log("Authenticated. csrfToken=" + session.csrfToken.substring(0, 20) + "...");

// Check user's admin info to verify permissions
sep("USER INFO -- Check admin role");
const selfRes = await apiCall("GET", "/self", session);
console.log("HTTP " + selfRes.status + "  rc=" + selfRes.data?.meta?.rc);
printJSON("Self info (roles, isAdmin)", {
  isAdmin: selfRes.data?.data?.[0]?.is_super_admin ?? selfRes.data?.data?.[0]?.is_admin,
  name: selfRes.data?.data?.[0]?.name,
  email: selfRes.data?.data?.[0]?.email,
  role: selfRes.data?.data?.[0]?.role,
});

// GET one rule to use as base
const getResult = await apiCall("GET", "/rest/firewallrule", session);
const rules = getResult.data?.data ?? [];
const base = rules.find((r) => r.name === "ALLOW Established/Related") ?? rules[0];
const created = [];

async function tryPost(label, payload) {
  sep(label);
  console.log("Payload: " + JSON.stringify(payload));
  const r = await apiCall("POST", "/rest/firewallrule", session, payload);
  console.log(`HTTP ${r.status}  rc=${r.data?.meta?.rc}  msg=${r.data?.meta?.msg ?? "(none)"}`);
  if (!r.ok) printJSON("Error detail", r.data);
  if (r.ok) {
    const id = r.data?.data?.[0]?._id;
    if (id) created.push(id);
    printJSON("Created", r.data?.data?.[0]);
  }
  return r;
}

// H1: No rule_index -- let server assign it
await tryPost("HYPOTHESIS 1 -- No rule_index (server-assigned)", {
  name: "RUNSTATE-TEST-H1",
  action: "accept",
  ruleset: "LAN_IN",
  enabled: false,
  protocol: "all",
  state_established: false,
  state_invalid: false,
  state_new: false,
  state_related: false,
  logging: false,
});

// H2: setting_preference = "auto" (vs "manual" in existing rules)
await tryPost("HYPOTHESIS 2 -- setting_preference auto", {
  name: "RUNSTATE-TEST-H2",
  action: "accept",
  ruleset: "LAN_IN",
  rule_index: 29000,
  enabled: false,
  protocol: "all",
  setting_preference: "auto",
  state_established: false,
  state_invalid: false,
  state_new: false,
  state_related: false,
  logging: false,
});

// H3: Absolute bare minimum
await tryPost("HYPOTHESIS 3 -- Absolute minimum (name + action + ruleset only)", {
  name: "RUNSTATE-TEST-H3",
  action: "accept",
  ruleset: "LAN_IN",
});

// H4: Base rule stripped of _id + site_id with no rule_index
await tryPost("HYPOTHESIS 4 -- Base rule stripped, no rule_index", {
  ...Object.fromEntries(Object.entries(base).filter(([k]) =>
    !["_id", "site_id", "rule_index"].includes(k)
  )),
  name: "RUNSTATE-TEST-H4",
  enabled: false,
});

// H5: Try PUT on a fake ID (does PUT create if ID doesn't exist?)
sep("HYPOTHESIS 5 -- PUT on non-existent ID (upsert test)");
const fakeId = "000000000000000000000001";
const r5 = await apiCall("PUT", `/rest/firewallrule/${fakeId}`, session, {
  ...Object.fromEntries(Object.entries(base).filter(([k]) => !["_id", "site_id"].includes(k))),
  name: "RUNSTATE-TEST-H5",
  rule_index: 29001,
  enabled: false,
});
console.log(`HTTP ${r5.status}  rc=${r5.data?.meta?.rc}  msg=${r5.data?.meta?.msg ?? "(none)"}`);
if (!r5.ok) printJSON("Error", r5.data);
if (r5.ok) { const id = r5.data?.data?.[0]?._id; if (id && id !== fakeId) { created.push(id); console.log("New ID assigned: " + id); } }

// Cleanup
sep("CLEANUP");
for (const id of created) {
  const del = await apiCall("DELETE", `/rest/firewallrule/${id}`, session);
  console.log(`DELETE ${id}: HTTP ${del.status}  rc=${del.data?.meta?.rc}`);
}
if (created.length === 0) console.log("Nothing to clean up.");
