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

export interface ActiveController {
  controllerId: string;
  clientSiteId: string;
  mspTenantId: string;
  host: string;
  username: string;
  password: string;
  site: string;
  blobContainer: string;
  retentionDays: number;
}

export async function getActiveControllers(): Promise<ActiveController[]> {
  const db = getPool();
  const result = await db.query<{
    controller_id: string;
    client_site_id: string;
    msp_tenant_id: string;
    host: string;
    username: string;
    password_enc: string;
    blob_container: string;
    retention_days: number;
  }>(
    `SELECT c.id AS controller_id, c.client_site_id, c.msp_tenant_id,
            c.host, c.username, c.password_enc,
            cs.blob_container, cs.retention_days
     FROM controllers c
     JOIN client_sites cs ON cs.id = c.client_site_id
     WHERE c.username IS NOT NULL AND c.password_enc IS NOT NULL
       AND c.connection_type = 'cloud'`
  );
  return result.rows.map((row) => ({
    controllerId: row.controller_id,
    clientSiteId: row.client_site_id,
    mspTenantId: row.msp_tenant_id,
    host: row.host,
    username: row.username,
    password: decryptCredential(row.password_enc),
    site: "default",
    blobContainer: row.blob_container,
    retentionDays: row.retention_days,
  }));
}

export async function updateLastPolledAt(controllerId: string): Promise<void> {
  const db = getPool();
  await db.query(
    `UPDATE controllers SET last_polled_at = NOW() WHERE id = $1`,
    [controllerId]
  );
}
