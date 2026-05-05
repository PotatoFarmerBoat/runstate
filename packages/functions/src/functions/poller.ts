import { app, type Timer, type InvocationContext } from "@azure/functions";
import { pollController, type PollResult } from "@unifi-config-guard/connector";
import { diffPollResults } from "@unifi-config-guard/diff-engine";

// In-memory cache of the last poll per controller host.
// Replaced by Blob Storage read/write in the storage task.
const lastPollCache = new Map<string, PollResult>();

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

    if (!credentials.host || !credentials.username || !credentials.password) {
      context.error("Missing required UNIFI_* environment variables");
      return;
    }

    try {
      const current = await pollController(credentials);

      for (const [endpoint, r] of Object.entries(current.endpoints)) {
        context.log(`  ${endpoint}: ${r.data.length} objects`);
      }

      const previous = lastPollCache.get(credentials.host);
      if (previous !== undefined) {
        const diff = diffPollResults(previous, current);
        if (diff.hasChanges) {
          for (const endpointDiff of diff.endpointDiffs) {
            for (const change of endpointDiff.changes) {
              context.log(
                `  CHANGE [${change.type}] ${endpointDiff.endpoint} — ` +
                `${change.objectName ?? change.objectId}` +
                (change.changedFields.length > 0
                  ? ` (fields: ${change.changedFields.join(", ")})`
                  : "")
              );
            }
          }
        } else {
          context.log("  No changes detected");
        }
      } else {
        context.log("  First poll — no previous snapshot to diff against");
      }

      lastPollCache.set(credentials.host, current);
      context.log("Poll complete for", credentials.host);
    } catch (err) {
      context.error("Poll failed:", String(err));
    }
  },
});
