import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId, getSnapshotController } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { previewEndpointRestore, applyEndpointRestore } from "@runstate/restore";
import { queueAgentRestore } from "@/lib/agentCommands";
import type { RestoreConfig } from "@runstate/restore";

export async function POST(request: Request): Promise<NextResponse> {
  const session = await getServerSession(authOptions);
  const entraOid = session?.user?.entraObjectId;
  if (!entraOid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getUserByEntraId(entraOid);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const body = await request.json() as { snapshotId?: string };
  const { snapshotId } = body;
  if (!snapshotId) return NextResponse.json({ error: "snapshotId required" }, { status: 400 });

  const row = await getSnapshotController(snapshotId, user.msp_tenant_id);
  if (!row) return NextResponse.json({ error: "Snapshot not found" }, { status: 404 });
  const blobConn = process.env.AZURE_STORAGE_CONNECTION_STRING ?? "";
  const pgConn = process.env.DATABASE_URL ?? "";
  if (!blobConn || !pgConn) {
    return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
  }

  if (row.connection_type === "agent") {
    const queued = await queueAgentRestore({
      snapshotId,
      controllerId: row.controller_id,
      mspTenantId: row.msp_tenant_id,
      blobContainer: row.blob_container,
      blobConn,
      pgConn,
    });
    if ("error" in queued) {
      if (queued.error === "noChanges") {
        return NextResponse.json({ status: "success", noChanges: true });
      }
      return NextResponse.json({ error: queued.error }, { status: 400 });
    }
    return NextResponse.json({
      status: "queued",
      commandId: queued.commandId,
      preview: queued.preview,
    });
  }

  if (!row.username || !row.password_enc) {
    return NextResponse.json({ error: "Controller credentials not configured" }, { status: 404 });
  }

  const config: RestoreConfig = {
    credentials: {
      host: row.host,
      username: row.username,
      password: decrypt(row.password_enc),
      site: "default",
    },
    blobConnectionString: blobConn,
    pgConnectionString: pgConn,
    containerName: row.blob_container,
    controllerId: row.controller_id,
    clientSiteId: row.client_site_id,
    mspTenantId: row.msp_tenant_id,
  };

  // Always regenerate preview server-side — never trust client-provided data
  const preview = await previewEndpointRestore(config, snapshotId);
  if (!preview) return NextResponse.json({ error: "Snapshot not found in storage" }, { status: 404 });
  if (preview.noChanges) {
    return NextResponse.json({ status: "success", noChanges: true, endpoint: preview.endpoint });
  }

  const result = await applyEndpointRestore(config, snapshotId, preview);
  return NextResponse.json(result, { status: result.status === "failed" ? 500 : 200 });
}
