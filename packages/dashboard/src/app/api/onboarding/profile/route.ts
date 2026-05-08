import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createTenantAndUser, getUserByEntraId } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.entraObjectId || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Idempotent — if already created, return existing tenant
  const existing = await getUserByEntraId(session.user.entraObjectId);
  if (existing) {
    return NextResponse.json({ mspTenantId: existing.msp_tenant_id });
  }

  const body = (await req.json()) as {
    fullName?: string;
    companyName?: string;
    phone?: string;
  };

  const { fullName, companyName, phone } = body;
  if (!fullName?.trim() || !companyName?.trim() || !phone?.trim()) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  const { mspTenantId } = await createTenantAndUser({
    entraObjectId: session.user.entraObjectId,
    email: session.user.email,
    fullName: fullName.trim(),
    companyName: companyName.trim(),
    phone: phone.trim(),
  });

  return NextResponse.json({ mspTenantId });
}
