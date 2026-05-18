import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import { diffPollResults, enrichWithSemantics } from "@runstate/diff-engine";
import {
  buildBlobPath,
  sha256,
  writeSnapshot,
  readSnapshot,
  insertSnapshotMetadata,
  insertChangeEvent,
  markAlertSent,
  getLastSnapshot,
  type SnapshotEnvelope,
} from "@runstate/storage";
import { sendSlackAlert } from "@runstate/alerts";
import { randomUUID } from "node:crypto";
import { resolveAgentToken, updateAgentLastPolledAt, updateAgentTelemetry } from "../agentDb.js";
import { fetchAndMarkQueued } from "../agentCommandsDb.js";

const ALERT_SEVERITIES = new Set(["critical", "warning"]);

interface IngestBody {
  polledAt: string;
  endpoints: Record<string, { data: unknown[] }>;
  telemetry?: Record<string, unknown>;
}

// Source of truth: packages/agent/src/constants.ts AGENT_INGEST_PATH ("/api/agent/ingest").
// Azure Functions framework prepends /api/, so route literal is "agent/ingest" (no leading slash).
// Derived — update there first.
app.http("agentIngest", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "agent/ingest",
  handler: async (req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> => {
    // Extract and validate Bearer token
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return { status: 401, jsonBody: { error: "Missing Bearer token" } };
    }

    const controller = await resolveAgentToken(token);
    if (!controller) {
      return { status: 401, jsonBody: { error: "Invalid agent token" } };
    }

    const { controllerId, clientSiteId, mspTenantId, host, blobContainer, retentionDays } = controller;

    // Parse and validate body
    let body: IngestBody;
    try {
      body = await req.json() as IngestBody;
    } catch {
      return { status: 400, jsonBody: { error: "Invalid JSON body" } };
    }

    if (!body.polledAt || !body.endpoints || typeof body.endpoints !== "object") {
      return { status: 400, jsonBody: { error: "Missing polledAt or endpoints" } };
    }

    const capturedAt = new Date(body.polledAt);
    if (isNaN(capturedAt.getTime())) {
      return { status: 400, jsonBody: { error: "Invalid polledAt timestamp" } };
    }

    const blobConn = process.env["AZURE_STORAGE_CONNECTION_STRING"] ?? "";
    const pgConn = process.env["PG_CONNECTION_STRING"] ?? "";
    const slackWebhookUrl = process.env["SLACK_WEBHOOK_URL"] ?? "";

    if (!blobConn || !pgConn) {
      context.error("agentIngest: missing storage or DB connection string");
      return { status: 500, jsonBody: { error: "Server configuration error" } };
    }

    const expiresAt = new Date(capturedAt.getTime() + retentionDays * 86400_000);

    // Load previous snapshots before writing new ones
    const previousEndpoints: Record<string, { snapshotId: string; data: unknown[] }> = {};
    for (const endpoint of Object.keys(body.endpoints)) {
      const last = await getLastSnapshot(pgConn, controllerId, endpoint);
      if (last !== undefined) {
        const envelope = await readSnapshot(blobConn, blobContainer, last.blobPath);
        previousEndpoints[endpoint] = { snapshotId: last.id, data: envelope.payload as unknown[] };
      }
    }

    // Write new snapshot blobs and metadata
    const snapshotIds: Record<string, string> = {};
    for (const [endpoint, { data }] of Object.entries(body.endpoints)) {
      const snapshotId = randomUUID();
      const payloadJson = JSON.stringify(data);
      const hash = sha256(payloadJson);
      const blobPath = buildBlobPath(controllerId, endpoint, capturedAt);

      const envelope: SnapshotEnvelope = {
        schema_version: "1.0",
        snapshot_id: snapshotId,
        captured_at: capturedAt.toISOString(),
        msp_tenant_id: mspTenantId,
        client_site_id: clientSiteId,
        controller: { id: controllerId, host, site: "default" },
        endpoint,
        snapshot_type: "baseline",
        integrity: { algorithm: "sha256", hash },
        payload: data,
      };

      await writeSnapshot(blobConn, blobContainer, blobPath, envelope);
      await insertSnapshotMetadata(pgConn, {
        id: snapshotId,
        controllerId,
        clientSiteId,
        mspTenantId,
        endpoint,
        capturedAt,
        blobPath,
        payloadHash: hash,
        isChangeTriggered: false,
        expiresAt,
      });
      snapshotIds[endpoint] = snapshotId;
    }

    // Diff against previous snapshots and dispatch alerts
    let changeCount = 0;
    if (Object.keys(previousEndpoints).length > 0) {
      const previousPoll = {
        host,
        site: "default",
        polledAt: body.polledAt,
        endpoints: Object.fromEntries(
          Object.entries(previousEndpoints).map(([ep, prev]) => [
            ep,
            { endpoint: ep, data: prev.data, fetchedAt: body.polledAt },
          ])
        ),
      };

      const currentPoll = {
        host,
        site: "default",
        polledAt: body.polledAt,
        endpoints: Object.fromEntries(
          Object.entries(body.endpoints).map(([ep, { data }]) => [
            ep,
            { endpoint: ep, data, fetchedAt: body.polledAt },
          ])
        ),
      };

      const semanticDiff = enrichWithSemantics(diffPollResults(previousPoll, currentPoll));

      if (semanticDiff.hasChanges) {
        for (const endpointDiff of semanticDiff.endpointDiffs) {
          for (const change of endpointDiff.changes) {
            changeCount++;
            const prev = previousEndpoints[endpointDiff.endpoint];
            const changeEventId = await insertChangeEvent(pgConn, {
              controllerId,
              clientSiteId,
              mspTenantId,
              endpoint: endpointDiff.endpoint,
              detectedAt: capturedAt,
              snapshotBeforeId: prev?.snapshotId,
              snapshotAfterId: snapshotIds[endpointDiff.endpoint],
              semanticDescription: change.semanticDescription,
              severity: change.severity,
              objectName: change.objectName,
              objectId: change.objectId,
              changeType: change.type,
              changedFields: change.changedFields,
              beforeValues: change.beforeValues,
              afterValues: change.afterValues,
            });

            if (slackWebhookUrl && ALERT_SEVERITIES.has(change.severity)) {
              try {
                await sendSlackAlert({
                  webhookUrl: slackWebhookUrl,
                  severity: change.severity as "critical" | "warning",
                  semanticDescription: change.semanticDescription,
                  controllerHost: host,
                  endpoint: endpointDiff.endpoint,
                  objectName: change.objectName,
                  changeType: change.type,
                  detectedAt: capturedAt,
                });
                await markAlertSent(pgConn, changeEventId);
              } catch (alertErr) {
                context.error(`agentIngest: Slack alert failed: ${String(alertErr)}`);
              }
            }
          }
        }
      } else {
        context.log(`agentIngest: no changes detected for ${host}`);
      }
    } else {
      context.log(`agentIngest: first ingest for ${host} — baseline snapshots written`);
    }

    await updateAgentLastPolledAt(controllerId);

    if (body.telemetry && typeof body.telemetry === "object") {
      await updateAgentTelemetry(controllerId, body.telemetry);
    }

    const commands = await fetchAndMarkQueued(controllerId);

    return {
      status: 200,
      jsonBody: { received: true, changeCount, commands },
    };
  },
});
