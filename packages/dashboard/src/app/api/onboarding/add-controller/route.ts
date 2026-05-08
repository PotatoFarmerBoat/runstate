import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId, createClientSiteAndController } from "@/lib/db";
import { encrypt } from "@/lib/crypto";
import { NextResponse } from "next/server";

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
  };

  const { displayName, host, username, password } = body;
  if (!displayName?.trim() || !host?.trim() || !username?.trim() || !password?.trim()) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  // Fetch company name for blob container / site name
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
