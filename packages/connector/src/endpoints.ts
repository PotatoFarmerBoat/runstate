import { login } from "./auth.js";
import { getEndpoint } from "./client.js";
import type { UnifiCredentials, PollResult } from "./types.js";

export const PHASE1_ENDPOINTS = [
  "/rest/networkconf",
  "/rest/wlanconf",
  "/rest/firewallrule",
  "/rest/firewallgroup",
  "/rest/routing",
  "/rest/portconf",
  "/rest/setting",
  "/stat/device",
] as const;

export async function pollController(
  credentials: UnifiCredentials
): Promise<PollResult> {
  const polledAt = new Date().toISOString();
  const session = await login(credentials);

  const endpoints: PollResult["endpoints"] = {};

  for (const endpoint of PHASE1_ENDPOINTS) {
    const data = await getEndpoint(credentials, session, endpoint);
    endpoints[endpoint] = { endpoint, data, fetchedAt: new Date().toISOString() };
  }

  return {
    host: credentials.host,
    site: credentials.site ?? "default",
    polledAt,
    endpoints,
  };
}
