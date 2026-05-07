import pg from "pg";
import type { ChangeEventRecord, SnapshotRecord } from "./types.js";

const { Pool } = pg;

let pool: pg.Pool | undefined;

export function getPool(connectionString: string): pg.Pool {
  if (pool === undefined) {
    pool = new Pool({ connectionString });
  }
  return pool;
}

export async function insertSnapshotMetadata(
  connectionString: string,
  record: SnapshotRecord
): Promise<void> {
  const db = getPool(connectionString);
  await db.query(
    `INSERT INTO snapshot_metadata
       (id, controller_id, client_site_id, msp_tenant_id, endpoint,
        captured_at, blob_path, payload_hash, is_change_triggered, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      record.id,
      record.controllerId,
      record.clientSiteId,
      record.mspTenantId,
      record.endpoint,
      record.capturedAt,
      record.blobPath,
      record.payloadHash,
      record.isChangeTriggered,
      record.expiresAt,
    ]
  );
}

export async function insertChangeEvent(
  connectionString: string,
  record: ChangeEventRecord
): Promise<string> {
  const db = getPool(connectionString);
  const result = await db.query<{ id: string }>(
    `INSERT INTO change_events
       (controller_id, client_site_id, msp_tenant_id, endpoint, detected_at,
        snapshot_before_id, snapshot_after_id, semantic_description, severity,
        object_name, object_id, change_type, changed_fields, before_values, after_values)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     RETURNING id`,
    [
      record.controllerId,
      record.clientSiteId,
      record.mspTenantId,
      record.endpoint,
      record.detectedAt,
      record.snapshotBeforeId ?? null,
      record.snapshotAfterId ?? null,
      record.semanticDescription,
      record.severity,
      record.objectName ?? null,
      record.objectId,
      record.changeType,
      JSON.stringify(record.changedFields),
      JSON.stringify(record.beforeValues),
      JSON.stringify(record.afterValues),
    ]
  );
  return result.rows[0]!.id;
}

export async function markAlertSent(
  connectionString: string,
  changeEventId: string
): Promise<void> {
  const db = getPool(connectionString);
  await db.query(
    `UPDATE change_events SET alert_sent = true WHERE id = $1`,
    [changeEventId]
  );
}

export async function getSnapshotById(
  connectionString: string,
  snapshotId: string
): Promise<{ blobPath: string; endpoint: string } | undefined> {
  const db = getPool(connectionString);
  const result = await db.query<{ blob_path: string; endpoint: string }>(
    `SELECT blob_path, endpoint FROM snapshot_metadata WHERE id = $1`,
    [snapshotId]
  );
  const row = result.rows[0];
  if (row === undefined) return undefined;
  return { blobPath: row.blob_path, endpoint: row.endpoint };
}

export async function getLastSnapshot(
  connectionString: string,
  controllerId: string,
  endpoint: string
): Promise<{ id: string; blobPath: string } | undefined> {
  const db = getPool(connectionString);
  const result = await db.query<{ id: string; blob_path: string }>(
    `SELECT id, blob_path FROM snapshot_metadata
     WHERE controller_id = $1 AND endpoint = $2
     ORDER BY captured_at DESC LIMIT 1`,
    [controllerId, endpoint]
  );
  const row = result.rows[0];
  if (row === undefined) return undefined;
  return { id: row.id, blobPath: row.blob_path };
}
