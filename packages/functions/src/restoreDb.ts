import pg from "pg";
import { decryptCredential } from "./crypto.js";

const { Pool } = pg;

let pool: pg.Pool | undefined;

function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env["PG_CONNECTION_STRING"] ?? "",
      ssl: { rejectUnauthorized: false },
    });
  }
  return pool;
}

export interface ControllerRestoreConfig {
  controllerId: string;
  clientSiteId: string;
  mspTenantId: string;
  blobContainer: string;
  host: string;
  username: string;
  password: string;
  site: string;
}

/**
 * Looks up controller credentials and blob container via a snapshot ID.
 * Returns undefined if the snapshot or controller is not found.
 */
export async function getControllerForRestore(
  snapshotId: string
): Promise<ControllerRestoreConfig | undefined> {
  const db = getPool();

  const result = await db.query<{
    controller_id: string;
    client_site_id: string;
    msp_tenant_id: string;
    blob_container: string;
    host: string;
    username: string | null;
    password_enc: string | null;
  }>(
    `SELECT sm.controller_id, sm.client_site_id, sm.msp_tenant_id,
            cs.blob_container,
            c.host, c.username, c.password_enc
     FROM snapshot_metadata sm
     JOIN controllers c ON c.id = sm.controller_id
     JOIN client_sites cs ON cs.id = sm.client_site_id
     WHERE sm.id = $1`,
    [snapshotId]
  );

  const row = result.rows[0];
  if (!row) return undefined;
  if (!row.username || !row.password_enc) return undefined;

  return {
    controllerId: row.controller_id,
    clientSiteId: row.client_site_id,
    mspTenantId: row.msp_tenant_id,
    blobContainer: row.blob_container,
    host: row.host,
    username: row.username,
    password: decryptCredential(row.password_enc),
    site: "default",
  };
}
