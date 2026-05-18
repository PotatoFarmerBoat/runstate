import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId, createClientSiteAndController } from "@/lib/db";
import { encrypt } from "@/lib/crypto";
import { NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { AGENT_TOKEN_BYTES, AGENT_TOKEN_ENCODING, AGENT_TOKEN_HASH_ALGORITHM } from "@/lib/agent";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.entraObjectId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getUserByEntraId(session.user.entraObjectId);
  if (!user) {
    return NextResponse.json({ error: "Complete profile step first" }, { status: 400 });
  }

  const body = (await req.json()) as {
    displayName?: string;
    host?: string;
    username?: string;
    password?: string;
    connectionType?: string;
  };

  const { displayName, host, connectionType = "direct" } = body;
  if (!displayName?.trim() || !host?.trim()) {
    return NextResponse.json({ error: "Display name and host are required" }, { status: 400 });
  }

  const { Pool } = (await import("pg")).default;
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  const tenantRow = await pool.query<{ name: string }>(
    `SELECT name FROM msp_tenants WHERE id = $1`,
    [user.msp_tenant_id]
  );
  await pool.end();
  const companyName = tenantRow.rows[0]?.name ?? "My Company";

  if (connectionType === "agent") {
    const agentToken = randomBytes(AGENT_TOKEN_BYTES).toString(AGENT_TOKEN_ENCODING);
    const agentTokenHash = createHash(AGENT_TOKEN_HASH_ALGORITHM).update(agentToken).digest(AGENT_TOKEN_ENCODING);

    const db = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
    const client = await db.connect();
    let controllerId: string;
    try {
      await client.query("BEGIN");

      const blobContainer = `client-${user.msp_tenant_id}`;
      const siteResult = await client.query<{ id: string }>(
        `INSERT INTO client_sites (msp_tenant_id, name, retention_days, poll_interval_minutes, blob_container)
         VALUES ($1, $2, 90, 15, $3)
         RETURNING id`,
        [user.msp_tenant_id, companyName, blobContainer]
      );
      const clientSiteId = siteResult.rows[0]!.id;

      const ctrlResult = await client.query<{ id: string }>(
        `INSERT INTO controllers (client_site_id, msp_tenant_id, display_name, host, connection_type, agent_token_hash)
         VALUES ($1, $2, $3, $4, 'agent', $5)
         RETURNING id`,
        [clientSiteId, user.msp_tenant_id, displayName.trim(), host.trim().replace(/\/$/, ""), agentTokenHash]
      );
      controllerId = ctrlResult.rows[0]!.id;

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
      await db.end();
    }

    return NextResponse.json({ agentToken, controllerId });
  }

  // Direct path
  const { username, password } = body;
  if (!username?.trim() || !password?.trim()) {
    return NextResponse.json({ error: "Username and password are required" }, { status: 400 });
  }

  const passwordEnc = encrypt(password.trim());
  const { controllerId, clientSiteId } = await createClientSiteAndController({
    mspTenantId: user.msp_tenant_id,
    companyName,
    displayName: displayName.trim(),
    host: host.trim().replace(/\/$/, ""),
    username: username.trim(),
    passwordEnc,
  });

  return NextResponse.json({ controllerId, clientSiteId });
}
