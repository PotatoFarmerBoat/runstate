import { describe, it, expect } from "vitest";
import { buildBlobPath, sha256, writeSnapshot, readSnapshot, type SnapshotEnvelope } from "../blob.js";

const CONN = "UseDevelopmentStorage=true";
const CONTAINER = "test-blob-" + Date.now();

const ENVELOPE: SnapshotEnvelope = {
  schema_version: "1.0",
  snapshot_id: "00000000-0000-0000-0000-000000000099",
  captured_at: "2026-05-06T10:00:00Z",
  msp_tenant_id: "00000000-0000-0000-0000-000000000001",
  client_site_id: "00000000-0000-0000-0000-000000000002",
  controller: { id: "00000000-0000-0000-0000-000000000003", host: "https://192.168.0.1", site: "default" },
  endpoint: "/rest/firewallrule",
  snapshot_type: "baseline",
  integrity: { algorithm: "sha256", hash: "abc123" },
  payload: [{ _id: "rule-1", name: "Block IOT" }],
};

describe("sha256", () => {
  it("returns a 64-char hex string", () => {
    const hash = sha256("hello");
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]+$/);
  });

  it("is deterministic", () => {
    expect(sha256("test")).toBe(sha256("test"));
  });

  it("differs for different inputs", () => {
    expect(sha256("a")).not.toBe(sha256("b"));
  });
});

describe("buildBlobPath", () => {
  it("produces a valid path ending in .json", () => {
    const path = buildBlobPath("ctrl-1", "/rest/firewallrule", new Date("2026-05-06T10:00:00Z"));
    expect(path).toMatch(/^snapshots\/ctrl-1\/rest_firewallrule\//);
    expect(path).toMatch(/\.json$/);
  });

  it("replaces slashes in endpoint with underscores", () => {
    const path = buildBlobPath("ctrl-1", "/stat/device", new Date("2026-05-06T10:00:00Z"));
    expect(path).toContain("stat_device");
  });
});

describe("writeSnapshot / readSnapshot", () => {
  it("round-trips an envelope through Azurite", async () => {
    const path = buildBlobPath("ctrl-1", "/rest/firewallrule", new Date("2026-05-06T10:00:00Z"));
    await writeSnapshot(CONN, CONTAINER, path, ENVELOPE);
    const retrieved = await readSnapshot(CONN, CONTAINER, path);

    expect(retrieved.snapshot_id).toBe(ENVELOPE.snapshot_id);
    expect(retrieved.endpoint).toBe("/rest/firewallrule");
    expect(retrieved.integrity.hash).toBe("abc123");
    expect(retrieved.payload).toEqual(ENVELOPE.payload);
  });
});
