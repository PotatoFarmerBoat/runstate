import { readSnapshot, getLastSnapshot } from "@runstate/storage";
import { fetchSnapshot, buildRestorePreview, stripForPut, stripForPost } from "@runstate/restore";
import type { RestorePreview } from "@runstate/restore";
import { randomUUID } from "node:crypto";
import { getPool } from "./db";

// Source of truth: packages/connector/src/endpoints.ts PHASE1_ENDPOINTS.
// Derived — update there first.

interface HttpDescriptor {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  body?: Record<string, unknown>;
  label: string;
}

interface AgentRestoreParams {
  snapshotId: string;
  controllerId: string;
  blobContainer: string;
  blobConn: string;
  pgConn: string;
}

interface PreviewAndDescriptors {
  preview: RestorePreview;
  descriptors: HttpDescriptor[];
  autoSnapshotId: string;
  endpoint: string;
}

function descriptorsFromPreview(
  preview: RestorePreview,
  snapshotObjects: Record<string, unknown>[]
): HttpDescriptor[] {
  const endpoint = preview.endpoint;
  const isSetting = endpoint === "/rest/setting";

  const snapshotById = new Map(
    snapshotObjects.map((o) => [
      (o["_id"] as string | undefined) ?? (o["key"] as string | undefined) ?? "",
      o,
    ])
  );

  const descriptors: HttpDescriptor[] = [];

  for (const item of preview.toDelete) {
    descriptors.push({
      method: "DELETE",
      path: `${endpoint}/${item.objectId}`,
      label: `DELETE ${item.objectName}`,
    });
  }

  for (const item of preview.toUpdate) {
    const obj = isSetting
      ? snapshotObjects.find((o) => (o["key"] as string | undefined) === item.settingKey)
      : snapshotById.get(item.objectId);
    if (!obj) continue;

    if (isSetting && item.settingKey !== undefined) {
      descriptors.push({
        method: "PUT",
        path: `/rest/setting/${item.settingKey}`,
        body: stripForPut("/rest/setting", obj),
        label: `UPDATE setting ${item.settingKey}`,
      });
    } else {
      descriptors.push({
        method: "PUT",
        path: `${endpoint}/${item.objectId}`,
        body: stripForPut(endpoint, obj),
        label: `UPDATE ${item.objectName}`,
      });
    }
  }

  for (const item of preview.toCreate) {
    const obj = snapshotById.get(item.objectId);
    if (!obj) continue;
    descriptors.push({
      method: "POST",
      path: endpoint,
      body: stripForPost(endpoint, obj),
      label: `CREATE ${item.objectName}`,
    });
  }

  return descriptors;
}

export async function previewAgentRestore(params: AgentRestoreParams): Promise<PreviewAndDescriptors | { error: string }> {
  const { snapshotId, controllerId, blobContainer, blobConn, pgConn } = params;

  const targetSnapshot = await fetchSnapshot(
    { blobConnectionString: blobConn, pgConnectionString: pgConn, containerName: blobContainer },
    snapshotId
  );
  if (!targetSnapshot) return { error: "Snapshot not found" };

  const endpoint = targetSnapshot.endpoint;

  const latest = await getLastSnapshot(pgConn, controllerId, endpoint);
  if (!latest) return { error: "No baseline snapshot found for this endpoint — agent has not ingested yet" };

  const latestEnvelope = await readSnapshot(blobConn, blobContainer, latest.blobPath);
  const currentData = Array.isArray(latestEnvelope.payload)
    ? (latestEnvelope.payload as Record<string, unknown>[])
    : [latestEnvelope.payload as Record<string, unknown>];

  const preview = buildRestorePreview(targetSnapshot, currentData);

  const snapshotObjects = Array.isArray(targetSnapshot.payload)
    ? (targetSnapshot.payload as Record<string, unknown>[])
    : [targetSnapshot.payload as Record<string, unknown>];

  const descriptors = descriptorsFromPreview(preview, snapshotObjects);

  return { preview, descriptors, autoSnapshotId: latest.id, endpoint };
}

export async function queueAgentRestore(
  params: AgentRestoreParams & { mspTenantId: string }
): Promise<{ commandId: string; preview: RestorePreview } | { error: string }> {
  const result = await previewAgentRestore(params);
  if ("error" in result) return result;

  const { preview, descriptors, autoSnapshotId, endpoint } = result;
  if (preview.noChanges) return { error: "noChanges" };

  const commandId = randomUUID();
  const payload = {
    snapshotId: params.snapshotId,
    endpoint,
    requests: descriptors,
    autoSnapshotId,
  };

  const db = getPool();
  await db.query(
    `INSERT INTO agent_commands (id, controller_id, msp_tenant_id, command_type, payload)
     VALUES ($1, $2, $3, $4, $5)`,
    [commandId, params.controllerId, params.mspTenantId, "restore", JSON.stringify(payload)]
  );

  return { commandId, preview };
}

export interface CommandStatusRow {
  id: string;
  status: string;
  result: Record<string, unknown> | null;
  completed_at: Date | null;
  queued_at: Date;
  fetched_at: Date | null;
}

export async function getCommandStatus(
  commandId: string,
  mspTenantId: string
): Promise<CommandStatusRow | null> {
  const db = getPool();
  const res = await db.query<CommandStatusRow>(
    `SELECT id, status, result, completed_at, queued_at, fetched_at
     FROM agent_commands
     WHERE id = $1 AND msp_tenant_id = $2`,
    [commandId, mspTenantId]
  );
  return res.rows[0] ?? null;
}
