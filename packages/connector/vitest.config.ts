import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    env: {
      NODE_ENV: "test",
      // Allow self-signed SSL in test so integration tests work without real certs
      NODE_TLS_REJECT_UNAUTHORIZED: "0",
    },
  },
});
