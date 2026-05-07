import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getPool();
  const result = await db.query(`
    SELECT id, controller_id, endpoint, detected_at, severity,
           semantic_description, change_type, object_name, alert_sent
    FROM change_events
    ORDER BY detected_at DESC
    LIMIT 50
  `);
  return NextResponse.json(result.rows);
}
