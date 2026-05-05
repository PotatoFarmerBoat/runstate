import { ConnectionError, ParseError, RateLimitError } from "./errors.js";
import type { UnifiApiResponse, UnifiCredentials, UnifiSession } from "./types.js";

const INTER_REQUEST_DELAY_MS = 200;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getEndpoint(
  credentials: UnifiCredentials,
  session: UnifiSession,
  endpoint: string
): Promise<unknown[]> {
  const site = credentials.site ?? "default";
  const url = `${credentials.host}/proxy/network/api/s/${site}${endpoint}`;

  await sleep(INTER_REQUEST_DELAY_MS);

  const headers: Record<string, string> = { Cookie: session.cookie };
  if (session.csrfToken !== undefined) {
    headers["X-CSRF-Token"] = session.csrfToken;
  }

  let response: Response;
  try {
    response = await fetch(url, { headers });
  } catch (err) {
    throw new ConnectionError(`Could not reach ${url}: ${String(err)}`);
  }

  if (response.status === 429) {
    throw new RateLimitError(`Rate limited by ${credentials.host}`);
  }

  if (!response.ok) {
    throw new ConnectionError(
      `Unexpected response from ${url}: HTTP ${response.status}`
    );
  }

  let body: UnifiApiResponse;
  try {
    body = (await response.json()) as UnifiApiResponse;
  } catch (err) {
    throw new ParseError(`Could not parse response from ${url}: ${String(err)}`);
  }

  if (body.meta?.rc !== "ok") {
    throw new ParseError(
      `UniFi API error from ${url}: ${body.meta?.msg ?? "unknown error"}`
    );
  }

  return body.data;
}
