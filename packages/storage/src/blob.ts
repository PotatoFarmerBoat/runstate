import { BlobServiceClient } from "@azure/storage-blob";
import { createHash } from "node:crypto";

export interface SnapshotEnvelope {
  schema_version: string;
  snapshot_id: string;
  captured_at: string;
  msp_tenant_id: string;
  client_site_id: string;
  controller: {
    id: string;
    host: string;
    site: string;
  };
  endpoint: string;
  snapshot_type: "baseline" | "change" | "pre-restore";
  integrity: {
    algorithm: "sha256";
    hash: string;
  };
  payload: unknown;
}

export function buildBlobPath(
  controllerId: string,
  endpoint: string,
  capturedAt: Date
): string {
  const slug = endpoint.replace(/\//g, "_").replace(/^_/, "");
  const ts = capturedAt.toISOString().replace(/[:.]/g, "-");
  return `snapshots/${controllerId}/${slug}/${ts}.json`;
}

export function sha256(data: string): string {
  return createHash("sha256").update(data).digest("hex");
}

export async function writeSnapshot(
  connectionString: string,
  containerName: string,
  blobPath: string,
  envelope: SnapshotEnvelope
): Promise<void> {
  const client = BlobServiceClient.fromConnectionString(connectionString);
  const container = client.getContainerClient(containerName);
  await container.createIfNotExists();
  const blob = container.getBlockBlobClient(blobPath);
  const content = JSON.stringify(envelope);
  await blob.upload(content, Buffer.byteLength(content), {
    blobHTTPHeaders: { blobContentType: "application/json" },
  });
}

export async function readSnapshot(
  connectionString: string,
  containerName: string,
  blobPath: string
): Promise<SnapshotEnvelope> {
  const client = BlobServiceClient.fromConnectionString(connectionString);
  const container = client.getContainerClient(containerName);
  const blob = container.getBlockBlobClient(blobPath);
  const download = await blob.download();
  const chunks: Buffer[] = [];
  for await (const chunk of download.readableStreamBody as AsyncIterable<Buffer>) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString()) as SnapshotEnvelope;
}
