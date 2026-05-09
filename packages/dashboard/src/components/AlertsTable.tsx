"use client";
import { useState } from "react";
import type { AlertRow } from "@/lib/db";
import RestoreModal from "./RestoreModal";

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-red-100 text-red-800",
  warning: "bg-yellow-100 text-yellow-800",
  info: "bg-blue-100 text-blue-800",
};

export default function AlertsTable({ alerts }: { alerts: AlertRow[] }) {
  const [restoreSnapshotId, setRestoreSnapshotId] = useState<string | null>(null);

  if (alerts.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 px-6 py-10 text-center text-sm text-gray-400">
        No config changes detected yet.
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-6 py-3">Time</th>
              <th className="px-6 py-3">Controller</th>
              <th className="px-6 py-3">Severity</th>
              <th className="px-6 py-3">Description</th>
              <th className="px-6 py-3">Alerted</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {alerts.map((a) => (
              <tr key={a.id}>
                <td className="px-6 py-4 text-gray-500 whitespace-nowrap" suppressHydrationWarning>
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
                <td className="px-6 py-4">
                  {a.snapshot_before_id && (
                    <button
                      onClick={() => setRestoreSnapshotId(a.snapshot_before_id)}
                      className="text-xs text-[#006FFF] hover:underline whitespace-nowrap"
                    >
                      Restore to before
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {restoreSnapshotId && (
        <RestoreModal
          snapshotId={restoreSnapshotId}
          onClose={() => setRestoreSnapshotId(null)}
        />
      )}
    </>
  );
}
