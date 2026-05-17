#!/usr/bin/env node
import { Command } from "commander";
import readline from "readline";
import { install } from "./install.js";
import { startPollingLoop } from "./poll.js";

const program = new Command();

program
  .name("runstate-agent")
  .description("RunState agent — monitors a local UniFi controller")
  .version("0.1.0");

function promptText(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// No-echo password prompt: writes the question directly, suppresses keystroke echo.
function promptPassword(question: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    (rl as any)._writeToOutput = (_s: string) => {};
    rl.question("", (answer) => {
      process.stdout.write("\n");
      rl.close();
      resolve(answer);
    });
  });
}

program
  .command("install")
  .description("Install and register the RunState agent as a system service")
  .requiredOption("--token <token>", "Agent token (from RunState dashboard)")
  .requiredOption("--controller <url>", "UniFi controller local URL (e.g. https://192.168.1.1)")
  .option("--username <username>", "UniFi controller username (prompted if omitted)")
  .option("--password <password>", "UniFi controller password (prompted if omitted)")
  .action(async (opts: { token: string; controller: string; username?: string; password?: string }) => {
    try {
      const username = opts.username ?? (await promptText("UniFi username: "));
      const password = opts.password ?? (await promptPassword("UniFi password: "));
      await install({ token: opts.token, controller: opts.controller, username, password });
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
