/**
 * THROWAWAY -- Write API Research: POST deep-dive
 * Round 2: test POST using a real rule as the payload base (the actual restore scenario).
 * Also tests DELETE on the created rule.
 * Run: node scratch/write-api-test-post.mjs  (from repo root)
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
  if (!res.ok) throw new Error(`Login failed: HTTP ${res.status}`);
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

// ---------------------------------------------------------------------------

const session = await login();
console.log("Authenticated OK");

// GET existing rules
const getResult = await apiCall("GET", "/rest/firewallrule", session);
const rules = getResult.data?.data ?? [];
console.log(`Fetched ${rules.length} rules`);

// Print all rules to show which rulesets exist
sep("All rules -- name, ruleset, _id");
for (const r of rules) {
  console.log(`  [${r.ruleset}] rule_index=${r.rule_index}  name="${r.name}"  _id=${r._id}`);
}

// Pick a non-critical rule to base our test on (pick last one, highest index)
const baseRule = rules[rules.length - 1];
printJSON("Base rule for POST test", baseRule);

// ---------------------------------------------------------------------------
// TEST A: POST with _id stripped, site_id stripped (pure restore scenario)
// This simulates: "here is a rule from a snapshot, recreate it"
sep("TEST A -- POST with _id + site_id stripped (restore scenario)");
const payloadA = Object.fromEntries(
  Object.entries(baseRule).filter(([k]) => !["_id", "site_id"].includes(k))
);
payloadA.name = "RUNSTATE-TEST-A";
payloadA.rule_index = 32001;
payloadA.enabled = false;
console.log("Payload fields: " + Object.keys(payloadA).join(", "));

const postA = await apiCall("POST", "/rest/firewallrule", session, payloadA);
console.log(`HTTP ${postA.status}  rc=${postA.data?.meta?.rc}  msg=${postA.data?.meta?.msg ?? "(none)"}`);
let idA = null;
if (postA.ok) {
  idA = postA.data?.data?.[0]?._id;
  console.log("RESULT: ACCEPTED. _id=" + idA);
  printJSON("Created object", postA.data?.data?.[0]);
  const serverAdded = Object.keys(postA.data?.data?.[0] ?? {}).filter((k) => !(k in payloadA));
  console.log("Server-added fields: " + serverAdded.join(", "));
} else {
  console.log("RESULT: REJECTED");
  printJSON("Error", postA.data);
}

// ---------------------------------------------------------------------------
// TEST B: POST with ALL fields including _id (does UniFi honour or ignore the _id?)
sep("TEST B -- POST with _id included (does UniFi reuse or ignore it?)");
const payloadB = { ...baseRule, name: "RUNSTATE-TEST-B", rule_index: 32002, enabled: false };
const postB = await apiCall("POST", "/rest/firewallrule", session, payloadB);
console.log(`HTTP ${postB.status}  rc=${postB.data?.meta?.rc}  msg=${postB.data?.meta?.msg ?? "(none)"}`);
let idB = null;
if (postB.ok) {
  idB = postB.data?.data?.[0]?._id;
  const sameId = idB === baseRule._id;
  console.log("RESULT: ACCEPTED. New _id=" + idB + (sameId ? "  (SAME as payload _id!)" : "  (new ID generated, payload _id ignored)"));
} else {
  console.log("RESULT: REJECTED");
  printJSON("Error", postB.data);
}

// ---------------------------------------------------------------------------
// TEST C: POST with only minimal required fields (what is actually required?)
sep("TEST C -- POST with minimal fields (discovery)");
const minimalFields = ["name", "action", "ruleset", "rule_index", "enabled", "protocol"];
const payloadC = {};
for (const f of minimalFields) {
  payloadC[f] = baseRule[f] !== undefined ? baseRule[f] : "";
}
payloadC.name = "RUNSTATE-TEST-C";
payloadC.rule_index = 32003;
payloadC.enabled = false;
console.log("Payload: " + JSON.stringify(payloadC));
const postC = await apiCall("POST", "/rest/firewallrule", session, payloadC);
console.log(`HTTP ${postC.status}  rc=${postC.data?.meta?.rc}  msg=${postC.data?.meta?.msg ?? "(none)"}`);
let idC = null;
if (postC.ok) {
  idC = postC.data?.data?.[0]?._id;
  console.log("RESULT: ACCEPTED. _id=" + idC);
  printJSON("Created object", postC.data?.data?.[0]);
} else {
  console.log("RESULT: REJECTED");
  printJSON("Error", postC.data);
}

// ---------------------------------------------------------------------------
// Cleanup all created rules
sep("CLEANUP -- DELETE all test rules");
for (const [label, id] of [["A", idA], ["B", idB], ["C", idC]]) {
  if (!id) { console.log(`Test ${label}: not created, skip`); continue; }
  const del = await apiCall("DELETE", `/rest/firewallrule/${id}`, session);
  console.log(`Test ${label} DELETE ${id}: HTTP ${del.status}  rc=${del.data?.meta?.rc}`);
}

// ---------------------------------------------------------------------------
sep("SUMMARY");
console.log(`Test A (stripped _id+site_id):  HTTP ${postA.status}  rc=${postA.data?.meta?.rc}`);
console.log(`Test B (full payload with _id): HTTP ${postB.status}  rc=${postB.data?.meta?.rc}`);
console.log(`Test C (minimal fields):        HTTP ${postC.status}  rc=${postC.data?.meta?.rc}`);
