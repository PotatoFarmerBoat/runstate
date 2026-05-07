import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getPool } from "@/lib/db";
import SignOutButton from "@/components/SignOutButton";

async function getControllers() {
  const db = getPool();
  const result = await db.query<{
    controller_id: string;
    client_site_id: string;
    endpoint_count: string;
    last_polled: Date;
  }>(`
    SELECT controller_id, client_site_id,
           COUNT(DISTINCT endpoint)::text AS endpoint_count,
           MAX(captured_at) AS last_polled
    FROM snapshot_metadata
    GROUP BY controller_id, client_site_id
    ORDER BY last_polled DESC
  `);
  return result.rows;
}

async function getRecentAlerts() {
  const db = getPool();
  const result = await db.query<{
    id: string;
    controller_id: string;
    endpoint: string;
    detected_at: Date;
    severity: string;
    semantic_description: string;
    change_type: string;
    object_name: string | null;
    alert_sent: boolean;
  }>(`
    SELECT id, controller_id, endpoint, detected_at, severity,
           semantic_description, change_type, object_name, alert_sent
    FROM change_events
    ORDER BY detected_at DESC
    LIMIT 50
  `);
  return result.rows;
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-red-100 text-red-800",
  warning: "bg-yellow-100 text-yellow-800",
  info: "bg-blue-100 text-blue-800",
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const [controllers, alerts] = await Promise.all([
    getControllers(),
    getRecentAlerts(),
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
              No controllers polled yet.
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
                    <th className="px-6 py-3">Controller</th>
                    <th className="px-6 py-3">Site</th>
                    <th className="px-6 py-3">Endpoints</th>
                    <th className="px-6 py-3">Last Polled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {controllers.map((c) => (
                    <tr key={c.controller_id}>
                      <td className="px-6 py-4 font-mono text-xs text-gray-700">{c.controller_id}</td>
                      <td className="px-6 py-4 text-gray-600">{c.client_site_id}</td>
                      <td className="px-6 py-4 text-gray-600">{c.endpoint_count}</td>
                      <td className="px-6 py-4 text-gray-500">
                        {new Date(c.last_polled).toLocaleString("en-AU")}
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
                      <td className="px-6 py-4 font-mono text-xs text-gray-700">{a.controller_id}</td>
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
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-gray-300">—</span>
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
