import { writeFileSync } from "fs";
import { execSync } from "child_process";

const SERVICE_PATH = "/etc/systemd/system/runstate-agent.service";

export function writeServiceFile(nodeExecPath: string, scriptPath: string): void {
  const unit = `[Unit]
Description=RunState Agent — UniFi controller monitor
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=${nodeExecPath} ${scriptPath} daemon
Restart=on-failure
RestartSec=30
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
`;
  writeFileSync(SERVICE_PATH, unit, { encoding: "utf8" });
}

export function enableAndStartService(): void {
  execSync("systemctl daemon-reload", { stdio: "inherit" });
  execSync("systemctl enable --now runstate-agent", { stdio: "inherit" });
}
