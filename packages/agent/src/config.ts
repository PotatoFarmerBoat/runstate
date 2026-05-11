import { readFileSync, writeFileSync, mkdirSync, chmodSync } from "fs";

export interface AgentConfig {
  agentToken: string;
  controllerUrl: string;
  controllerUsername: string;
  controllerPasswordEnc: string;
  ingestUrl: string;
  pollIntervalSeconds: number;
}

const CONFIG_DIR = "/etc/runstate-agent";
const CONFIG_PATH = `${CONFIG_DIR}/config.json`;

export function writeConfig(config: AgentConfig): void {
  mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), { encoding: "utf8", mode: 0o600 });
  chmodSync(CONFIG_PATH, 0o600);
}

export function readConfig(): AgentConfig {
  const raw = readFileSync(CONFIG_PATH, "utf8");
  return JSON.parse(raw) as AgentConfig;
}
