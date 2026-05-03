import { AuthError, ConnectionError } from "./errors.js";
import type { UnifiCredentials, UnifiSession } from "./types.js";

// Allow self-signed SSL in dev — UDM ships with a self-signed cert.
// Set NODE_TLS_REJECT_UNAUTHORIZED=0 in .env for local development only.

export async function login(credentials: UnifiCredentials): Promise<UnifiSession> {
  const url = `${credentials.host}/api/auth/login`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: credentials.username,
        password: credentials.password,
      }),
    });
  } catch (err) {
    throw new ConnectionError(
      `Could not reach UniFi controller at ${credentials.host}: ${String(err)}`
    );
  }

  if (response.status === 401 || response.status === 400) {
    throw new AuthError(
      `Login rejected by ${credentials.host} (HTTP ${response.status}) — check username/password`
    );
  }

  if (!response.ok) {
    throw new ConnectionError(
      `Unexpected response from ${credentials.host}: HTTP ${response.status}`
    );
  }

  const cookie = response.headers.get("set-cookie") ?? "";
  if (!cookie) {
    throw new AuthError(
      `Login succeeded (HTTP ${response.status}) but no session cookie was returned`
    );
  }

  const csrfToken = response.headers.get("x-csrf-token") ?? undefined;

  return { cookie, csrfToken };
}
