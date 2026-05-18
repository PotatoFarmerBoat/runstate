import { readConfig } from "./config.js";
import { AGENT_INGEST_PATH, AGENT_COMMAND_RESULT_PATH } from "./constants.js";
import { decryptWithToken } from "./crypto.js";
import { pollController } from "./connector.js";
import { executeRestore, type HttpDescriptor } from "./execute.js";
import https from "https";
import os from "os";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

interface Command {
  id: string;
  type: string;
  payload: {
    snapshotId: string;
    endpoint: string;
    autoSnapshotId: string;
    requests: HttpDescriptor[];
  };
}

interface IngestResponse {
  received: boolean;
  changeCount: number;
  commands?: Command[];
}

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

function httpRequest(method: string, url: URL, token: string, body?: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
    if (body !== undefined) headers["Content-Length"] = String(Buffer.byteLength(body));

    const req = https.request({
      hostname: url.hostname,
      port: Number(url.port) || 443,
      path: url.pathname,
      method,
      headers,
    }, (res) => {
      let data = "";
      res.on("data", (c: Buffer) => { data += c.toString("utf8"); });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body: data }));
    });
    req.on("error", reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

async function postIngest(ingestUrl: string, token: string, body: string): Promise<IngestResponse> {
  const url = new URL(ingestUrl);
  const res = await httpRequest("POST", url, token, body);
  if (res.status !== 200) throw new Error(`Ingest returned HTTP ${res.status}`);
  try {
    return JSON.parse(res.body) as IngestResponse;
  } catch {
    return { received: true, changeCount: 0 };
  }
}

async function postCommandResult(
  ingestUrl: string,
  token: string,
  commandId: string,
  success: boolean,
  result: Record<string, unknown>
): Promise<void> {
  // Compose command result URL by swapping AGENT_INGEST_PATH → AGENT_COMMAND_RESULT_PATH.
  // Paths sourced from ./constants (Principle #9 master).
  const resultUrl = ingestUrl.replace(AGENT_INGEST_PATH, AGENT_COMMAND_RESULT_PATH);
  const url = new URL(resultUrl);
  const body = JSON.stringify({ commandId, success, result });
  const res = await httpRequest("POST", url, token, body);
  if (res.status !== 200) {
    throw new Error(`Command result POST returned HTTP ${res.status}: ${res.body}`);
  }
}

export async function runPoll(): Promise<{ changeCount: number; commandsExecuted: number }> {
  const config = readConfig();
  const password = decryptWithToken(config.controllerPasswordEnc, config.agentToken);

  const endpoints = await pollController(config.controllerUrl, config.controllerUsername, password);

  const telemetry = buildTelemetry(config.pollIntervalSeconds ?? 900);
  const payload = JSON.stringify({ polledAt: new Date().toISOString(), endpoints, telemetry });
  const response = await postIngest(config.ingestUrl, config.agentToken, payload);

  let commandsExecuted = 0;
  if (response.commands && response.commands.length > 0) {
    for (const cmd of response.commands) {
      try {
        if (cmd.type === "restore") {
          const result = await executeRestore(
            config.controllerUrl,
            config.controllerUsername,
            password,
            cmd.payload
          );
          await postCommandResult(config.ingestUrl, config.agentToken, cmd.id, result.success, result as unknown as Record<string, unknown>);
          commandsExecuted++;
        } else {
          await postCommandResult(config.ingestUrl, config.agentToken, cmd.id, false, {
            errors: [`Unknown command type: ${cmd.type}`],
          });
        }
      } catch (err) {
        await postCommandResult(config.ingestUrl, config.agentToken, cmd.id, false, {
          errors: [err instanceof Error ? err.message : String(err)],
        });
      }
    }
  }

  return { changeCount: response.changeCount, commandsExecuted };
}

export async function startPollingLoop(): Promise<void> {
  const config = readConfig();
  const intervalMs = (config.pollIntervalSeconds ?? 900) * 1000;

  console.log(`[runstate-agent] Starting poll loop — interval ${config.pollIntervalSeconds}s`);
  while (true) {
    try {
      const result = await runPoll();
      console.log(`[runstate-agent] Poll complete — changeCount: ${result.changeCount}, commandsExecuted: ${result.commandsExecuted}`);
    } catch (err) {
      console.error(`[runstate-agent] Poll error (will retry next interval):`, err instanceof Error ? err.message : String(err));
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}
