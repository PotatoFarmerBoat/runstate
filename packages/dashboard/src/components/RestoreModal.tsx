"use client";
import { useState, useEffect } from "react";

// Source of truth: packages/connector/src/endpoints.ts PHASE1_ENDPOINTS.
// Derived — update there first.

const ENDPOINT_LABELS: Record<string, string> = {
  "/rest/firewallrule": "Firewall Rules",
  "/rest/firewallgroup": "Firewall Groups",
  "/rest/networkconf": "Networks & VLANs",
  "/rest/wlanconf": "Wireless (SSIDs)",
  "/rest/setting": "System Settings",
  "/rest/routing": "Static Routes",
  "/rest/portconf": "Port Profiles",
  "/stat/device": "Devices",
};

interface RestoreUpdateItem {
  action: "create" | "update" | "delete";
  objectId: string;
  objectName: string;
  changedFields: string[];
}

interface RestorePreview {
  snapshotId: string;
  endpoint: string;
  capturedAt: string;
  toCreate: RestoreUpdateItem[];
  toUpdate: RestoreUpdateItem[];
  toDelete: RestoreUpdateItem[];
  noChanges: boolean;
  untestedEndpoint: boolean;
  untestedWarning?: { endpoint: string; message: string };
}

interface RestoreResultItem {
  action: "create" | "update" | "delete";
  objectId: string;
  objectName: string;
  status: "ok" | "error";
  error?: string;
}

interface RestoreResult {
  status: "success" | "partial" | "failed";
  endpoint: string;
  snapshotId: string;
  autoSnapshotId: string;
  items: RestoreResultItem[];
  errors: string[];
  noChanges?: boolean;
}

type ModalPhase =
  | { phase: "loading" }
  | { phase: "preview"; preview: RestorePreview }
  | { phase: "applying"; preview: RestorePreview }
  | { phase: "queued"; commandId: string; preview: RestorePreview }
  | { phase: "done"; result: RestoreResult }
  | { phase: "error"; message: string };

interface Props {
  snapshotId: string;
  onClose: () => void;
}

