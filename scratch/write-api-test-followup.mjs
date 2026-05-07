/**
 * THROWAWAY -- Write API Research: Follow-up tests
 *
 * 1. /rest/networkconf  POST with LAN (corporate) network, not WAN
 * 2. /rest/setting      Try key-based URL: PUT /rest/setting/:key
 *                       Also try the "set" API path: PUT /set/setting/:key
 *                       Print ALL setting objects briefly
 * 3. /rest/routing      POST minimal static route from scratch
 * 4. /rest/portconf     POST minimal port profile from scratch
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
  console.log("\n" + "=".repeat(64));
  console.log("  " + label);
  console.log("=".repeat(64));
}
function mini(label) { console.log("\n  -- " + label); }
function printJSON(label, obj) {
  console.log("\n  [" + label + "]");
  console.log(
    JSON.stringify(obj, null, 2).split("\n").map((l) => "  " + l).join("\n")
  );
}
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
  let data; try { data = await res.json(); } catch (_) { data = null; }
  return { status: res.status, ok: res.ok, data };
}
// Also need to hit URLs outside /api/s/default prefix for setting
async function rawCall(method, path, session, body) {
  const url = `${HOST}/proxy/network${path}`;
  const headers = { Cookie: session.cookie, "Content-Type": "application/json" };
  if (session.csrfToken) headers["X-CSRF-Token"] = session.csrfToken;
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  let data; try { data = await res.json(); } catch (_) { data = null; }
  return { status: res.status, ok: res.ok, data };
}

const session = await login();
console.log("Authenticated OK");
const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"];

// =============================================================================
// 1. /rest/networkconf  POST with LAN corporate network
// =============================================================================
sep("1. /rest/networkconf POST -- LAN corporate network");

const netGet = await apiCall("GET", "/rest/networkconf", session);
const networks = netGet.data?.data ?? [];
console.log("  All networks:");
for (const n of networks) {
  console.log(`    purpose=${n.purpose}  name="${n.name}"  _id=${n._id}  attr_no_delete=${n.attr_no_delete ?? false}`);
}

// Pick a LAN (corporate/vlan) network to clone -- NOT a WAN network
const lanNet = networks.find((n) => n.purpose === "corporate" || n.purpose === "vlan");
if (!lanNet) {
  console.log("  No LAN network found to clone. Will try POST from scratch.");
}

const baseNet = lanNet ?? networks.find((n) => n.purpose !== "wan") ?? networks[0];
if (baseNet) {
  printJSON("Base network for POST test (" + baseNet.purpose + ")", baseNet);

  const postPayload = Object.fromEntries(
    Object.entries(baseNet).filter(([k]) => !STRIP.includes(k))
  );
  postPayload.name = "RUNSTATE-TEST-NET";
  if ("vlan" in postPayload) postPayload.vlan = 253;
  if ("ip_subnet" in postPayload) postPayload.ip_subnet = "192.168.253.0/24";
  if ("dhcpd_enabled" in postPayload) postPayload.dhcpd_enabled = false;
  if ("dhcpdv6_enabled" in postPayload) postPayload.dhcpdv6_enabled = false;
  if ("ipv6_enabled" in postPayload) postPayload.ipv6_enabled = false;

  mini("POST /rest/networkconf (stripped, purpose=" + (postPayload.purpose ?? "?") + ")");
  console.log("  Payload name=" + postPayload.name + "  purpose=" + postPayload.purpose);
  const postNet = await apiCall("POST", "/rest/networkconf", session, postPayload);
  console.log(`  HTTP ${postNet.status}  rc=${postNet.data?.meta?.rc}  msg=${postNet.data?.meta?.msg ?? "(none)"}`);

  let createdNetId = null;
  if (postNet.ok) {
    createdNetId = postNet.data?.data?.[0]?._id;
    console.log("  ACCEPTED. _id=" + createdNetId);
    const serverAdded = Object.keys(postNet.data?.data?.[0] ?? {}).filter((k) => !(k in postPayload));
    console.log("  Server-added fields: " + serverAdded.join(", "));
  } else {
    printJSON("Error", postNet.data);
  }

  if (createdNetId) {
    mini("DELETE /rest/networkconf/" + createdNetId);
    const delNet = await apiCall("DELETE", "/rest/networkconf/" + createdNetId, session);
    console.log(`  HTTP ${delNet.status}  rc=${delNet.data?.meta?.rc}`);
  }
}

// =============================================================================
// 2. /rest/setting  -- try different URL and payload patterns
// =============================================================================
sep("2. /rest/setting -- URL pattern investigation");

const settingGet = await apiCall("GET", "/rest/setting", session);
const settings = settingGet.data?.data ?? [];

// Print each setting key + fields briefly
console.log("  All setting objects:");
for (const s of settings) {
  console.log(`    key=${s.key}  _id=${s._id}  fields=${Object.keys(s).join(",")} `);
}

// Pick a safe, simple setting to test with: "ntp" or "mgmt" or "connectivity"
const safeKey = ["ntp", "mgmt", "connectivity"].find((k) => settings.some((s) => s.key === k));
const safeSetting = settings.find((s) => s.key === safeKey) ?? settings.find((s) => s.key === "super_identity");
printJSON("Test setting (" + safeSetting?.key + ")", safeSetting);

const strippedSetting = Object.fromEntries(
  Object.entries(safeSetting ?? {}).filter(([k]) => !STRIP.includes(k))
);
const settingId = safeSetting?._id;
const settingKey = safeSetting?.key;

// A: ID-based PUT /rest/setting/:id  (already tested, failed with Invalid)
mini("A: PUT /rest/setting/:id  (id-based, already known to fail on connectivity)");
const putA = await apiCall("PUT", `/rest/setting/${settingId}`, session, strippedSetting);
console.log(`  HTTP ${putA.status}  rc=${putA.data?.meta?.rc}  msg=${putA.data?.meta?.msg ?? "(none)"}`);

// B: Key-based PUT /rest/setting/:key
mini("B: PUT /rest/setting/:key  (key-based)");
const putB = await apiCall("PUT", `/rest/setting/${settingKey}`, session, strippedSetting);
console.log(`  HTTP ${putB.status}  rc=${putB.data?.meta?.rc}  msg=${putB.data?.meta?.msg ?? "(none)"}`);
if (!putB.ok) printJSON("Error", putB.data);

// C: Using the /set/ path: PUT /set/setting/:key  (undocumented UniFi pattern)
mini("C: PUT /set/setting/:key  (using /set/ prefix path)");
const putC = await rawCall("PUT", `/api/s/${SITE}/set/setting/${settingKey}`, session, strippedSetting);
console.log(`  HTTP ${putC.status}  rc=${putC.data?.meta?.rc}  msg=${putC.data?.meta?.msg ?? "(none)"}`);
if (!putC.ok) printJSON("Error", putC.data);

// D: Try a different setting key -- "ntp" which is simpler
const ntpSetting = settings.find((s) => s.key === "ntp");
if (ntpSetting && ntpSetting.key !== settingKey) {
  printJSON("NTP setting", ntpSetting);
  const ntpStripped = Object.fromEntries(Object.entries(ntpSetting).filter(([k]) => !STRIP.includes(k)));
  mini("D: PUT /rest/setting/:id on ntp setting");
  const putD = await apiCall("PUT", `/rest/setting/${ntpSetting._id}`, session, ntpStripped);
  console.log(`  HTTP ${putD.status}  rc=${putD.data?.meta?.rc}  msg=${putD.data?.meta?.msg ?? "(none)"}`);
  if (!putD.ok) printJSON("Error", putD.data);

  mini("E: PUT /rest/setting/:key on ntp setting");
  const putE = await apiCall("PUT", `/rest/setting/${ntpSetting.key}`, session, ntpStripped);
  console.log(`  HTTP ${putE.status}  rc=${putE.data?.meta?.rc}  msg=${putE.data?.meta?.msg ?? "(none)"}`);
  if (!putE.ok) printJSON("Error", putE.data);
}

// =============================================================================
// 3. /rest/routing  POST from scratch (minimal static route)
// =============================================================================
sep("3. /rest/routing -- POST from scratch");

// Minimal static route payload
const routePayload = {
  name: "RUNSTATE-TEST-ROUTE",
  enabled: false,
  type: "static",
  static_route_network: "10.253.0.0/24",
  static_route_distance: 1,
  static_route_type: "interface",
  static_route_interface: "wan",
};
console.log("  Payload: " + JSON.stringify(routePayload));
const postRoute = await apiCall("POST", "/rest/routing", session, routePayload);
console.log(`  HTTP ${postRoute.status}  rc=${postRoute.data?.meta?.rc}  msg=${postRoute.data?.meta?.msg ?? "(none)"}`);
if (!postRoute.ok) {
  printJSON("Error", postRoute.data);
  // Try a next-hop route
  mini("Retry with nexthop-type route");
  const routePayload2 = {
    name: "RUNSTATE-TEST-ROUTE-2",
    enabled: false,
    type: "static",
    static_route_network: "10.253.0.0/24",
    static_route_distance: 1,
    static_route_type: "nexthop-route",
    static_route_nexthop: "192.168.0.1",
  };
  console.log("  Payload: " + JSON.stringify(routePayload2));
  const postRoute2 = await apiCall("POST", "/rest/routing", session, routePayload2);
  console.log(`  HTTP ${postRoute2.status}  rc=${postRoute2.data?.meta?.rc}  msg=${postRoute2.data?.meta?.msg ?? "(none)"}`);
  if (!postRoute2.ok) printJSON("Error", postRoute2.data);
  else {
    const rid = postRoute2.data?.data?.[0]?._id;
    console.log("  ACCEPTED. _id=" + rid);
    printJSON("Created route", postRoute2.data?.data?.[0]);
    if (rid) {
      const delR = await apiCall("DELETE", "/rest/routing/" + rid, session);
      console.log(`  DELETE: HTTP ${delR.status}  rc=${delR.data?.meta?.rc}`);
    }
  }
} else {
  const rid = postRoute.data?.data?.[0]?._id;
  console.log("  ACCEPTED. _id=" + rid);
  printJSON("Created route", postRoute.data?.data?.[0]);
  if (rid) {
    const delR = await apiCall("DELETE", "/rest/routing/" + rid, session);
    console.log(`  DELETE: HTTP ${delR.status}  rc=${delR.data?.meta?.rc}`);
  }
}

// =============================================================================
// 4. /rest/portconf  POST from scratch (minimal port profile)
// =============================================================================
sep("4. /rest/portconf -- POST from scratch");

// Minimal port profile (switch port profile)
const portPayload = {
  name: "RUNSTATE-TEST-PORT",
  attr_no_edit: false,
  isolation: false,
  egress_rate_limit_kbps_enabled: false,
  storm_ctrl_bcast_enabled: false,
  storm_ctrl_mcast_enabled: false,
  storm_ctrl_ucast_enabled: false,
  speed: "auto",
  full_duplex: false,
  op_mode: "switch",
  poe_mode: "off",
  stormctrl_ucast_enabled: false,
  stormctrl_mcast_enabled: false,
  stormctrl_bcast_enabled: false,
  lldpmed_enabled: true,
  forward: "customize",
  native_networkconf_id: "",
  voice_networkconf_id: "",
  dot1x_ctrl: "force_authorized",
  dot1x_idle_timeout: 300,
  tagged_vlan_mgmt: "auto",
  exclusion_networkconf_ids: [],
  tagged_networkconf_ids: [],
  autoneg: true,
};
console.log("  Posting minimal port profile...");
const postPort = await apiCall("POST", "/rest/portconf", session, portPayload);
console.log(`  HTTP ${postPort.status}  rc=${postPort.data?.meta?.rc}  msg=${postPort.data?.meta?.msg ?? "(none)"}`);
if (!postPort.ok) {
  printJSON("Error", postPort.data);
} else {
  const pid = postPort.data?.data?.[0]?._id;
  console.log("  ACCEPTED. _id=" + pid);
  const created = postPort.data?.data?.[0];
  printJSON("Created port profile", created);
  const serverAdded = Object.keys(created ?? {}).filter((k) => !(k in portPayload));
  console.log("  Server-added fields: " + serverAdded.join(", "));
  if (pid) {
    const delP = await apiCall("DELETE", "/rest/portconf/" + pid, session);
    console.log(`  DELETE: HTTP ${delP.status}  rc=${delP.data?.meta?.rc}`);
  }
}
