import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.entraObjectId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getUserByEntraId(session.user.entraObjectId);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const controllerId = searchParams.get("controllerId");
  if (!controllerId) {
    return NextResponse.json({ error: "controllerId is required" }, { status: 400 });
  }

  const { Pool } = (await import("pg")).default;
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  const result = await pool.query<{ last_polled_at: Date | null }>(
    `SELECT last_polled_at FROM controllers
     WHERE id = $1 AND msp_tenant_id = $2 AND connection_type = 'agent'`,
    [controllerId, user.msp_tenant_id]
  );
  await pool.end();

  if (result.rows.length === 0) {
    return NextResponse.json({ error: "Controller not found" }, { status: 404 });
  }

  const connected = result.rows[0]!.last_polled_at !== null;
  return NextResponse.json({ connected });
}
