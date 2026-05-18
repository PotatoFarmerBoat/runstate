// Single source of truth for agent integration URL paths.
// Functions package routes derive from these (with pointer comments at the route definitions).
// See Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.2).

export const AGENT_INGEST_PATH = "/api/agent/ingest";
export const AGENT_COMMAND_RESULT_PATH = "/api/agent/commands/result";

export const AGENT_DEFAULT_INGEST_BASE_URL = "https://api.runstate.one";
export const AGENT_DEFAULT_INGEST_URL = `${AGENT_DEFAULT_INGEST_BASE_URL}${AGENT_INGEST_PATH}`;
