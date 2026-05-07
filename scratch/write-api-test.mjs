/**
 * THROWAWAY -- Write API Research Script
 * Tests PUT, POST, DELETE against /rest/firewallrule on the lab UDM.
 * Run: node scratch/write-api-test.mjs  (from repo root)
 * Requires: .env in repo root with UNIFI_HOST, UNIFI_USERNAME, UNIFI_PASSWORD
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

// Load .env manually (no dotenv dependency needed)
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

// ---------------------------------------------------------------------------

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
  sep("STEP 1 -- Authenticate");
  const res = await fetch(`${HOST}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Login failed: HTTP ${res.status}`);
  const cookie = res.headers.get("set-cookie") ?? "";
  const csrfToken = res.headers.get("x-csrf-token") ?? "";
  console.log(`Authenticated OK. CSRF token present: ${!!csrfToken}`);
  return { cookie, csrfToken };
}

async function apiCall(method, path, session, body) {
  const url = `${BASE}${path}`;
  const headers = {
    Cookie: session.cookie,
    "Content-Type": "application/json",
  };
  if (session.csrfToken) headers["X-CSRF-Token"] = session.csrfToken;

  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);

  const res = await fetch(url, opts);
  let data;
  try {
    data = await res.json();
  } catch (_) {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

// ---------------------------------------------------------------------------

const session = await login();

// STEP 2 -- GET all firewall rules
sep("STEP 2 -- GET /rest/firewallrule");
const getResult = await apiCall("GET", "/rest/firewallrule", session);
console.log(`HTTP ${getResult.status} -- rc: ${getResult.data?.meta?.rc}`);
const rules = getResult.data?.data ?? [];
console.log(`Total rules: ${rules.length}`);

if (rules.length === 0) {
  console.error("No firewall rules found. Cannot test PUT/DELETE. Exiting.");
  process.exit(1);
}

// Print the full raw structure of one rule so we know every field.
const testRule = rules[0];
printJSON("Sample rule -- full structure as returned by GET", testRule);
console.log("\nAll field names: " + Object.keys(testRule).join(", "));

const LIKELY_SERVER_FIELDS = [
  "_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit",
];
const presentServerFields = LIKELY_SERVER_FIELDS.filter((f) => f in testRule);
console.log("Likely server-generated fields present: " + presentServerFields.join(", "));

// STEP 3a -- PUT with FULL payload (all fields including server-generated)
sep("STEP 3a -- PUT with FULL payload (server fields included)");
const putFullResult = await apiCall(
  "PUT",
  `/rest/firewallrule/${testRule._id}`,
  session,
  testRule
);
console.log(`HTTP ${putFullResult.status}`);
console.log(`rc:  ${putFullResult.data?.meta?.rc}`);
console.log(`msg: ${putFullResult.data?.meta?.msg ?? "(none)"}`);
if (putFullResult.ok) {
  console.log("RESULT: ACCEPTED");
  const resp0 = putFullResult.data?.data?.[0];
  if (resp0) console.log("Response fields: " + Object.keys(resp0).join(", "));
} else {
  console.log("RESULT: REJECTED");
  printJSON("Error detail", putFullResult.data);
}

// STEP 3b -- PUT with STRIPPED payload (remove server-generated fields)
sep("STEP 3b -- PUT with STRIPPED payload (server fields removed)");
const STRIP_FIELDS = [
  "_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit",
];
const strippedRule = Object.fromEntries(
  Object.entries(testRule).filter(([k]) => !STRIP_FIELDS.includes(k))
);
console.log("Stripped: " + STRIP_FIELDS.filter((f) => f in testRule).join(", "));
console.log("Remaining: " + Object.keys(strippedRule).join(", "));

const putStrippedResult = await apiCall(
  "PUT",
  `/rest/firewallrule/${testRule._id}`,
  session,
  strippedRule
);
console.log(`HTTP ${putStrippedResult.status}`);
console.log(`rc:  ${putStrippedResult.data?.meta?.rc}`);
console.log(`msg: ${putStrippedResult.data?.meta?.msg ?? "(none)"}`);
if (putStrippedResult.ok) {
  console.log("RESULT: ACCEPTED");
} else {
  console.log("RESULT: REJECTED");
  printJSON("Error detail", putStrippedResult.data);
}

// STEP 4 -- POST (create a new test rule)
sep("STEP 4 -- POST /rest/firewallrule (create test rule)");
const testPayload = {
  name: "RUNSTATE-WRITE-API-TEST",
  action: "drop",
  ruleset: "WAN_IN",
  rule_index: 32000,
  enabled: false,
  protocol: "all",
  src_address: "",
  src_firewallgroup_ids: [],
  src_mac_address: "",
  dst_address: "",
  dst_firewallgroup_ids: [],
  icmp_typename: "",
  ipsec: "",
  logging: false,
  state_established: false,
  state_invalid: false,
  state_new: false,
  state_related: false,
};
console.log("POST payload fields: " + Object.keys(testPayload).join(", "));

const postResult = await apiCall("POST", "/rest/firewallrule", session, testPayload);
console.log(`HTTP ${postResult.status}`);
console.log(`rc:  ${postResult.data?.meta?.rc}`);
console.log(`msg: ${postResult.data?.meta?.msg ?? "(none)"}`);

let createdId = null;
if (postResult.ok && postResult.data?.meta?.rc === "ok") {
  const created = postResult.data?.data?.[0];
  createdId = created?._id;
  console.log("RESULT: ACCEPTED. New _id: " + createdId);
  printJSON("Created object -- full response (note server-added fields)", created);
  const serverAdded = Object.keys(created ?? {}).filter((k) => !(k in testPayload));
  console.log("\nServer-added fields not in POST payload: " + serverAdded.join(", "));
} else {
  console.log("RESULT: REJECTED");
  printJSON("Error detail", postResult.data);
}

// STEP 5 -- DELETE the test rule
if (createdId) {
  sep("STEP 5 -- DELETE /rest/firewallrule/" + createdId);
  const deleteResult = await apiCall(
    "DELETE",
    `/rest/firewallrule/${createdId}`,
    session
  );
  console.log(`HTTP ${deleteResult.status}`);
  console.log(`rc:  ${deleteResult.data?.meta?.rc}`);
  console.log(`msg: ${deleteResult.data?.meta?.msg ?? "(none)"}`);
  if (deleteResult.ok) {
    console.log("RESULT: ACCEPTED -- test rule removed");
  } else {
    console.log("RESULT: REJECTED");
    printJSON("Error detail", deleteResult.data);
  }
} else {
  sep("STEP 5 -- DELETE SKIPPED (POST failed, nothing to clean up)");
}

// SUMMARY
sep("SUMMARY");
console.log(`GET    /rest/firewallrule:        HTTP ${getResult.status}  rc=${getResult.data?.meta?.rc}  (${rules.length} rules)`);
console.log(`PUT    full payload:              HTTP ${putFullResult.status}  rc=${putFullResult.data?.meta?.rc}`);
console.log(`PUT    stripped payload:          HTTP ${putStrippedResult.status}  rc=${putStrippedResult.data?.meta?.rc}`);
console.log(`POST   create:                    HTTP ${postResult.status}  rc=${postResult.data?.meta?.rc}`);
console.log(`DELETE cleanup:                   ${createdId ? "executed" : "skipped"}`);
console.log("\nDone. Review output above and update Technical/API.md.");
