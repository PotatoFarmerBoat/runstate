import { describe, it, expect } from "vitest";
import { enrichWithSemantics } from "../semantic.js";
import type { DiffResult, EndpointDiff, RawChange } from "../types.js";

function makeChange(overrides: Partial<RawChange> & { type: RawChange["type"] }): RawChange {
  return {
    objectId: "obj-1",
    objectName: "Test Object",
    before: null,
    after: null,
    changedFields: [],
    beforeValues: {},
    afterValues: {},
    ...overrides,
  };
}

function makeDiffResult(endpointDiffs: EndpointDiff[]): DiffResult {
  return {
    host: "https://192.168.0.1",
    site: "default",
    previousPolledAt: "2026-05-06T10:00:00Z",
    currentPolledAt: "2026-05-06T10:15:00Z",
    endpointDiffs,
    hasChanges: endpointDiffs.length > 0,
  };
}

function makeEndpointDiff(endpoint: string, changes: RawChange[]): EndpointDiff {
  return { endpoint, changes };
}

// ── Descriptions ─────────────────────────────────────────────────────────────

describe("enrichWithSemantics — added descriptions", () => {
  it("describes a new firewall rule", () => {
    const change = makeChange({ type: "added", objectName: "Block IOT" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallrule", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toBe(
      "Firewall rule 'Block IOT' added"
    );
  });

  it("describes a new SSID", () => {
    const change = makeChange({ type: "added", objectName: "Guest WiFi" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/wlanconf", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toBe(
      "SSID 'Guest WiFi' added"
    );
  });

  it("falls back to objectId when objectName is undefined", () => {
    const change = makeChange({ type: "added", objectName: undefined, objectId: "abc123" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallrule", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toBe(
      "Firewall rule 'abc123' added"
    );
  });
});

describe("enrichWithSemantics — deleted descriptions", () => {
  it("describes a deleted network", () => {
    const change = makeChange({ type: "deleted", objectName: "IOT VLAN" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/networkconf", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toBe(
      "Network 'IOT VLAN' deleted"
    );
  });
});

describe("enrichWithSemantics — modified descriptions", () => {
  it("describes a single changed field with before/after values", () => {
    const change = makeChange({
      type: "modified",
      objectName: "Block IOT",
      changedFields: ["action"],
      beforeValues: { action: "drop" },
      afterValues: { action: "accept" },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallrule", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toBe(
      "Firewall rule 'Block IOT' — action: \"drop\" → \"accept\""
    );
  });

  it("masks sensitive fields — x_passphrase shows 'changed' not the value", () => {
    const change = makeChange({
      type: "modified",
      objectName: "Guest WiFi",
      changedFields: ["x_passphrase"],
      beforeValues: { x_passphrase: "OldSecret" },
      afterValues: { x_passphrase: "NewSecret" },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/wlanconf", [change])])
    );
    const desc = result.endpointDiffs[0]!.changes[0]!.semanticDescription;
    expect(desc).toBe("SSID 'Guest WiFi' — x_passphrase changed");
    expect(desc).not.toContain("OldSecret");
    expect(desc).not.toContain("NewSecret");
  });

  it("caps field summary at 3 fields and appends count of remainder", () => {
    const change = makeChange({
      type: "modified",
      objectName: "Big Rule",
      changedFields: ["a", "b", "c", "d", "e"],
      beforeValues: { a: 1, b: 2, c: 3, d: 4, e: 5 },
      afterValues: { a: 10, b: 20, c: 30, d: 40, e: 50 },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallrule", [change])])
    );
    const desc = result.endpointDiffs[0]!.changes[0]!.semanticDescription;
    expect(desc).toContain("+2 more");
    expect(desc.split(",")).toHaveLength(3);
  });

  it("uses 'modified' summary when changedFields is empty", () => {
    const change = makeChange({ type: "modified", objectName: "Orphan", changedFields: [] });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallrule", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toBe(
      "Firewall rule 'Orphan' — modified"
    );
  });

  it("uses correct object type labels per endpoint", () => {
    const cases: [string, string][] = [
      ["/rest/firewallrule", "Firewall rule"],
      ["/rest/firewallgroup", "Firewall group"],
      ["/rest/wlanconf", "SSID"],
      ["/rest/networkconf", "Network"],
      ["/rest/routing", "Static route"],
      ["/rest/portconf", "Port profile"],
      ["/rest/setting", "Site setting"],
      ["/stat/device", "Device"],
    ];

    for (const [endpoint, label] of cases) {
      const change = makeChange({ type: "added", objectName: "X" });
      const result = enrichWithSemantics(
        makeDiffResult([makeEndpointDiff(endpoint, [change])])
      );
      expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toContain(label);
    }
  });
});

// ── Severity ─────────────────────────────────────────────────────────────────

describe("enrichWithSemantics — severity", () => {
  it("assigns critical to firewall rule changes", () => {
    const change = makeChange({ type: "added", objectName: "rule" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallrule", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.severity).toBe("critical");
  });

  it("assigns critical to firewall group changes", () => {
    const change = makeChange({ type: "deleted", objectName: "group" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/firewallgroup", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.severity).toBe("critical");
  });

  it("assigns warning to SSID, network, routing, portconf, setting changes", () => {
    const warningEndpoints = [
      "/rest/wlanconf",
      "/rest/networkconf",
      "/rest/routing",
      "/rest/portconf",
      "/rest/setting",
    ];
    for (const endpoint of warningEndpoints) {
      const change = makeChange({ type: "added", objectName: "x" });
      const result = enrichWithSemantics(
        makeDiffResult([makeEndpointDiff(endpoint, [change])])
      );
      expect(result.endpointDiffs[0]!.changes[0]!.severity).toBe("warning");
    }
  });

  it("assigns info to device changes", () => {
    const change = makeChange({
      type: "modified",
      objectName: "U6 Pro",
      changedFields: ["name"],
      beforeValues: { name: "U6 Pro" },
      afterValues: { name: "Garage AP" },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/stat/device", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.severity).toBe("info");
  });

  it("assigns info to unknown endpoints", () => {
    const change = makeChange({ type: "added", objectName: "x" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/rest/unknown-future-endpoint", [change])])
    );
    expect(result.endpointDiffs[0]!.changes[0]!.severity).toBe("info");
  });
});

// ── /stat/device filtering ────────────────────────────────────────────────────

describe("enrichWithSemantics — /stat/device noise suppression", () => {
  it("suppresses stat field changes (uptime, bytes, etc.)", () => {
    const change = makeChange({
      type: "modified",
      objectName: "U6 Pro",
      changedFields: ["uptime", "tx_bytes", "rx_bytes", "last_seen"],
      beforeValues: { uptime: 1000, tx_bytes: 5000 },
      afterValues: { uptime: 1001, tx_bytes: 5100 },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/stat/device", [change])])
    );
    expect(result.hasChanges).toBe(false);
    expect(result.endpointDiffs).toHaveLength(0);
  });

  it("passes through config field changes (firmware version, name)", () => {
    const change = makeChange({
      type: "modified",
      objectName: "U6 Pro",
      changedFields: ["version", "uptime"],
      beforeValues: { version: "6.5.0", uptime: 1000 },
      afterValues: { version: "6.6.0", uptime: 1001 },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/stat/device", [change])])
    );
    expect(result.hasChanges).toBe(true);
    expect(result.endpointDiffs[0]!.changes[0]!.semanticDescription).toContain("version");
  });

  it("always passes through added/deleted devices", () => {
    const added = makeChange({ type: "added", objectName: "New AP" });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/stat/device", [added])])
    );
    expect(result.hasChanges).toBe(true);
  });
});

// ── Result structure ──────────────────────────────────────────────────────────

describe("enrichWithSemantics — result structure", () => {
  it("preserves host, site, and timestamps from DiffResult", () => {
    const diff = makeDiffResult([]);
    const result = enrichWithSemantics(diff);
    expect(result.host).toBe("https://192.168.0.1");
    expect(result.site).toBe("default");
    expect(result.previousPolledAt).toBe("2026-05-06T10:00:00Z");
    expect(result.currentPolledAt).toBe("2026-05-06T10:15:00Z");
  });

  it("returns hasChanges=false when all changes are filtered out", () => {
    const change = makeChange({
      type: "modified",
      changedFields: ["uptime"],
      beforeValues: { uptime: 100 },
      afterValues: { uptime: 101 },
    });
    const result = enrichWithSemantics(
      makeDiffResult([makeEndpointDiff("/stat/device", [change])])
    );
    expect(result.hasChanges).toBe(false);
  });
});
