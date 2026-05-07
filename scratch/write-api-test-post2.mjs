/**
 * THROWAWAY -- Write API Research: POST round 3
 * Uses the simplest existing rule (ALLOW Established/Related, LAN_IN) as base.
 * Narrows down what causes InvalidValue by trying progressively stripped payloads.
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

function result(r) {
  const ok = r.ok ? "ACCEPTED" : "REJECTED";
  return `HTTP ${r.status}  rc=${r.data?.meta?.rc}  msg=${r.data?.meta?.msg ?? "(none)"}  --> ${ok}`;
}

const session = await login();
console.log("Authenticated");

// GET rules
const getResult = await apiCall("GET", "/rest/firewallrule", session);
const rules = getResult.data?.data ?? [];
// Use the ALLOW Established/Related rule -- simplest, most complete field set
const base = rules.find((r) => r.name === "ALLOW Established/Related") ?? rules[0];
printJSON("Base rule", base);

const created = [];

// Helper to POST and track result
async function tryPost(label, payload) {
  sep(label);
  console.log("Fields: " + Object.keys(payload).join(", "));
  const r = await apiCall("POST", "/rest/firewallrule", session, payload);
  console.log(result(r));
  if (!r.ok) printJSON("Error", r.data);
  if (r.ok) {
    const id = r.data?.data?.[0]?._id;
    if (id) { created.push(id); printJSON("Created", r.data?.data?.[0]); }
  }
  return r;
}

// TEST 1: Strip only _id + site_id (standard restore scenario)
await tryPost("TEST 1 -- Strip _id + site_id only", {
  ...Object.fromEntries(Object.entries(base).filter(([k]) => !["_id", "site_id"].includes(k))),
  name: "RUNSTATE-TEST-1",
  rule_index: 32010,
  enabled: false,
});

// TEST 2: Also strip setting_preference (in case it conflicts with auto-management)
await tryPost("TEST 2 -- Strip _id, site_id, setting_preference", {
  ...Object.fromEntries(Object.entries(base).filter(([k]) => !["_id", "site_id", "setting_preference"].includes(k))),
  name: "RUNSTATE-TEST-2",
  rule_index: 32011,
  enabled: false,
});

// TEST 3: Strip _id, site_id, src/dst networkconf type/id (remove all references)
await tryPost("TEST 3 -- Strip _id, site_id, networkconf refs", {
  ...Object.fromEntries(Object.entries(base).filter(([k]) =>
    !["_id", "site_id", "src_networkconf_id", "dst_networkconf_id",
      "src_networkconf_type", "dst_networkconf_type"].includes(k)
  )),
  name: "RUNSTATE-TEST-3",
  rule_index: 32012,
  enabled: false,
});

// TEST 4: Fully minimal - only the fields guaranteed non-empty in base rule
await tryPost("TEST 4 -- Only non-empty fields from base rule", {
  name: "RUNSTATE-TEST-4",
  action: base.action,
  ruleset: base.ruleset,
  rule_index: 32013,
  enabled: false,
  protocol: base.protocol,
  state_established: base.state_established,
  state_invalid: base.state_invalid,
  state_new: base.state_new,
  state_related: base.state_related,
  logging: false,
});

// TEST 5: Try with protocol_match_excepted and empty arrays (test missing array fields)
await tryPost("TEST 5 -- Minimal + empty arrays + protocol_match_excepted", {
  name: "RUNSTATE-TEST-5",
  action: base.action,
  ruleset: base.ruleset,
  rule_index: 32014,
  enabled: false,
  protocol: base.protocol,
  state_established: base.state_established,
  state_invalid: base.state_invalid,
  state_new: base.state_new,
  state_related: base.state_related,
  logging: false,
  protocol_match_excepted: false,
  src_firewallgroup_ids: [],
  dst_firewallgroup_ids: [],
  src_address: "",
  dst_address: "",
  src_port: "",
  dst_port: "",
  src_mac_address: "",
  icmp_typename: "",
  ipsec: "",
});

// Cleanup
sep("CLEANUP");
for (const id of created) {
  const del = await apiCall("DELETE", `/rest/firewallrule/${id}`, session);
  console.log(`DELETE ${id}: HTTP ${del.status}  rc=${del.data?.meta?.rc}`);
}
if (created.length === 0) console.log("Nothing to clean up.");
