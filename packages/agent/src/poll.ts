import { readConfig } from "./config.js";
import { decryptWithToken } from "./crypto.js";
import { pollController } from "./connector.js";
import https from "https";
import os from "os";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

function getAgentVersion(): string {
  try {
    const pkg = require("../package.json") as { version: string };
    return pkg.version;
  } catch {
    return "unknown";
  }
}

function buildTelemetry(pollIntervalSeconds: number): Record<string, unknown> {
  const cpus = os.cpus();
  return {
    agentVersion: getAgentVersion(),
    nodeVersion: process.version,
    platform: os.platform(),
    arch: os.arch(),
    osRelease: os.release(),
    cpuModel: cpus[0]?.model ?? "unknown",
    totalMemoryMb: Math.round(os.totalmem() / 1024 / 1024),
    pollIntervalSeconds,
  };
}

function postIngest(ingestUrl: string, token: string, body: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = new URL(ingestUrl);
    const req = https.request({
      hostname: url.hostname,
      port: Number(url.port) || 443,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
        Authorization: `Bearer ${token}`,
      },
    }, (res) => {
      res.resume();
      resolve(res.statusCode ?? 0);
    });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

export async function runPoll(): Promise<{ changeCount: number }> {
  const config = readConfig();
  const password = decryptWithToken(config.controllerPasswordEnc, config.agentToken);

  const endpoints = await pollController(config.controllerUrl, config.controllerUsername, password);

  const telemetry = buildTelemetry(config.pollIntervalSeconds ?? 900);
  const payload = JSON.stringify({ polledAt: new Date().toISOString(), endpoints, telemetry });
  const status = await postIngest(config.ingestUrl, config.agentToken, payload);

  if (status !== 200) {
    throw new Error(`Ingest returned HTTP ${status}`);
  }

  return { changeCount: 0 };
}

export async function startPollingLoop(): Promise<void> {
  const config = readConfig();
  const intervalMs = (config.pollIntervalSeconds ?? 900) * 1000;

  console.log(`[runstate-agent] Starting poll loop — interval ${config.pollIntervalSeconds}s`);
  while (true) {
    try {
      const result = await runPoll();
      console.log(`[runstate-agent] Poll complete — changeCount: ${result.changeCount}`);
    } catch (err) {
      console.error(`[runstate-agent] Poll error (will retry next interval):`, err instanceof Error ? err.message : String(err));
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}
