#!/usr/bin/env node
import { Command } from "commander";
import { install } from "./install.js";
import { startPollingLoop } from "./poll.js";

const program = new Command();

program
  .name("runstate-agent")
  .description("RunState agent — monitors a local UniFi controller")
  .version("0.1.0");

program
  .command("install")
  .description("Install and register the RunState agent as a system service")
  .requiredOption("--token <token>", "Agent token (from RunState dashboard)")
  .requiredOption("--controller <url>", "UniFi controller local URL (e.g. https://192.168.1.1)")
  .requiredOption("--username <username>", "UniFi controller username")
  .requiredOption("--password <password>", "UniFi controller password")
  .action(async (opts: { token: string; controller: string; username: string; password: string }) => {
    try {
      await install(opts);
    } catch (err) {
      console.error("Installation failed:", err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  });

program
  .command("daemon")
  .description("Run the polling loop (called by systemd — do not run directly)")
  .action(async () => {
    try {
      await startPollingLoop();
    } catch (err) {
      console.error("Daemon error:", err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
