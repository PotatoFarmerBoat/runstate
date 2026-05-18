import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId } from "@/lib/db";
import { getCommandStatus } from "@/lib/agentCommands";

export async function GET(request: Request): Promise<NextResponse> {
  const session = await getServerSession(authOptions);
  const entraOid = session?.user?.entraObjectId;
  if (!entraOid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getUserByEntraId(entraOid);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const commandId = searchParams.get("commandId");
  if (!commandId) return NextResponse.json({ error: "commandId required" }, { status: 400 });

  const row = await getCommandStatus(commandId, user.msp_tenant_id);
  if (!row) return NextResponse.json({ error: "Command not found" }, { status: 404 });

  return NextResponse.json({
    id: row.id,
    status: row.status,
    result: row.result,
    queuedAt: row.queued_at,
    fetchedAt: row.fetched_at,
    completedAt: row.completed_at,
  });
}
