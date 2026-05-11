import { writeConfig } from "./config.js";
import { encryptWithToken } from "./crypto.js";
import { pollController } from "./connector.js";
import { writeServiceFile, enableAndStartService } from "./systemd.js";
import { execSync } from "child_process";
import { fileURLToPath } from "url";
import path from "path";

const INGEST_URL = "https://ucg-dev-functions.azurewebsites.net/api/agent/ingest";

export async function install(opts: {
  token: string;
  controller: string;
  username: string;
  password: string;
}): Promise<void> {
  const { token, controller, username, password } = opts;

  console.log("1/4  Verifying controller connection…");
  await pollController(controller, username, password);
  console.log("     Connected to UniFi controller.");

  console.log("2/4  Writing config to /etc/runstate-agent/config.json…");
  const passwordEnc = encryptWithToken(password, token);
  writeConfig({
    agentToken: token,
    controllerUrl: controller,
    controllerUsername: username,
    controllerPasswordEnc: passwordEnc,
    ingestUrl: INGEST_URL,
    pollIntervalSeconds: 900,
  });
  console.log("     Config written (mode 600).");

  console.log("3/4  Registering systemd service…");
  const binPath = fileURLToPath(new URL(import.meta.url));
  const execPath = path.resolve(path.dirname(binPath), "..", "node_modules", ".bin", "runstate-agent");
  writeServiceFile(execPath);
  enableAndStartService();
  console.log("     Service registered and started.");

  console.log("4/4  Performing first poll…");
  const postIngestModule = await import("./poll.js");
  await postIngestModule.runPoll();
  console.log("     First poll complete.");

  console.log("\nRunState agent installed successfully.");
  console.log(`Controller: ${controller}`);
  console.log(`Ingest:     ${INGEST_URL}`);
  console.log('\nCheck status with: systemctl status runstate-agent');
}
