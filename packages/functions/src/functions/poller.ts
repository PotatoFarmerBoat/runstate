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

// Dev seed IDs — match migrate.sql
const MSP_TENANT_ID = "00000000-0000-0000-0000-000000000001";
const CLIENT_SITE_ID = "00000000-0000-0000-0000-000000000002";
const CONTROLLER_ID = "00000000-0000-0000-0000-000000000003";
const BLOB_CONTAINER = `client-${CLIENT_SITE_ID}`;
const RETENTION_DAYS = 90;
const ALERT_SEVERITIES = new Set(["critical", "warning"]);

app.timer("configPoller", {
  schedule: "0 */15 * * * *",
  handler: async (_timer: Timer, context: InvocationContext): Promise<void> => {
    context.log("Config poll triggered at", new Date().toISOString());

    const credentials = {
      host: process.env["UNIFI_HOST"] ?? "",
      username: process.env["UNIFI_USERNAME"] ?? "",
      password: process.env["UNIFI_PASSWORD"] ?? "",
      site: process.env["UNIFI_SITE"] ?? "default",
    };
    const blobConn = process.env["AZURE_STORAGE_CONNECTION_STRING"] ?? "";
    const pgConn = process.env["PG_CONNECTION_STRING"] ?? "";
    const slackWebhookUrl = process.env["SLACK_WEBHOOK_URL"] ?? "";

    if (!credentials.host || !credentials.username || !credentials.password) {
      context.error("Missing required UNIFI_* environment variables");
      return;
    }
    if (!blobConn || !pgConn) {
      context.error("Missing AZURE_STORAGE_CONNECTION_STRING or PG_CONNECTION_STRING");
      return;
    }

    try {
      const current = await pollController(credentials);
      const capturedAt = new Date();
      const expiresAt = new Date(capturedAt.getTime() + RETENTION_DAYS * 86400_000);

      // Load previous snapshots BEFORE writing new ones
      const previousEndpoints: Record<string, { snapshotId: string; data: unknown[] }> = {};
      for (const endpoint of Object.keys(current.endpoints)) {
        const last = await getLastSnapshot(pgConn, CONTROLLER_ID, endpoint);
        if (last !== undefined) {
          const envelope = await readSnapshot(blobConn, BLOB_CONTAINER, last.blobPath);
          previousEndpoints[endpoint] = { snapshotId: last.id, data: envelope.payload as unknown[] };
        }
      }

      // Write one snapshot blob per endpoint, record metadata in PostgreSQL
      const snapshotIds: Record<string, string> = {};
      for (const [endpoint, endpointResult] of Object.entries(current.endpoints)) {
        const snapshotId = randomUUID();
        const payloadJson = JSON.stringify(endpointResult.data);
        const hash = sha256(payloadJson);
        const blobPath = buildBlobPath(CONTROLLER_ID, endpoint, capturedAt);

        const envelope: SnapshotEnvelope = {
          schema_version: "1.0",
          snapshot_id: snapshotId,
          captured_at: capturedAt.toISOString(),
          msp_tenant_id: MSP_TENANT_ID,
          client_site_id: CLIENT_SITE_ID,
          controller: { id: CONTROLLER_ID, host: credentials.host, site: credentials.site ?? "default" },
          endpoint,
          snapshot_type: "baseline",
          integrity: { algorithm: "sha256", hash },
          payload: endpointResult.data,
        };

        await writeSnapshot(blobConn, BLOB_CONTAINER, blobPath, envelope);
        await insertSnapshotMetadata(pgConn, {
          id: snapshotId,
          controllerId: CONTROLLER_ID,
          clientSiteId: CLIENT_SITE_ID,
          mspTenantId: MSP_TENANT_ID,
          endpoint,
          capturedAt,
          blobPath,
          payloadHash: hash,
          isChangeTriggered: false,
          expiresAt,
        });
        snapshotIds[endpoint] = snapshotId;
        context.log(`  ${endpoint}: ${endpointResult.data.length} objects — snapshot written`);
      }

      const hasPrevious = Object.keys(previousEndpoints).length > 0;
      if (hasPrevious) {
        const previousPoll = {
          host: credentials.host,
          site: credentials.site ?? "default",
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
                controllerId: CONTROLLER_ID,
                clientSiteId: CLIENT_SITE_ID,
                mspTenantId: MSP_TENANT_ID,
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

              context.log(`  CHANGE [${change.severity}] ${change.semanticDescription}`);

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
                  context.log(`    → Slack alert sent`);
                } catch (alertErr) {
                  context.error(`    → Slack alert failed: ${String(alertErr)}`);
                }
              }
            }
          }
        } else {
          context.log("  No changes detected");
        }
      } else {
        context.log("  First poll — baseline snapshots written, no diff yet");
      }

      context.log("Poll complete for", credentials.host);
    } catch (err) {
      context.error("Poll failed:", String(err));
    }
  },
});
