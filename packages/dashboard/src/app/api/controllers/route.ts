import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getPool();
  const result = await db.query(`
    SELECT controller_id, client_site_id,
           COUNT(DISTINCT endpoint)::text AS endpoint_count,
           MAX(captured_at) AS last_polled
    FROM snapshot_metadata
    GROUP BY controller_id, client_site_id
    ORDER BY last_polled DESC
  `);
  return NextResponse.json(result.rows);
}
