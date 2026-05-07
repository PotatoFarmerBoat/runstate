import { login, getEndpoint } from "@unifi-config-guard/connector";
import { readSnapshot } from "@unifi-config-guard/storage";
import { buildRestorePreview } from "./preview.js";
import { captureAutoSnapshot } from "./auto-snapshot.js";
import { fetchSnapshot } from "./snapshot-fetch.js";
import {
  putObject,
  postObject,
  deleteObject,
  putSetting,
} from "./write-client.js";
import type {
  RestoreConfig,
  RestorePreview,
  RestoreResult,
  RestoreResultItem,
  RestoreStatus,
} from "./types.js";

/**
 * Returns a preview of what restoring a snapshot will do.
 * No writes are made. Show this to the operator before calling applyEndpointRestore.
 */
export async function previewEndpointRestore(
  config: RestoreConfig,
  snapshotId: string
): Promise<RestorePreview | undefined> {
  const snapshot = await fetchSnapshot(
    {
      blobConnectionString: config.blobConnectionString,
      pgConnectionString: config.pgConnectionString,
      containerName: config.containerName,
    },
    snapshotId
  );
  if (snapshot === undefined) return undefined;

  const session = await login({
    host: config.credentials.host,
    username: config.credentials.username,
    password: config.credentials.password,
    site: config.credentials.site ?? "default",
  });

  const currentData = await getEndpoint(
    {
      host: config.credentials.host,
      username: config.credentials.username,
      password: config.credentials.password,
      site: config.credentials.site ?? "default",
    },
    session,
    snapshot.endpoint
  );

  return buildRestorePreview(snapshot, currentData as Record<string, unknown>[]);
}

/**
 * Applies an endpoint restore.
 *
 * Order of operations:
 *   1. Capture a pre-restore auto-snapshot (the undo point)
 *   2. Apply deletes first (free constraint space, e.g. duplicate VLAN IDs)
 *   3. Apply updates
 *   4. Apply creates
 *
 * Returns a RestoreResult describing every action taken and any errors.
 * A "partial" status means some items succeeded and some failed — the caller
 * must decide whether to surface this as an error requiring manual cleanup.
 */
export async function applyEndpointRestore(
  config: RestoreConfig,
  snapshotId: string,
  preview: RestorePreview
): Promise<RestoreResult> {
  const errors: string[] = [];
  const items: RestoreResultItem[] = [];

  // Step 1: auto-snapshot (undo point)
  const session = await login({
    host: config.credentials.host,
    username: config.credentials.username,
    password: config.credentials.password,
    site: config.credentials.site ?? "default",
  });

  let autoSnapshotId: string;
  try {
    autoSnapshotId = await captureAutoSnapshot(config, session, preview.endpoint);
  } catch (err) {
    return {
      status: "failed",
      endpoint: preview.endpoint,
      snapshotId,
      autoSnapshotId: "",
      items: [],
      errors: [`Failed to capture pre-restore snapshot: ${String(err)}`],
    };
  }

  const writeConfig = {
    host: config.credentials.host,
    site: config.credentials.site ?? "default",
    session,
  };

  const snapshot = await fetchSnapshot(
    {
      blobConnectionString: config.blobConnectionString,
      pgConnectionString: config.pgConnectionString,
      containerName: config.containerName,
    },
    snapshotId
  );

  if (snapshot === undefined) {
    return {
      status: "failed",
      endpoint: preview.endpoint,
      snapshotId,
      autoSnapshotId,
      items: [],
      errors: ["Snapshot not found — cannot apply restore"],
    };
  }

  const snapshotObjects = Array.isArray(snapshot.payload)
    ? (snapshot.payload as Record<string, unknown>[])
    : [snapshot.payload as Record<string, unknown>];

  const snapshotById = new Map(
    snapshotObjects.map((o) => [
      (o["_id"] as string | undefined) ?? (o["key"] as string | undefined) ?? "",
      o,
    ])
  );

  const isSetting = preview.endpoint === "/rest/setting";

  // Step 2: deletes
  for (const item of preview.toDelete) {
    const res = await deleteObject(writeConfig, preview.endpoint, item.objectId);
    if (res.ok) {
      items.push({ action: "delete", objectId: item.objectId, objectName: item.objectName, status: "ok" });
    } else {
      const msg = `DELETE ${item.objectName} (${item.objectId}) failed: ${res.error ?? "unknown"}`;
      items.push({ action: "delete", objectId: item.objectId, objectName: item.objectName, status: "error", error: msg });
      errors.push(msg);
    }
  }

  // Step 3: updates
  for (const item of preview.toUpdate) {
    const obj = isSetting
      ? snapshotObjects.find((o) => (o["key"] as string | undefined) === item.settingKey)
      : snapshotById.get(item.objectId);

    if (obj === undefined) {
      const msg = `UPDATE ${item.objectName}: object not found in snapshot`;
      items.push({ action: "update", objectId: item.objectId, objectName: item.objectName, status: "error", error: msg });
      errors.push(msg);
      continue;
    }

    const res = isSetting && item.settingKey !== undefined
      ? await putSetting(writeConfig, item.settingKey, obj)
      : await putObject(writeConfig, preview.endpoint, item.objectId, obj);

    if (res.ok) {
      items.push({ action: "update", objectId: item.objectId, objectName: item.objectName, status: "ok" });
    } else {
      const msg = `UPDATE ${item.objectName} (${item.objectId}) failed: ${res.error ?? "unknown"}`;
      items.push({ action: "update", objectId: item.objectId, objectName: item.objectName, status: "error", error: msg });
      errors.push(msg);
    }
  }

  // Step 4: creates
  for (const item of preview.toCreate) {
    const obj = snapshotById.get(item.objectId);
    if (obj === undefined) {
      const msg = `CREATE ${item.objectName}: object not found in snapshot`;
      items.push({ action: "create", objectId: item.objectId, objectName: item.objectName, status: "error", error: msg });
      errors.push(msg);
      continue;
    }

    const res = await postObject(writeConfig, preview.endpoint, obj);

    if (res.ok) {
      const createdId = (res.data?.[0] as Record<string, unknown> | undefined)?.["_id"] as string | undefined;
      items.push({ action: "create", objectId: createdId ?? item.objectId, objectName: item.objectName, status: "ok" });
    } else {
      const msg = `CREATE ${item.objectName} failed: ${res.error ?? "unknown"}`;
      items.push({ action: "create", objectId: item.objectId, objectName: item.objectName, status: "error", error: msg });
      errors.push(msg);
    }
  }

  const hasErrors = errors.length > 0;
  const hasSuccesses = items.some((i) => i.status === "ok");
  const status: RestoreStatus = hasErrors
    ? hasSuccesses
      ? "partial"
      : "failed"
    : "success";

  return {
    status,
    endpoint: preview.endpoint,
    snapshotId,
    autoSnapshotId,
    items,
    errors,
  };
}
