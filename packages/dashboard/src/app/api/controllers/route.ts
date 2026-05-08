import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId, getControllersForTenant } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.entraObjectId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getUserByEntraId(session.user.entraObjectId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const controllers = await getControllersForTenant(user.msp_tenant_id);
  return NextResponse.json(controllers);
}
