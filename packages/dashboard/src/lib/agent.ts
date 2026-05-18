// Single source of truth for agent install information.
// See Operations/MEMO-single-source-of-truth-2026-05-18.md.

export const AGENT_INSTALL_URL = "https://stage.runstate.one/install.sh";
export const AGENT_NPM_PACKAGE = "@runstate/agent";
export const AGENT_VERSION = "0.1.1";

export function buildAgentInstallCommand(token: string, controllerUrl: string): string {
  return `curl -fsSL ${AGENT_INSTALL_URL} | sudo bash -s -- \
  --token ${token} \
  --controller ${controllerUrl}`;
}

// Agent token format — Sprint 11 (Phase B.2).
// Used by `packages/dashboard/src/app/api/onboarding/add-controller/route.ts` for token generation,
// and (implicitly) by `packages/functions/src/functions/agentIngest.ts` for token validation —
// which must hash the incoming Bearer token with the same algorithm and compare to agent_token_hash.
export const AGENT_TOKEN_BYTES = 32;
export const AGENT_TOKEN_ENCODING = "hex" as const;
export const AGENT_TOKEN_HASH_ALGORITHM = "sha256";
