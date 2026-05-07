/**
 * THROWAWAY -- Write API Research: All remaining Phase 1 endpoints
 * Tests PUT, POST, DELETE for:
 *   /rest/firewallgroup
 *   /rest/networkconf
 *   /rest/wlanconf
 *   /rest/routing
 *   /rest/portconf
 *   /rest/setting  (special case -- not a list endpoint)
 *
 * Strategy per endpoint:
 *   1. GET all objects, print field structure of first object
 *   2. PUT with full payload on first object (no-op: same values back)
 *   3. PUT with stripped payload (_id + site_id removed)
 *   4. POST a clone (name suffixed "-TEST", disabled/safe values) -- strip _id + site_id
 *   5. DELETE the clone
 *   6. Document which fields are server-generated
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

// ---------------------------------------------------------------------------

function sep(label) {
  console.log("\n" + "=".repeat(64));
  console.log("  " + label);
  console.log("=".repeat(64));
}
function mini(label) {
  console.log("\n  -- " + label);
}
function printJSON(label, obj) {
  console.log("\n  [" + label + "]");
  console.log(
    JSON.stringify(obj, null, 2)
      .split("\n")
      .map((l) => "  " + l)
      .join("\n")
  );
}

async function login() {
  const res = await fetch(`${HOST}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  if (!res.ok) throw new Error("Login failed: HTTP " + res.status);
  return {
    cookie: res.headers.get("set-cookie") ?? "",
    csrfToken: res.headers.get("x-csrf-token") ?? "",
  };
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
console.log("Authenticated OK");

// ---------------------------------------------------------------------------
// Generic endpoint tester
// ---------------------------------------------------------------------------

async function testEndpoint(endpoint, opts = {}) {
  const {
    // Override the POST payload builder if the default clone approach won't work
    buildPostPayload = null,
    // Field(s) to change for the POST to make it distinguishable (besides name)
    postOverrides = {},
    // Skip POST if the endpoint doesn't support object creation
    skipPost = false,
    // Skip DELETE (if POST was skipped)
    skipDelete = false,
    // Field to use as "name" for display
    nameField = "name",
    // Extra fields to strip beyond _id + site_id
    extraStripFields = [],
  } = opts;

  sep("ENDPOINT: " + endpoint);

  // -- GET
  mini("GET " + endpoint);
  const getRes = await apiCall("GET", endpoint, session);
  console.log(
    "  HTTP " + getRes.status + "  rc=" + getRes.data?.meta?.rc +
    "  count=" + (getRes.data?.data?.length ?? "?")
  );
  if (!getRes.ok) {
    printJSON("Error", getRes.data);
    return;
  }

  const objects = getRes.data?.data ?? [];
  if (objects.length === 0) {
    console.log("  No objects returned -- skipping write tests");
    return;
  }

  const base = objects[0];
  const allFields = Object.keys(base);
  console.log("  Fields: " + allFields.join(", "));
  const serverFields = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"].filter(
    (f) => f in base
  );
  console.log("  Server-generated fields present: " + serverFields.join(", "));
  printJSON("Sample object (" + (base[nameField] ?? base._id) + ")", base);

  // -- PUT with full payload (no-op: same values)
  mini("PUT full payload (no-op)");
  const putFullRes = await apiCall("PUT", endpoint + "/" + base._id, session, base);
  console.log(
    "  HTTP " + putFullRes.status + "  rc=" + putFullRes.data?.meta?.rc +
    "  msg=" + (putFullRes.data?.meta?.msg ?? "(none)")
  );
  if (!putFullRes.ok) printJSON("Error", putFullRes.data);

  // -- PUT with stripped payload
  const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit", ...extraStripFields];
  const stripped = Object.fromEntries(
    Object.entries(base).filter(([k]) => !STRIP.includes(k))
  );
  mini("PUT stripped payload (_id + site_id removed)");
  const putStripRes = await apiCall("PUT", endpoint + "/" + base._id, session, stripped);
  console.log(
    "  HTTP " + putStripRes.status + "  rc=" + putStripRes.data?.meta?.rc +
    "  msg=" + (putStripRes.data?.meta?.msg ?? "(none)")
  );
  if (!putStripRes.ok) printJSON("Error", putStripRes.data);

  if (skipPost) {
    console.log("\n  [POST skipped per options]");
    return;
  }

  // -- POST: create a clone
  let postPayload;
  if (buildPostPayload) {
    postPayload = buildPostPayload(base, objects);
  } else {
    postPayload = Object.fromEntries(
      Object.entries(base).filter(([k]) => !STRIP.includes(k))
    );
    postPayload[nameField] = (base[nameField] ?? "UNNAMED") + "-RUNSTATE-TEST";
    Object.assign(postPayload, postOverrides);
  }

  mini("POST (create clone)");
  console.log("  Payload fields: " + Object.keys(postPayload).join(", "));
  const postRes = await apiCall("POST", endpoint, session, postPayload);
  console.log(
    "  HTTP " + postRes.status + "  rc=" + postRes.data?.meta?.rc +
    "  msg=" + (postRes.data?.meta?.msg ?? "(none)")
  );

  let createdId = null;
  if (postRes.ok) {
    const created = postRes.data?.data?.[0];
    createdId = created?._id;
    console.log("  ACCEPTED. _id=" + createdId);
    const serverAdded = Object.keys(created ?? {}).filter((k) => !(k in postPayload));
    console.log("  Server-added fields: " + (serverAdded.join(", ") || "(none)"));
  } else {
    printJSON("Error", postRes.data);
  }

  if (skipDelete || !createdId) {
    if (!createdId) console.log("  [DELETE skipped -- POST failed]");
    return;
  }

  // -- DELETE
  mini("DELETE created object (" + createdId + ")");
  const delRes = await apiCall("DELETE", endpoint + "/" + createdId, session);
  console.log(
    "  HTTP " + delRes.status + "  rc=" + delRes.data?.meta?.rc +
    "  msg=" + (delRes.data?.meta?.msg ?? "(none)")
  );
  if (!delRes.ok) printJSON("Error", delRes.data);
  else console.log("  ACCEPTED -- test object cleaned up");
}

// ---------------------------------------------------------------------------
// /rest/firewallgroup
// ---------------------------------------------------------------------------

await testEndpoint("/rest/firewallgroup", {
  postOverrides: { group_type: "address-group", group_members: [] },
});

// ---------------------------------------------------------------------------
// /rest/networkconf
// ---------------------------------------------------------------------------

await testEndpoint("/rest/networkconf", {
  // Network objects can be complex; clone the first with a safe name suffix
  // Set purpose to "corporate" to avoid creating an active VLAN segment
  buildPostPayload: (base) => {
    const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"];
    const p = Object.fromEntries(Object.entries(base).filter(([k]) => !STRIP.includes(k)));
    p.name = (base.name ?? "net") + "-RUNSTATE-TEST";
    // Use a VLAN ID unlikely to conflict; 0 = untagged, keep original or use 999
    if ("vlan" in p) p.vlan = 999;
    if ("ip_subnet" in p) p.ip_subnet = "192.168.253.0/24";
    if ("dhcpd_enabled" in p) p.dhcpd_enabled = false;
    return p;
  },
});

// ---------------------------------------------------------------------------
// /rest/wlanconf
// ---------------------------------------------------------------------------

await testEndpoint("/rest/wlanconf", {
  buildPostPayload: (base) => {
    const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"];
    const p = Object.fromEntries(Object.entries(base).filter(([k]) => !STRIP.includes(k)));
    p.name = "RUNSTATE-TEST-SSID";
    p.enabled = false;
    // Use a different passphrase so it doesn't actually matter
    if ("x_passphrase" in p) p.x_passphrase = "runstate-test-do-not-use";
    return p;
  },
});

// ---------------------------------------------------------------------------
// /rest/routing
// ---------------------------------------------------------------------------

await testEndpoint("/rest/routing", {
  buildPostPayload: (base) => {
    const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"];
    const p = Object.fromEntries(Object.entries(base).filter(([k]) => !STRIP.includes(k)));
    p.name = (base.name ?? "route") + "-RUNSTATE-TEST";
    p.enabled = false;
    return p;
  },
});

// ---------------------------------------------------------------------------
// /rest/portconf
// ---------------------------------------------------------------------------

await testEndpoint("/rest/portconf", {
  buildPostPayload: (base) => {
    const STRIP = ["_id", "site_id", "__v", "attr_hidden_id", "attr_no_delete", "attr_no_edit"];
    const p = Object.fromEntries(Object.entries(base).filter(([k]) => !STRIP.includes(k)));
    p.name = (base.name ?? "port") + "-RUNSTATE-TEST";
    return p;
  },
});

// ---------------------------------------------------------------------------
// /rest/setting  -- special case: not a list of user objects
// ---------------------------------------------------------------------------

sep("ENDPOINT: /rest/setting  (SPECIAL -- not a list endpoint)");

mini("GET /rest/setting");
const settingGet = await apiCall("GET", "/rest/setting", session);
console.log(
  "  HTTP " + settingGet.status + "  rc=" + settingGet.data?.meta?.rc +
  "  count=" + (settingGet.data?.data?.length ?? "?")
);
if (settingGet.ok) {
  const settings = settingGet.data?.data ?? [];
  console.log("  Setting keys returned: " + settings.map((s) => s.key).join(", "));

  // Print field structure of the first setting object
  const first = settings[0];
  if (first) {
    printJSON("First setting object (key=" + first.key + ")", first);
    console.log("  Fields: " + Object.keys(first).join(", "));
  }

  // Pick a safe setting to test PUT on: "super_mgmt" or "mgmt" or "connectivity"
  const safeKey = ["connectivity", "mgmt", "super_mgmt", "rsyslogd"].find(
    (k) => settings.some((s) => s.key === k)
  );
  const safeSetting = settings.find((s) => s.key === safeKey) ?? settings[0];
  if (safeSetting) {
    mini("PUT /rest/setting/" + safeSetting._id + " (key=" + safeSetting.key + ") full payload no-op");
    const putFull = await apiCall("PUT", "/rest/setting/" + safeSetting._id, session, safeSetting);
    console.log(
      "  HTTP " + putFull.status + "  rc=" + putFull.data?.meta?.rc +
      "  msg=" + (putFull.data?.meta?.msg ?? "(none)")
    );
    if (!putFull.ok) printJSON("Error", putFull.data);

    const strippedSetting = Object.fromEntries(
      Object.entries(safeSetting).filter(
        ([k]) => !["_id", "site_id", "__v", "attr_hidden_id"].includes(k)
      )
    );
    mini("PUT /rest/setting/" + safeSetting._id + " stripped payload");
    const putStrip = await apiCall("PUT", "/rest/setting/" + safeSetting._id, session, strippedSetting);
    console.log(
      "  HTTP " + putStrip.status + "  rc=" + putStrip.data?.meta?.rc +
      "  msg=" + (putStrip.data?.meta?.msg ?? "(none)")
    );
    if (!putStrip.ok) printJSON("Error", putStrip.data);
  }

  mini("POST /rest/setting -- test if create is possible (expect rejection)");
  const postSetting = await apiCall("POST", "/rest/setting", session, {
    key: "runstate_test",
    site_id: "fake",
  });
  console.log(
    "  HTTP " + postSetting.status + "  rc=" + postSetting.data?.meta?.rc +
    "  msg=" + (postSetting.data?.meta?.msg ?? "(none)") + "  (expected: rejection)"
  );
}

// ---------------------------------------------------------------------------
// SUMMARY
// ---------------------------------------------------------------------------

sep("SUMMARY");
console.log("Review output above.");
console.log("Key questions answered:");
console.log("  1. Which server-generated fields appear in each endpoint?");
console.log("  2. Does PUT work with full / stripped payload?");
console.log("  3. Does POST work? Any constraints beyond _id + site_id stripping?");
console.log("  4. Does DELETE clean up correctly?");
console.log("  5. What is /rest/setting's write model?");
