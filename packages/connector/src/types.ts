export interface UnifiCredentials {
  host: string;
  username: string;
  password: string;
  site?: string;
}

export interface UnifiSession {
  /** Raw Set-Cookie header value — pass as Cookie on subsequent requests */
  cookie: string;
  /** CSRF token from x-csrf-token response header (UDM firmware >= 1.11) */
  csrfToken: string | undefined;
}

export interface UnifiApiResponse<T = unknown> {
  data: T[];
  meta: { rc: string; msg?: string };
}

export interface EndpointResult {
  endpoint: string;
  data: unknown[];
  fetchedAt: string;
}

export interface PollResult {
  host: string;
  site: string;
  polledAt: string;
  endpoints: Record<string, EndpointResult>;
}
