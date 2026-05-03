/**
 * Manual integration test — run with:
 *   npm run test:integration --workspace=packages/connector
 * Requires .env at repo root with UNIFI_HOST, UNIFI_USERNAME, UNIFI_PASSWORD set.
 */
import { login } from "../auth.js";

const host = process.env["UNIFI_HOST"];
const username = process.env["UNIFI_USERNAME"];
const password = process.env["UNIFI_PASSWORD"];

if (!host || !username || !password) {
  console.error("Missing UNIFI_HOST, UNIFI_USERNAME, or UNIFI_PASSWORD in .env");
  process.exit(1);
}

console.log(`Connecting to ${host} as ${username}...`);

try {
  const session = await login({ host, username, password });
  console.log("✓ Login successful");
  console.log(`  Cookie: ${session.cookie.slice(0, 40)}...`);
  console.log(`  CSRF token: ${session.csrfToken ?? "(not present)"}`);
} catch (err) {
  console.error("✗ Login failed:", err);
  process.exit(1);
}
