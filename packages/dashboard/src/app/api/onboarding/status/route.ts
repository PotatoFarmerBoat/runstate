import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.entraObjectId) {
    return NextResponse.json({ onboarded: false });
  }
  const user = await getUserByEntraId(session.user.entraObjectId);
  return NextResponse.json({ onboarded: !!user });
}