export default function RestoreModal({ snapshotId, onClose }: Props) {
  const [state, setState] = useState<ModalPhase>({ phase: "loading" });

  useEffect(() => {
    setState({ phase: "loading" });
    fetch(`/api/restore/preview?snapshotId=${encodeURIComponent(snapshotId)}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({})) as { error?: string };
          throw new Error(body.error ?? `HTTP ${res.status}`);
        }
        return res.json() as Promise<RestorePreview>;
      })
      .then((preview) => setState({ phase: "preview", preview }))
      .catch((err: unknown) =>
        setState({ phase: "error", message: String(err instanceof Error ? err.message : err) })
      );
  }, [snapshotId]);

  async function handleConfirm(preview: RestorePreview) {
    setState({ phase: "applying", preview });
    try {
      const res = await fetch("/api/restore/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshotId }),
      });
      const body = await res.json() as RestoreResult | { status: "queued"; commandId: string };
      if (body.status === "queued" && body.commandId) {
        setState({ phase: "queued", commandId: body.commandId, preview });
        return;
      }
      setState({ phase: "done", result: body as RestoreResult });
    } catch (err: unknown) {
      setState({ phase: "error", message: String(err instanceof Error ? err.message : err) });
    }
  }

  // Poll command status when in queued phase
  useEffect(() => {
    if (state.phase !== "queued") return;
    const commandId = state.commandId;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch(`/api/restore/status?commandId=${encodeURIComponent(commandId)}`);
        if (!res.ok) return;
        const data = await res.json() as { status: string; result: Record<string, unknown> | null };
        if (cancelled) return;
        if (data.status === "completed" || data.status === "failed") {
          const rawResult = (data.result ?? {}) as Partial<RestoreResult>;
          setState({
            phase: "done",
            result: {
              status: data.status === "completed" ? (rawResult.status ?? "success") : "failed",
              endpoint: rawResult.endpoint ?? "",
              snapshotId,
              autoSnapshotId: rawResult.autoSnapshotId ?? "",
              items: rawResult.items ?? [],
              errors: rawResult.errors ?? [],
            },
          });
        }
      } catch {
        /* keep polling */
      }
    };

    poll();
    const interval = setInterval(poll, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [state, snapshotId]);

  const endpointLabel = (ep: string) => ENDPOINT_LABELS[ep] ?? ep;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg border border-gray-200 shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <span className="font-semibold text-gray-900 text-sm">
            {state.phase === "loading" && "Loading preview…"}
            {state.phase === "preview" && `Restore preview — ${endpointLabel(state.preview.endpoint)}`}
            {state.phase === "applying" && `Restoring — ${endpointLabel(state.preview.endpoint)}`}
            {state.phase === "queued" && `Waiting for agent — ${endpointLabel(state.preview.endpoint)}`}
            {state.phase === "done" && (
              state.result.noChanges ? "No changes needed" :
              state.result.status === "success" ? "Restore complete" :
              state.result.status === "partial" ? "Restore partial" : "Restore failed"
            )}
            {state.phase === "queued" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 py-2">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                <span className="text-sm text-gray-700">Waiting for agent to pick up this command…</span>
              </div>
              <p className="text-xs text-gray-500">
                The agent polls on its configured interval (default 15 min). This window will update automatically when the agent reports back.
              </p>
            </div>
          )}

          {state.phase === "error" && (state.message === "agent_restore_pending" ? "Restore via Agent" : "Error")}
          </span>
          {state.phase !== "applying" && state.phase !== "queued" && (
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">&times;</button>
          )}
        </div>

        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {state.phase === "loading" && (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {state.phase === "preview" && (() => {
            const { preview } = state;
            return (
              <div className="space-y-4">
                <p className="text-xs text-gray-400">
                  Snapshot captured: {new Date(preview.capturedAt).toLocaleString("en-AU")}
                </p>
                {preview.untestedEndpoint && (
                  <div className="flex gap-2 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-xs text-yellow-800">
                    <span className="shrink-0">⚠️</span>
                    <span>
                      This endpoint has not been write-tested against a live controller.
                      The restore code is in place — verify the result after applying.
                    </span>
                  </div>
                )}
                {preview.noChanges ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    The controller already matches this snapshot. Nothing to restore.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {preview.toCreate.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          Will recreate ({preview.toCreate.length})
                        </p>
                        <ul className="space-y-1">
                          {preview.toCreate.map((item) => (
                            <li key={item.objectId} className="flex items-center gap-2 text-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                              <span className="text-gray-800">{item.objectName}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {preview.toUpdate.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          Will update ({preview.toUpdate.length})
                        </p>
                        <ul className="space-y-1">
                          {preview.toUpdate.map((item) => (
                            <li key={item.objectId} className="flex items-center gap-2 text-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                              <span className="text-gray-800">{item.objectName}</span>
                              {item.changedFields.length > 0 && (
                                <span className="text-xs text-gray-400">
                                  ({item.changedFields.join(", ")})
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {preview.toDelete.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          Will remove ({preview.toDelete.length})
                        </p>
                        <ul className="space-y-1">
                          {preview.toDelete.map((item) => (
                            <li key={item.objectId} className="flex items-center gap-2 text-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                              <span className="text-gray-800">{item.objectName}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {state.phase === "applying" && (
            <div className="flex items-center gap-3 py-6">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
              <span className="text-sm text-gray-600">Applying restore…</span>
            </div>
          )}

          {state.phase === "done" && (() => {
            const { result } = state;
            if (result.noChanges) {
              return (
                <p className="text-sm text-gray-500 py-2">
                  The controller already matches this snapshot.
                </p>
              );
            }
            return (
              <div className="space-y-3">
                {result.status === "success" && (
                  <div className="flex gap-2 bg-green-50 border border-green-200 rounded px-3 py-2 text-xs text-green-800">
                    <span>✓</span>
                    <span>
                      Restore complete. Pre-restore snapshot saved
                      {result.autoSnapshotId ? ` (ID: ${result.autoSnapshotId.slice(0, 8)}…)` : ""} —
                      you can restore to it if needed.
                    </span>
                  </div>
                )}
                {result.status === "partial" && (
                  <div className="flex gap-2 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-xs text-yellow-800">
                    <span>⚠️</span>
                    <span>Restore partially succeeded. Review errors below.</span>
                  </div>
                )}
                {result.status === "failed" && (
                  <div className="flex gap-2 bg-red-50 border border-red-200 rounded px-3 py-2 text-xs text-red-800">
                    <span>✗</span>
                    <span>Restore failed. No changes were applied.</span>
                  </div>
                )}
                {result.items.length > 0 && (
                  <ul className="space-y-1">
                    {result.items.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.status === "ok" ? "bg-green-500" : "bg-red-400"}`} />
                        <span className={item.status === "ok" ? "text-gray-700" : "text-red-700"}>
                          {item.action === "create" ? "Created" : item.action === "update" ? "Updated" : "Removed"}: {item.objectName}
                          {item.error && <span className="text-xs text-gray-400 ml-1">({item.error})</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {result.errors.length > 0 && (
                  <div className="bg-red-50 border border-red-100 rounded p-3">
                    <p className="text-xs font-medium text-red-700 mb-1">Errors</p>
                    <ul className="space-y-1">
                      {result.errors.map((e, i) => (
                        <li key={i} className="text-xs text-red-600">{e}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })()}

          {state.phase === "queued" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 py-2">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                <span className="text-sm text-gray-700">Waiting for agent to pick up this command…</span>
              </div>
              <p className="text-xs text-gray-500">
                The agent polls on its configured interval (default 15 min). This window will update automatically when the agent reports back.
              </p>
            </div>
          )}

          {state.phase === "error" && (
            <div className={state.message === "agent_restore_pending" ? "bg-blue-50 border border-blue-200 rounded px-3 py-3 text-sm text-blue-800" : "bg-red-50 border border-red-200 rounded px-3 py-3 text-sm text-red-800"}>
              {state.message === "agent_restore_pending"
                ? "Restore for agent-connected controllers is coming in the next update. The agent command channel is currently in development."
                : state.message}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
          {state.phase === "preview" && !state.preview.noChanges && (
            <button
              onClick={() => handleConfirm(state.preview)}
              className="px-4 py-2 bg-[#006FFF] text-white text-sm rounded hover:bg-blue-600 transition-colors"
            >
              Confirm restore
            </button>
          )}
          {state.phase !== "applying" && state.phase !== "queued" && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors"
            >
              {state.phase === "done" || state.phase === "error" ? "Close" : "Cancel"}
            </button>
          )}
          {state.phase === "queued" && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors"
            >
              Run in background
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
