/**
 * THROWAWAY -- /rest/networkconf POST round 2
 * Clone a VLAN-enabled corporate network (INFRA-10 or similar).
 * Strip _id, site_id, attr_hidden_id, attr_no_delete.
 * Use a unique VLAN ID (253) and unique IP subnet.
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
  const res = await fetch(`${HOST}/api/auth/login`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({username:USERNAME,password:PASSWORD}) });
  return { cookie: res.headers.get("set-cookie")??"", csrfToken: res.headers.get("x-csrf-token")??"" };
}
async function apiCall(method, path, session, body) {
  const url = `${BASE}${path}`;
  const headers = { Cookie: session.cookie, "Content-Type":"application/json" };
  if (session.csrfToken) headers["X-CSRF-Token"] = session.csrfToken;
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  let data; try { data = await res.json(); } catch (_) { data = null; }
  return { status: res.status, ok: res.ok, data };
}
function printJSON(label, obj) {
  console.log("\n[" + label + "]\n" + JSON.stringify(obj, null, 2));
}

const session = await login();
console.log("Authenticated");

const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"];

const getRes = await apiCall("GET", "/rest/networkconf", session);
const networks = getRes.data?.data ?? [];

// Print all networks with key fields
console.log("\nAll networks:");
for (const n of networks) {
  console.log(`  purpose=${n.purpose}  name="${n.name}"  vlan=${n.vlan ?? "none"}  vlan_enabled=${n.vlan_enabled ?? false}  attr_no_delete=${n.attr_no_delete ?? false}`);
}

// Find a VLAN-enabled corporate network (not attr_no_delete, not WAN)
const vlanNet = networks.find((n) =>
  n.purpose === "corporate" &&
  n.vlan_enabled === true &&
  !n.attr_no_delete
);
if (!vlanNet) {
  console.log("\nNo VLAN-enabled deletable corporate network found.");
  process.exit(0);
}

printJSON("Base VLAN network", vlanNet);

// Strip server fields and override for unique values
const payload = Object.fromEntries(Object.entries(vlanNet).filter(([k]) => !STRIP.includes(k)));
payload.name = "RUNSTATE-TEST-VLAN-253";
payload.vlan = 253;
payload.ip_subnet = "192.168.253.1/24";
if ("dhcpd_start" in payload) payload.dhcpd_start = "192.168.253.6";
if ("dhcpd_stop" in payload) payload.dhcpd_stop = "192.168.253.254";
payload.dhcpd_enabled = false;
payload.ipv6_enabled = false;

console.log("\nPOST payload fields: " + Object.keys(payload).join(", "));
console.log("VLAN: " + payload.vlan + "  IP: " + payload.ip_subnet);

const postRes = await apiCall("POST", "/rest/networkconf", session, payload);
console.log(`\nHTTP ${postRes.status}  rc=${postRes.data?.meta?.rc}  msg=${postRes.data?.meta?.msg ?? "(none)"}`);

let createdId = null;
if (postRes.ok) {
  const created = postRes.data?.data?.[0];
  createdId = created?._id;
  console.log("ACCEPTED. _id=" + createdId);
  const serverAdded = Object.keys(created ?? {}).filter((k) => !(k in payload));
  console.log("Server-added fields: " + serverAdded.join(", "));
  printJSON("Created network", created);
} else {
  printJSON("Error", postRes.data);
}

// Cleanup
if (createdId) {
  const del = await apiCall("DELETE", "/rest/networkconf/" + createdId, session);
  console.log(`\nDELETE HTTP ${del.status}  rc=${del.data?.meta?.rc}  msg=${del.data?.meta?.msg ?? "(none)"}`);
}
