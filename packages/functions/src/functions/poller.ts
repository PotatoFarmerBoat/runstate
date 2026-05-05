import { app, type Timer, type InvocationContext } from "@azure/functions";
import { pollController } from "@unifi-config-guard/connector";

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
      const result = await pollController(credentials);
      for (const [endpoint, endpointResult] of Object.entries(result.endpoints)) {
        context.log(`  ${endpoint}: ${endpointResult.data.length} objects`);
      }
      context.log("Poll complete for", credentials.host);
    } catch (err) {
      context.error("Poll failed:", String(err));
    }
  },
});
