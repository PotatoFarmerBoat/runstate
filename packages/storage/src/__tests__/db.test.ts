import { describe, it, expect, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { insertSnapshotMetadata, insertChangeEvent, getLastSnapshot, getPool } from "../db.js";
import type { SnapshotRecord, ChangeEventRecord } from "../types.js";

const PG = "postgresql://ucg:ucg_dev_password@localhost:5432/ucg_dev";

const CONTROLLER_ID = "00000000-0000-0000-0000-000000000003";
const CLIENT_SITE_ID = "00000000-0000-0000-0000-000000000002";
const MSP_TENANT_ID = "00000000-0000-0000-0000-000000000001";

afterAll(async () => {
  await getPool(PG).end();
});

function makeSnapshot(id: string, endpoint: string, capturedAt: Date): SnapshotRecord {
  return {
    id,
    controllerId: CONTROLLER_ID,
    clientSiteId: CLIENT_SITE_ID,
    mspTenantId: MSP_TENANT_ID,
    endpoint,
    capturedAt,
    blobPath: `snapshots/ctrl/${endpoint.replace(/\//g, "_")}/${capturedAt.toISOString()}.json`,
    payloadHash: "abc123",
    isChangeTriggered: false,
    expiresAt: new Date(capturedAt.getTime() + 90 * 86400_000),
  };
}

describe("insertSnapshotMetadata / getLastSnapshot", () => {
  it("inserts a row and retrieves it as the latest snapshot", async () => {
    const id = randomUUID();
    const endpoint = `/rest/firewallrule-test-${id.slice(0, 8)}`;
    const capturedAt = new Date();
    const record = makeSnapshot(id, endpoint, capturedAt);

    await insertSnapshotMetadata(PG, record);
    const last = await getLastSnapshot(PG, CONTROLLER_ID, endpoint);

    expect(last).toBeDefined();
    expect(last!.id).toBe(id);
    expect(last!.blobPath).toBe(record.blobPath);
  });

  it("returns the most recent snapshot when multiple exist", async () => {
    const endpoint = `/rest/portconf-test-${randomUUID().slice(0, 8)}`;
    const older = makeSnapshot(randomUUID(), endpoint, new Date("2026-05-06T09:00:00Z"));
    const newer = makeSnapshot(randomUUID(), endpoint, new Date("2026-05-06T10:00:00Z"));

    await insertSnapshotMetadata(PG, older);
    await insertSnapshotMetadata(PG, newer);
    const last = await getLastSnapshot(PG, CONTROLLER_ID, endpoint);

    expect(last!.id).toBe(newer.id);
  });

  it("returns undefined when no snapshot exists for an endpoint", async () => {
    const last = await getLastSnapshot(PG, CONTROLLER_ID, "/rest/nonexistent-endpoint");
    expect(last).toBeUndefined();
  });
});

describe("insertChangeEvent", () => {
  it("inserts a change event row without error", async () => {
    const snapshotId = randomUUID();
    const objectId = `rule-${randomUUID().slice(0, 8)}`;
    await insertSnapshotMetadata(PG, makeSnapshot(snapshotId, "/rest/firewallrule-ce", new Date()));

    const record: ChangeEventRecord = {
      controllerId: CONTROLLER_ID,
      clientSiteId: CLIENT_SITE_ID,
      mspTenantId: MSP_TENANT_ID,
      endpoint: "/rest/firewallrule-ce",
      detectedAt: new Date(),
      snapshotBeforeId: undefined,
      snapshotAfterId: snapshotId,
      semanticDescription: "Firewall rule 'Block IOT' — action: \"drop\" → \"accept\"",
      severity: "critical",
      objectName: "Block IOT",
      objectId,
      changeType: "modified",
      changedFields: ["action"],
      beforeValues: { action: "drop" },
      afterValues: { action: "accept" },
    };

    await expect(insertChangeEvent(PG, record)).resolves.not.toThrow();

    const db = getPool(PG);
    const result = await db.query(
      "SELECT semantic_description, severity FROM change_events WHERE object_id = $1",
      [objectId]
    );
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rows[0]!.severity).toBe("critical");
  });
});
