// Single source of truth for agent install information.
// See Operations/MEMO-single-source-of-truth-2026-05-18.md.

export const AGENT_INSTALL_URL = "https://stage.runstate.one/install.sh";
export const AGENT_NPM_PACKAGE = "@runstate/agent";
export const AGENT_VERSION = "0.1.0";

export function buildAgentInstallCommand(token: string, controllerUrl: string): string {
  return `curl -fsSL ${AGENT_INSTALL_URL} | sudo bash -s -- \
  --token ${token} \
  --controller ${controllerUrl}`;
}
