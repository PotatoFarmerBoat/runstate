import { describe, it, expect } from "vitest";
import { buildRestorePreview } from "../preview.js";
import type { SnapshotEnvelope } from "@unifi-config-guard/storage";

function makeEnvelope(
  endpoint: string,
  payload: unknown,
  overrides: Partial<SnapshotEnvelope> = {}
): SnapshotEnvelope {
  return {
    schema_version: "1.0",
    snapshot_id: "snap-1",
    captured_at: "2026-05-01T00:00:00.000Z",
    msp_tenant_id: "tenant-1",
    client_site_id: "site-1",
    controller: { id: "ctrl-1", host: "https://unifi.test", site: "default" },
    endpoint,
    snapshot_type: "baseline",
    integrity: { algorithm: "sha256", hash: "abc" },
    payload,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// noChanges
// ---------------------------------------------------------------------------

describe("buildRestorePreview — noChanges", () => {
  it("returns noChanges=true when snapshot matches current state", () => {
    const objects = [
      { _id: "fw-1", name: "Allow SSH", action: "accept", rule_index: 20010 },
    ];
    const snapshot = makeEnvelope("/rest/firewallrule", objects);
    const preview = buildRestorePreview(snapshot, objects);

    expect(preview.noChanges).toBe(true);
    expect(preview.toCreate).toHaveLength(0);
    expect(preview.toUpdate).toHaveLength(0);
    expect(preview.toDelete).toHaveLength(0);
  });

  it("ignores noise fields (_id, site_id, __v, broadcasting_aps) when comparing", () => {
    const snap = [{ _id: "w-1", name: "MySSID", enabled: true, broadcasting_aps: [] }];
    const cur = [{ _id: "w-1", name: "MySSID", enabled: true, broadcasting_aps: ["ap1"] }];
    const snapshot = makeEnvelope("/rest/wlanconf", snap);
    const preview = buildRestorePreview(snapshot, cur);
    expect(preview.noChanges).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// toUpdate
// ---------------------------------------------------------------------------

describe("buildRestorePreview — toUpdate", () => {
  it("detects a field change on an existing object", () => {
    const snap = [{ _id: "fw-1", name: "Allow SSH", action: "accept", enabled: false }];
    const cur = [{ _id: "fw-1", name: "Allow SSH", action: "accept", enabled: true }];
    const snapshot = makeEnvelope("/rest/firewallrule", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toUpdate).toHaveLength(1);
    expect(preview.toUpdate[0]!.objectId).toBe("fw-1");
    expect(preview.toUpdate[0]!.changedFields).toContain("enabled");
    expect(preview.noChanges).toBe(false);
  });

  it("detects a name change", () => {
    const snap = [{ _id: "g-1", name: "OLD", group_type: "address-group", group_members: [] }];
    const cur = [{ _id: "g-1", name: "NEW", group_type: "address-group", group_members: [] }];
    const snapshot = makeEnvelope("/rest/firewallgroup", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toUpdate[0]!.changedFields).toEqual(["name"]);
  });
});

// ---------------------------------------------------------------------------
// toCreate
// ---------------------------------------------------------------------------

describe("buildRestorePreview — toCreate", () => {
  it("detects object in snapshot not in current (deleted since snapshot)", () => {
    const snap = [
      { _id: "fw-1", name: "Allow SSH" },
      { _id: "fw-2", name: "Block Telnet" },
    ];
    const cur = [{ _id: "fw-1", name: "Allow SSH" }];
    const snapshot = makeEnvelope("/rest/firewallrule", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toCreate).toHaveLength(1);
    expect(preview.toCreate[0]!.objectId).toBe("fw-2");
    expect(preview.toCreate[0]!.objectName).toBe("Block Telnet");
  });
});

// ---------------------------------------------------------------------------
// toDelete
// ---------------------------------------------------------------------------

describe("buildRestorePreview — toDelete", () => {
  it("detects object in current not in snapshot (added since snapshot)", () => {
    const snap = [{ _id: "fw-1", name: "Allow SSH" }];
    const cur = [
      { _id: "fw-1", name: "Allow SSH" },
      { _id: "fw-99", name: "Rogue Rule" },
    ];
    const snapshot = makeEnvelope("/rest/firewallrule", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toDelete).toHaveLength(1);
    expect(preview.toDelete[0]!.objectId).toBe("fw-99");
    expect(preview.toDelete[0]!.objectName).toBe("Rogue Rule");
  });
});

// ---------------------------------------------------------------------------
// /rest/setting — key-based matching
// ---------------------------------------------------------------------------

describe("buildRestorePreview — /rest/setting", () => {
  it("matches settings by key, not _id", () => {
    const snap = [{ _id: "s-1", key: "ntp", ntp_server_1: "pool.ntp.org" }];
    const cur = [{ _id: "s-1", key: "ntp", ntp_server_1: "time.cloudflare.com" }];
    const snapshot = makeEnvelope("/rest/setting", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toUpdate).toHaveLength(1);
    expect(preview.toUpdate[0]!.settingKey).toBe("ntp");
    expect(preview.toUpdate[0]!.changedFields).toContain("ntp_server_1");
  });

  it("does not produce toDelete for settings (API does not support delete)", () => {
    const snap = [{ _id: "s-1", key: "ntp", ntp_server_1: "pool.ntp.org" }];
    const cur = [
      { _id: "s-1", key: "ntp", ntp_server_1: "pool.ntp.org" },
      { _id: "s-2", key: "connectivity", x_mesh_psk: "abc" },
    ];
    const snapshot = makeEnvelope("/rest/setting", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toDelete).toHaveLength(0);
  });

  it("surfaces sensitive field names for settings that contain them", () => {
    const snap = [{ _id: "s-1", key: "mgmt", x_ssh_password: "secret" }];
    const cur = [{ _id: "s-1", key: "mgmt", x_ssh_password: "changed" }];
    const snapshot = makeEnvelope("/rest/setting", snap);
    const preview = buildRestorePreview(snapshot, cur);

    expect(preview.toUpdate[0]!.sensitiveFields).toContain("x_ssh_password");
  });

  it("does not list sensitive fields that are not present in the object", () => {
    const snap = [{ _id: "s-1", key: "mgmt", x_mgmt_key: "k1" }];
    const cur = [{ _id: "s-1", key: "mgmt", x_mgmt_key: "k2" }];
    const snapshot = makeEnvelope("/rest/setting", snap);
    const preview = buildRestorePreview(snapshot, cur);

    // x_ssh_password is in SENSITIVE_FIELDS_BY_SETTING["mgmt"] but not in the object
    expect(preview.toUpdate[0]!.sensitiveFields).not.toContain("x_ssh_password");
    expect(preview.toUpdate[0]!.sensitiveFields).toContain("x_mgmt_key");
  });
});

// ---------------------------------------------------------------------------
// untestedEndpoint flag
// ---------------------------------------------------------------------------

describe("buildRestorePreview — untestedEndpoint", () => {
  it("sets untestedEndpoint=false for tested endpoints", () => {
    const snap = [{ _id: "fw-1", name: "Allow SSH" }];
    const snapshot = makeEnvelope("/rest/firewallrule", snap);
    const preview = buildRestorePreview(snapshot, snap);
    expect(preview.untestedEndpoint).toBe(false);
    expect(preview.untestedWarning).toBeUndefined();
  });

  it("sets untestedEndpoint=true and untestedWarning for /rest/routing", () => {
    const snap = [{ _id: "r-1", name: "Default Route", enabled: true }];
    const snapshot = makeEnvelope("/rest/routing", snap);
    const preview = buildRestorePreview(snapshot, snap);
    expect(preview.untestedEndpoint).toBe(true);
    expect(preview.untestedWarning).toBeDefined();
    expect(preview.untestedWarning?.endpoint).toBe("/rest/routing");
  });

  it("sets untestedEndpoint=true for /rest/portconf", () => {
    const snap = [{ _id: "p-1", name: "Default Profile" }];
    const snapshot = makeEnvelope("/rest/portconf", snap);
    const preview = buildRestorePreview(snapshot, snap);
    expect(preview.untestedEndpoint).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// metadata fields on preview
// ---------------------------------------------------------------------------

describe("buildRestorePreview — metadata", () => {
  it("carries snapshotId, endpoint, capturedAt from envelope", () => {
    const snap = [{ _id: "fw-1", name: "rule" }];
    const snapshot = makeEnvelope("/rest/firewallrule", snap, {
      snapshot_id: "my-snap-id",
      captured_at: "2026-04-01T12:00:00.000Z",
    });
    const preview = buildRestorePreview(snapshot, snap);
    expect(preview.snapshotId).toBe("my-snap-id");
    expect(preview.endpoint).toBe("/rest/firewallrule");
    expect(preview.capturedAt).toBe("2026-04-01T12:00:00.000Z");
  });
});
