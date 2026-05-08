import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import { previewEndpointRestore, applyEndpointRestore } from "@unifi-config-guard/restore";
import { getControllerForRestore } from "../restoreDb.js";

interface ApplyRequestBody {
  snapshotId: string;
}

app.http("restoreApply", {
  methods: ["POST"],
  authLevel: "function",
  route: "restore/apply",
  handler: async (req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> => {
    let body: ApplyRequestBody;
    try {
      body = (await req.json()) as ApplyRequestBody;
    } catch {
      return { status: 400, jsonBody: { error: "Request body must be valid JSON" } };
    }

    const { snapshotId } = body;
    if (!snapshotId || typeof snapshotId !== "string") {
      return { status: 400, jsonBody: { error: "snapshotId is required" } };
    }

    context.log("restoreApply called for snapshotId:", snapshotId);

    const blobConn = process.env["AZURE_STORAGE_CONNECTION_STRING"] ?? "";
    const pgConn = process.env["PG_CONNECTION_STRING"] ?? "";

    if (!blobConn || !pgConn) {
      context.error("Missing AZURE_STORAGE_CONNECTION_STRING or PG_CONNECTION_STRING");
      return { status: 500, jsonBody: { error: "Server configuration error" } };
    }

    const ctrl = await getControllerForRestore(snapshotId);
    if (!ctrl) {
      return { status: 404, jsonBody: { error: "Snapshot not found or controller has no credentials" } };
    }

    const restoreConfig = {
      credentials: {
        host: ctrl.host,
        username: ctrl.username,
        password: ctrl.password,
        site: ctrl.site,
      },
      blobConnectionString: blobConn,
      pgConnectionString: pgConn,
      containerName: ctrl.blobContainer,
      controllerId: ctrl.controllerId,
      clientSiteId: ctrl.clientSiteId,
      mspTenantId: ctrl.mspTenantId,
    };

    // Re-generate preview server-side — never trust client-provided preview data
    const preview = await previewEndpointRestore(restoreConfig, snapshotId);
    if (!preview) {
      return { status: 404, jsonBody: { error: "Snapshot payload could not be loaded" } };
    }

    if (preview.noChanges) {
      return { status: 200, jsonBody: { status: "success", message: "No changes to apply — current state matches snapshot" } };
    }

    context.log(
      `Applying restore: ${preview.toCreate.length} create, ${preview.toUpdate.length} update, ${preview.toDelete.length} delete on ${preview.endpoint}`
    );

    const result = await applyEndpointRestore(restoreConfig, snapshotId, preview);

    context.log(`Restore complete: status=${result.status}, errors=${result.errors.length}`);

    return { status: result.status === "failed" ? 500 : 200, jsonBody: result };
  },
});
