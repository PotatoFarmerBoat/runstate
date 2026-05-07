import { randomUUID } from "node:crypto";
import { getEndpoint } from "@unifi-config-guard/connector";
import {
  buildBlobPath,
  sha256,
  writeSnapshot,
  insertSnapshotMetadata,
  type SnapshotEnvelope,
} from "@unifi-config-guard/storage";
import type { RestoreConfig } from "./types.js";

const RETENTION_DAYS = 90;

/**
 * Captures a "pre-restore" snapshot of the current live state of an endpoint.
 * This is the undo point — taken immediately before any writes are made.
 *
 * Returns the snapshot ID so it can be recorded in the RestoreResult.
 */
export async function captureAutoSnapshot(
  config: RestoreConfig,
  session: { cookie: string; csrfToken: string },
  endpoint: string
): Promise<string> {
  const data = await getEndpoint(
    {
      host: config.credentials.host,
      username: config.credentials.username,
      password: config.credentials.password,
      site: config.credentials.site ?? "default",
    },
    session,
    endpoint
  );

  const capturedAt = new Date();
  const expiresAt = new Date(capturedAt.getTime() + RETENTION_DAYS * 86400_000);
  const snapshotId = randomUUID();
  const payloadJson = JSON.stringify(data);
  const hash = sha256(payloadJson);
  const blobPath = buildBlobPath(config.controllerId, endpoint, capturedAt);

  const envelope: SnapshotEnvelope = {
    schema_version: "1.0",
    snapshot_id: snapshotId,
    captured_at: capturedAt.toISOString(),
    msp_tenant_id: config.mspTenantId,
    client_site_id: config.clientSiteId,
    controller: {
      id: config.controllerId,
      host: config.credentials.host,
      site: config.credentials.site ?? "default",
    },
    endpoint,
    snapshot_type: "pre-restore",
    integrity: { algorithm: "sha256", hash },
    payload: data,
  };

  await writeSnapshot(
    config.blobConnectionString,
    config.containerName,
    blobPath,
    envelope
  );

  await insertSnapshotMetadata(config.pgConnectionString, {
    id: snapshotId,
    controllerId: config.controllerId,
    clientSiteId: config.clientSiteId,
    mspTenantId: config.mspTenantId,
    endpoint,
    capturedAt,
    blobPath,
    payloadHash: hash,
    isChangeTriggered: true,
    expiresAt,
  });

  return snapshotId;
}
