import pg from "pg";

const { Pool } = pg;

let pool: pg.Pool | undefined;

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
  }
  return pool;
}

export async function getUserByEntraId(
  entraObjectId: string
): Promise<{ id: string; msp_tenant_id: string } | undefined> {
  const db = getPool();
  const result = await db.query<{ id: string; msp_tenant_id: string }>(
    `SELECT id, msp_tenant_id FROM users WHERE entra_object_id = $1`,
    [entraObjectId]
  );
  return result.rows[0];
}

export async function createTenantAndUser(params: {
  entraObjectId: string;
  email: string;
  fullName: string;
  companyName: string;
  phone: string;
}): Promise<{ userId: string; mspTenantId: string }> {
  const db = getPool();
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const tenantResult = await client.query<{ id: string }>(
      `INSERT INTO msp_tenants (name, subscription_tier)
       VALUES ($1, 'trial')
       RETURNING id`,
      [params.companyName]
    );
    const mspTenantId = tenantResult.rows[0]!.id;

    const userResult = await client.query<{ id: string }>(
      `INSERT INTO users (entra_object_id, email, full_name, company_name, phone, msp_tenant_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [params.entraObjectId, params.email, params.fullName, params.companyName, params.phone, mspTenantId]
    );
    const userId = userResult.rows[0]!.id;

    await client.query("COMMIT");
    return { userId, mspTenantId };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function createClientSiteAndController(params: {
  mspTenantId: string;
  companyName: string;
  displayName: string;
  host: string;
  username: string;
  passwordEnc: string;
}): Promise<{ controllerId: string; clientSiteId: string }> {
  const db = getPool();
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const blobContainer = `client-${params.mspTenantId}`;
    const siteResult = await client.query<{ id: string }>(
      `INSERT INTO client_sites (msp_tenant_id, name, retention_days, poll_interval_minutes, blob_container)
       VALUES ($1, $2, 90, 15, $3)
       RETURNING id`,
      [params.mspTenantId, params.companyName, blobContainer]
    );
    const clientSiteId = siteResult.rows[0]!.id;

    const controllerResult = await client.query<{ id: string }>(
      `INSERT INTO controllers (client_site_id, msp_tenant_id, display_name, host, username, password_enc)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [clientSiteId, params.mspTenantId, params.displayName, params.host, params.username, params.passwordEnc]
    );
    const controllerId = controllerResult.rows[0]!.id;

    await client.query("COMMIT");
    return { controllerId, clientSiteId };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export interface ControllerRow {
  id: string;
  display_name: string;
  host: string;
  site_name: string;
  last_polled_at: Date | null;
  created_at: Date;
}

export async function getControllersForTenant(
  mspTenantId: string
): Promise<ControllerRow[]> {
  const db = getPool();
  const result = await db.query<ControllerRow>(
    `SELECT c.id, c.display_name, c.host, cs.name AS site_name,
            c.last_polled_at, c.created_at
     FROM controllers c
     JOIN client_sites cs ON cs.id = c.client_site_id
     WHERE c.msp_tenant_id = $1
     ORDER BY c.created_at ASC`,
    [mspTenantId]
  );
  return result.rows;
}

export interface AlertRow {
  id: string;
  controller_display_name: string;
  endpoint: string;
  detected_at: Date;
  severity: string;
  semantic_description: string;
  change_type: string;
  object_name: string | null;
  alert_sent: boolean;
  snapshot_before_id: string | null;
}

export async function getAlertsForTenant(
  mspTenantId: string
): Promise<AlertRow[]> {
  const db = getPool();
  const result = await db.query<AlertRow>(
    `SELECT ce.id, c.display_name AS controller_display_name,
            ce.endpoint, ce.detected_at, ce.severity,
            ce.semantic_description, ce.change_type,
            ce.object_name, ce.alert_sent, ce.snapshot_before_id
     FROM change_events ce
     JOIN controllers c ON c.id = ce.controller_id
     WHERE ce.msp_tenant_id = $1
     ORDER BY ce.detected_at DESC
     LIMIT 50`,
    [mspTenantId]
  );
  return result.rows;
}

export interface SnapshotControllerRow {
  connection_type: string;
  host: string;
  username: string | null;
  password_enc: string | null;
  blob_container: string;
  controller_id: string;
  client_site_id: string;
  msp_tenant_id: string;
}

export async function getSnapshotController(
  snapshotId: string,
  mspTenantId: string
): Promise<SnapshotControllerRow | null> {
  const db = getPool();
  const result = await db.query<SnapshotControllerRow>(
    `SELECT c.host, c.username, c.password_enc, c.connection_type,
            cs.blob_container,
            c.id AS controller_id, c.client_site_id, c.msp_tenant_id
     FROM snapshot_metadata sm
     JOIN controllers c ON c.id = sm.controller_id
     JOIN client_sites cs ON cs.id = sm.client_site_id
     WHERE sm.id = $1 AND sm.msp_tenant_id = $2`,
    [snapshotId, mspTenantId]
  );
  return result.rows[0] ?? null;
}
