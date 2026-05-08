import { app, type Timer, type InvocationContext } from "@azure/functions";
import { pollController } from "@unifi-config-guard/connector";
import { diffPollResults, enrichWithSemantics } from "@unifi-config-guard/diff-engine";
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
} from "@unifi-config-guard/storage";
import { sendSlackAlert } from "@unifi-config-guard/alerts";
import { randomUUID } from "node:crypto";
import { getActiveControllers, updateLastPolledAt, type ActiveController } from "../pollerDb.js";

const ALERT_SEVERITIES = new Set(["critical", "warning"]);

async function pollSingleController(
  controller: ActiveController,
  blobConn: string,
  pgConn: string,
  slackWebhookUrl: string,
  context: InvocationContext
): Promise<void> {
  const { controllerId, clientSiteId, mspTenantId, blobContainer, retentionDays } = controller;
  const credentials = {
    host: controller.host,
    username: controller.username,
    password: controller.password,
    site: controller.site,
  };

  context.log(`  Polling ${controller.host} (${controllerId})`);

  const current = await pollController(credentials);
  const capturedAt = new Date();
  const expiresAt = new Date(capturedAt.getTime() + retentionDays * 86400_000);

  // Load previous snapshots BEFORE writing new ones
  const previousEndpoints: Record<string, { snapshotId: string; data: unknown[] }> = {};
  for (const endpoint of Object.keys(current.endpoints)) {
    const last = await getLastSnapshot(pgConn, controllerId, endpoint);
    if (last !== undefined) {
      const envelope = await readSnapshot(blobConn, blobContainer, last.blobPath);
      previousEndpoints[endpoint] = { snapshotId: last.id, data: envelope.payload as unknown[] };
    }
  }

  // Write one snapshot blob per endpoint, record metadata in PostgreSQL
  const snapshotIds: Record<string, string> = {};
  for (const [endpoint, endpointResult] of Object.entries(current.endpoints)) {
    const snapshotId = randomUUID();
    const payloadJson = JSON.stringify(endpointResult.data);
    const hash = sha256(payloadJson);
    const blobPath = buildBlobPath(controllerId, endpoint, capturedAt);

    const envelope: SnapshotEnvelope = {
      schema_version: "1.0",
      snapshot_id: snapshotId,
      captured_at: capturedAt.toISOString(),
      msp_tenant_id: mspTenantId,
      client_site_id: clientSiteId,
      controller: { id: controllerId, host: credentials.host, site: credentials.site },
      endpoint,
      snapshot_type: "baseline",
      integrity: { algorithm: "sha256", hash },
      payload: endpointResult.data,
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

  // Diff and alert if we have previous snapshots
  const hasPrevious = Object.keys(previousEndpoints).length > 0;
  if (hasPrevious) {
    const previousPoll = {
      host: credentials.host,
      site: credentials.site,
      polledAt: capturedAt.toISOString(),
      endpoints: Object.fromEntries(
        Object.entries(previousEndpoints).map(([ep, prev]) => [
          ep,
          { endpoint: ep, data: prev.data, fetchedAt: capturedAt.toISOString() },
        ])
      ),
    };

    const semanticDiff = enrichWithSemantics(diffPollResults(previousPoll, current));

    if (semanticDiff.hasChanges) {
      for (const endpointDiff of semanticDiff.endpointDiffs) {
        for (const change of endpointDiff.changes) {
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

          context.log(`    CHANGE [${change.severity}] ${change.semanticDescription}`);

          if (slackWebhookUrl && ALERT_SEVERITIES.has(change.severity)) {
            try {
              await sendSlackAlert({
                webhookUrl: slackWebhookUrl,
                severity: change.severity as "critical" | "warning",
                semanticDescription: change.semanticDescription,
                controllerHost: credentials.host,
                endpoint: endpointDiff.endpoint,
                objectName: change.objectName,
                changeType: change.type,
                detectedAt: capturedAt,
              });
              await markAlertSent(pgConn, changeEventId);
            } catch (alertErr) {
              context.error(`    Slack alert failed: ${String(alertErr)}`);
            }
          }
        }
      }
    } else {
      context.log(`    No changes detected`);
    }
  } else {
    context.log(`    First poll — baseline snapshots written`);
  }

  await updateLastPolledAt(controllerId);
  context.log(`  Done: ${controller.host}`);
}

app.timer("configPoller", {
  schedule: "0 */15 * * * *",
  handler: async (_timer: Timer, context: InvocationContext): Promise<void> => {
    context.log("Config poll triggered at", new Date().toISOString());

    const blobConn = process.env["AZURE_STORAGE_CONNECTION_STRING"] ?? "";
    const pgConn = process.env["PG_CONNECTION_STRING"] ?? "";
    const slackWebhookUrl = process.env["SLACK_WEBHOOK_URL"] ?? "";

    if (!blobConn || !pgConn) {
      context.error("Missing AZURE_STORAGE_CONNECTION_STRING or PG_CONNECTION_STRING");
      return;
    }

    let controllers: ActiveController[];
    try {
      controllers = await getActiveControllers();
    } catch (err) {
      context.error("Failed to load controllers from DB:", String(err));
      return;
    }

    if (controllers.length === 0) {
      context.log("No controllers with credentials found — nothing to poll");
      return;
    }

    context.log(`Polling ${controllers.length} controller(s)`);

    const results = await Promise.allSettled(
      controllers.map((c) =>
        pollSingleController(c, blobConn, pgConn, slackWebhookUrl, context)
      )
    );

    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length > 0) {
      for (const f of failed) {
        context.error("Controller poll failed:", (f as PromiseRejectedResult).reason);
      }
    }

    context.log(`Poll complete — ${results.length - failed.length}/${results.length} succeeded`);
  },
});
