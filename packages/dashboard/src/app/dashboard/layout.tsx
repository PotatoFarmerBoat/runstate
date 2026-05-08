import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId } from "@/lib/db";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  // Gate: if user hasn't completed onboarding, send them to the wizard
  const entraId = session.user?.entraObjectId;
  if (entraId) {
    const user = await getUserByEntraId(entraId);
    if (!user) redirect("/onboarding");
  }

  return <>{children}</>;
}
