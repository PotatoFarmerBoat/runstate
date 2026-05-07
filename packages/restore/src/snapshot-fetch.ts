import {
  readSnapshot,
  getSnapshotById,
} from "@unifi-config-guard/storage";
import type { SnapshotEnvelope } from "@unifi-config-guard/storage";

export interface SnapshotFetchConfig {
  blobConnectionString: string;
  pgConnectionString: string;
  containerName: string;
}

/**
 * Fetches a snapshot envelope by its UUID.
 * Looks up the blob path in PostgreSQL, then reads the envelope from Blob Storage.
 * Returns undefined if the snapshot ID is not found in the catalog.
 */
export async function fetchSnapshot(
  config: SnapshotFetchConfig,
  snapshotId: string
): Promise<SnapshotEnvelope | undefined> {
  const meta = await getSnapshotById(config.pgConnectionString, snapshotId);
  if (meta === undefined) return undefined;

  return readSnapshot(
    config.blobConnectionString,
    config.containerName,
    meta.blobPath
  );
}
