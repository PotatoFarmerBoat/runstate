import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import { previewEndpointRestore } from "@unifi-config-guard/restore";
import { getControllerForRestore } from "../restoreDb.js";

app.http("restorePreview", {
  methods: ["GET"],
  authLevel: "function",
  route: "restore/preview",
  handler: async (req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> => {
    const snapshotId = req.query.get("snapshotId");
    if (!snapshotId) {
      return { status: 400, jsonBody: { error: "snapshotId query parameter is required" } };
    }

    context.log("restorePreview called for snapshotId:", snapshotId);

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

    const preview = await previewEndpointRestore(
      {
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
      },
      snapshotId
    );

    if (!preview) {
      return { status: 404, jsonBody: { error: "Snapshot payload could not be loaded" } };
    }

    return { status: 200, jsonBody: preview };
  },
});
