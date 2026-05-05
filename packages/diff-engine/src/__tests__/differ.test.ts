import { describe, it, expect } from "vitest";
import { diffPollResults } from "../differ.js";
import type { PollResult } from "@unifi-config-guard/connector";

function makePollResult(
  endpoints: Record<string, unknown[]>,
  polledAt = "2026-05-06T10:00:00Z"
): PollResult {
  const result: PollResult = {
    host: "https://192.168.0.1",
    site: "default",
    polledAt,
    endpoints: {},
  };
  for (const [endpoint, data] of Object.entries(endpoints)) {
    result.endpoints[endpoint] = { endpoint, data, fetchedAt: polledAt };
  }
  return result;
}

const FIREWALL_RULE = {
  _id: "rule-1",
  name: "Block IOT to LAN",
  action: "drop",
  enabled: true,
};

describe("diffPollResults — no changes", () => {
  it("returns hasChanges=false when polls are identical", () => {
    const poll = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE] });
    const result = diffPollResults(poll, poll);
    expect(result.hasChanges).toBe(false);
    expect(result.endpointDiffs).toHaveLength(0);
  });

  it("returns correct host, site, and timestamps", () => {
    const prev = makePollResult({}, "2026-05-06T10:00:00Z");
    const curr = makePollResult({}, "2026-05-06T10:15:00Z");
    const result = diffPollResults(prev, curr);
    expect(result.host).toBe("https://192.168.0.1");
    expect(result.site).toBe("default");
    expect(result.previousPolledAt).toBe("2026-05-06T10:00:00Z");
    expect(result.currentPolledAt).toBe("2026-05-06T10:15:00Z");
  });
});

describe("diffPollResults — added objects", () => {
  it("detects a new object added to an endpoint", () => {
    const prev = makePollResult({ "/rest/firewallrule": [] });
    const curr = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE] });
    const result = diffPollResults(prev, curr);

    expect(result.hasChanges).toBe(true);
    expect(result.endpointDiffs).toHaveLength(1);
    const diff = result.endpointDiffs[0]!;
    expect(diff.endpoint).toBe("/rest/firewallrule");
    expect(diff.changes).toHaveLength(1);
    const change = diff.changes[0]!;
    expect(change.type).toBe("added");
    expect(change.objectId).toBe("rule-1");
    expect(change.objectName).toBe("Block IOT to LAN");
    expect(change.before).toBeNull();
    expect(change.after).toEqual(FIREWALL_RULE);
  });

  it("detects multiple new objects", () => {
    const rule2 = { _id: "rule-2", name: "Allow LAN", action: "accept", enabled: true };
    const prev = makePollResult({ "/rest/firewallrule": [] });
    const curr = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE, rule2] });
    const result = diffPollResults(prev, curr);

    expect(result.endpointDiffs[0]!.changes).toHaveLength(2);
    expect(result.endpointDiffs[0]!.changes.every((c) => c.type === "added")).toBe(true);
  });
});

describe("diffPollResults — deleted objects", () => {
  it("detects an object removed from an endpoint", () => {
    const prev = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE] });
    const curr = makePollResult({ "/rest/firewallrule": [] });
    const result = diffPollResults(prev, curr);

    expect(result.hasChanges).toBe(true);
    const change = result.endpointDiffs[0]!.changes[0]!;
    expect(change.type).toBe("deleted");
    expect(change.objectId).toBe("rule-1");
    expect(change.objectName).toBe("Block IOT to LAN");
    expect(change.before).toEqual(FIREWALL_RULE);
    expect(change.after).toBeNull();
  });
});

