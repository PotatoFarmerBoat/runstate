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
