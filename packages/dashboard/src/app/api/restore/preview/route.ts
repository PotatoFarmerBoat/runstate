import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserByEntraId, getSnapshotController } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { previewEndpointRestore } from "@runstate/restore";
import type { RestoreConfig } from "@runstate/restore";

export async function GET(request: Request): Promise<NextResponse> {
  const session = await getServerSession(authOptions);
  const entraOid = session?.user?.entraObjectId;
  if (!entraOid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getUserByEntraId(entraOid);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const snapshotId = searchParams.get("snapshotId");
  if (!snapshotId) return NextResponse.json({ error: "snapshotId required" }, { status: 400 });

  const row = await getSnapshotController(snapshotId, user.msp_tenant_id);
  if (!row) return NextResponse.json({ error: "Snapshot not found" }, { status: 404 });
  if (row.connection_type === "agent") {
    return NextResponse.json({ error: "agent_restore_pending" }, { status: 501 });
  }
  if (!row.username || !row.password_enc) {
    return NextResponse.json({ error: "Controller credentials not configured" }, { status: 404 });
  }

  const blobConn = process.env.AZURE_STORAGE_CONNECTION_STRING ?? "";
  const pgConn = process.env.DATABASE_URL ?? "";
  if (!blobConn || !pgConn) {
    return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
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

  try {
    const preview = await previewEndpointRestore(config, snapshotId);
    if (!preview) return NextResponse.json({ error: "Snapshot not found in storage" }, { status: 404 });
    return NextResponse.json(preview);
  } catch (err) {
    console.error("[restore/preview]", err);
    return NextResponse.json(
      { error: String(err instanceof Error ? err.message : err) },
      { status: 500 }
    );
  }
}
