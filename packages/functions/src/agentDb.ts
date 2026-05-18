import pg from "pg";
import { createHash } from "node:crypto";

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

export interface AgentController {
  controllerId: string;
  clientSiteId: string;
  mspTenantId: string;
  host: string;
  blobContainer: string;
  retentionDays: number;
}

export function hashAgentToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function resolveAgentToken(
  token: string
): Promise<AgentController | null> {
  const db = getPool();
  const hash = hashAgentToken(token);
  const result = await db.query<{
    controller_id: string;
    client_site_id: string;
    msp_tenant_id: string;
    host: string;
    blob_container: string;
    retention_days: number;
  }>(
    `SELECT c.id AS controller_id, c.client_site_id, c.msp_tenant_id,
            c.host, cs.blob_container, cs.retention_days
     FROM controllers c
     JOIN client_sites cs ON cs.id = c.client_site_id
     WHERE c.agent_token_hash = $1 AND c.connection_type = 'agent'`,
    [hash]
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    controllerId: row.controller_id,
    clientSiteId: row.client_site_id,
    mspTenantId: row.msp_tenant_id,
    host: row.host,
    blobContainer: row.blob_container,
    retentionDays: row.retention_days,
  };
}

export async function updateAgentLastPolledAt(
  controllerId: string
): Promise<void> {
  const db = getPool();
  await db.query(
    `UPDATE controllers SET last_polled_at = NOW() WHERE id = $1`,
    [controllerId]
  );
}

export async function updateAgentTelemetry(
  controllerId: string,
  telemetry: Record<string, unknown>
): Promise<void> {
  const db = getPool();
  await db.query(
    `UPDATE controllers SET agent_telemetry = $1 WHERE id = $2`,
    [JSON.stringify(telemetry), controllerId]
  );
}
