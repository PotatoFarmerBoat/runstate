import pg from "pg";

const { Pool } = pg;

let pool: pg.Pool | undefined;

function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env["PG_CONNECTION_STRING"] ?? "",
      ssl: { rejectUnauthorized: false },
    });
  }
  return pool;
}

export interface QueuedCommand {
  id: string;
  type: string;
  payload: Record<string, unknown>;
}

export async function fetchAndMarkQueued(
  controllerId: string
): Promise<QueuedCommand[]> {
  const db = getPool();
  const result = await db.query<{ id: string; command_type: string; payload: Record<string, unknown> }>(
    `UPDATE agent_commands
     SET status = 'fetched', fetched_at = now()
     WHERE id IN (
       SELECT id FROM agent_commands
       WHERE controller_id = $1 AND status = 'queued' AND expires_at > now()
       ORDER BY queued_at ASC
     )
     RETURNING id, command_type, payload`,
    [controllerId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    type: row.command_type,
    payload: row.payload,
  }));
}

export async function completeCommand(
  commandId: string,
  controllerId: string,
  success: boolean,
  result: Record<string, unknown>
): Promise<boolean> {
  const db = getPool();
  const res = await db.query(
    `UPDATE agent_commands
     SET status = $1, completed_at = now(), result = $2
     WHERE id = $3 AND controller_id = $4`,
    [success ? "completed" : "failed", JSON.stringify(result), commandId, controllerId]
  );
  return (res.rowCount ?? 0) > 0;
}
