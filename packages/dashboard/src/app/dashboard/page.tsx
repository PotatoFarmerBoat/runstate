import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getUserByEntraId,
  getControllersForTenant,
  getAlertsForTenant,
} from "@/lib/db";
import SignOutButton from "@/components/SignOutButton";
import { redirect } from "next/navigation";

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-red-100 text-red-800",
  warning: "bg-yellow-100 text-yellow-800",
  info: "bg-blue-100 text-blue-800",
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  const entraOid = session?.user?.entraObjectId;
  if (!entraOid) redirect("/login");

  const user = await getUserByEntraId(entraOid);
  if (!user) redirect("/onboarding");

  const [controllers, alerts] = await Promise.all([
    getControllersForTenant(user.msp_tenant_id),
    getAlertsForTenant(user.msp_tenant_id),
  ]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <span className="font-semibold text-gray-900">RunState</span>
        <div className="flex items-center gap-6">
          <span className="text-sm text-gray-500">{session?.user?.email}</span>
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-3">Controllers</h2>
          {controllers.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 px-6 py-10 text-center text-sm text-gray-400">
              No controllers registered yet.
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Host</th>
                    <th className="px-6 py-3">Site</th>
                    <th className="px-6 py-3">Last Polled</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {controllers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-6 py-4 font-medium text-gray-900">{c.display_name}</td>
                      <td className="px-6 py-4 font-mono text-xs text-gray-500">{c.host}</td>
                      <td className="px-6 py-4 text-gray-600">{c.site_name}</td>
                      <td className="px-6 py-4 text-gray-500">
                        {c.last_polled_at
                          ? new Date(c.last_polled_at).toLocaleString("en-AU")
                          : <span className="text-gray-300">Never</span>}
                      </td>
                      <td className="px-6 py-4">
                        {c.last_polled_at ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-green-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            Connected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-3">Recent Alerts</h2>
          {alerts.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 px-6 py-10 text-center text-sm text-gray-400">
              No config changes detected yet.
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
                    <th className="px-6 py-3">Time</th>
                    <th className="px-6 py-3">Controller</th>
                    <th className="px-6 py-3">Severity</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Alerted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {alerts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                        {new Date(a.detected_at).toLocaleString("en-AU")}
                      </td>
                      <td className="px-6 py-4 text-gray-700">{a.controller_display_name}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${SEVERITY_STYLES[a.severity] ?? "bg-gray-100 text-gray-700"}`}>
                          {a.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-700 max-w-md">
                        {a.object_name && (
                          <span className="text-gray-400 mr-2">{a.object_name}</span>
                        )}
                        {a.semantic_description}
                      </td>
                      <td className="px-6 py-4">
                        {a.alert_sent ? (
                          <span className="text-green-600">&#10003;</span>
                        ) : (
                          <span className="text-gray-300">&mdash;</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