describe("diffPollResults — modified objects", () => {
  it("detects a field change on an existing object", () => {
    const modified = { ...FIREWALL_RULE, action: "accept" };
    const prev = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE] });
    const curr = makePollResult({ "/rest/firewallrule": [modified] });
    const result = diffPollResults(prev, curr);

    expect(result.hasChanges).toBe(true);
    const change = result.endpointDiffs[0]!.changes[0]!;
    expect(change.type).toBe("modified");
    expect(change.objectId).toBe("rule-1");
    expect(change.objectName).toBe("Block IOT to LAN");
    expect(change.changedFields).toEqual(["action"]);
    expect(change.beforeValues).toEqual({ action: "drop" });
    expect(change.afterValues).toEqual({ action: "accept" });
  });

  it("reports multiple changed fields", () => {
    const modified = { ...FIREWALL_RULE, action: "accept", enabled: false };
    const prev = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE] });
    const curr = makePollResult({ "/rest/firewallrule": [modified] });
    const result = diffPollResults(prev, curr);

    const change = result.endpointDiffs[0]!.changes[0]!;
    expect(change.changedFields.sort()).toEqual(["action", "enabled"]);
    expect(change.beforeValues).toEqual({ action: "drop", enabled: true });
    expect(change.afterValues).toEqual({ action: "accept", enabled: false });
  });

  it("ignores objects with unchanged content", () => {
    const rule2 = { _id: "rule-2", name: "Allow", action: "accept", enabled: true };
    const modified = { ...FIREWALL_RULE, enabled: false };
    const prev = makePollResult({ "/rest/firewallrule": [FIREWALL_RULE, rule2] });
    const curr = makePollResult({ "/rest/firewallrule": [modified, rule2] });
    const result = diffPollResults(prev, curr);

    expect(result.endpointDiffs[0]!.changes).toHaveLength(1);
    expect(result.endpointDiffs[0]!.changes[0]!.objectId).toBe("rule-1");
  });
});

describe("diffPollResults — name extraction", () => {
  it("uses 'key' field when 'name' is absent (settings endpoint)", () => {
    const setting = { _id: "s-1", key: "super_identity", site_name: "Home" };
    const modified = { ...setting, site_name: "Office" };
    const prev = makePollResult({ "/rest/setting": [setting] });
    const curr = makePollResult({ "/rest/setting": [modified] });
    const result = diffPollResults(prev, curr);

    expect(result.endpointDiffs[0]!.changes[0]!.objectName).toBe("super_identity");
  });

  it("uses 'mac' field as fallback (device endpoint)", () => {
    const device = { _id: "d-1", mac: "aa:bb:cc:dd:ee:ff", uptime: 100 };
    const modified = { ...device, uptime: 200 };
    const prev = makePollResult({ "/stat/device": [device] });
    const curr = makePollResult({ "/stat/device": [modified] });
    const result = diffPollResults(prev, curr);

    expect(result.endpointDiffs[0]!.changes[0]!.objectName).toBe("aa:bb:cc:dd:ee:ff");
  });
});

describe("diffPollResults — multiple endpoints", () => {
  it("diffs changes across multiple endpoints independently", () => {
    const ssid = { _id: "ssid-1", name: "Guest WiFi", enabled: true };
    const ssidModified = { ...ssid, enabled: false };
    const vlan = { _id: "vlan-1", name: "IOT", vlan: 30 };

    const prev = makePollResult({
      "/rest/wlanconf": [ssid],
      "/rest/networkconf": [vlan],
    });
    const curr = makePollResult({
      "/rest/wlanconf": [ssidModified],
      "/rest/networkconf": [vlan],
    });
    const result = diffPollResults(prev, curr);

    expect(result.hasChanges).toBe(true);
    expect(result.endpointDiffs).toHaveLength(1);
    expect(result.endpointDiffs[0]!.endpoint).toBe("/rest/wlanconf");
  });
});

describe("diffPollResults — edge cases", () => {
  it("handles objects without _id gracefully (skips them)", () => {
    const noId = { name: "Orphan", action: "drop" };
    const prev = makePollResult({ "/rest/firewallrule": [noId] });
    const curr = makePollResult({ "/rest/firewallrule": [noId] });
    const result = diffPollResults(prev, curr);
    expect(result.hasChanges).toBe(false);
  });

  it("handles empty previous and current polls", () => {
    const prev = makePollResult({});
    const curr = makePollResult({});
    const result = diffPollResults(prev, curr);
    expect(result.hasChanges).toBe(false);
  });
});
