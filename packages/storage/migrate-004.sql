-- RunState migration 004 — agent command channel (cloud → agent)
-- Run: psql $DATABASE_URL -f migrate-004.sql

CREATE TABLE IF NOT EXISTS agent_commands (
  id UUID PRIMARY KEY,
  controller_id UUID NOT NULL REFERENCES controllers(id),
  msp_tenant_id UUID NOT NULL,
  command_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  queued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  fetched_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'queued',
  result JSONB,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '24 hours')
);

CREATE INDEX IF NOT EXISTS idx_agent_commands_queued
  ON agent_commands (controller_id, status)
  WHERE status = 'queued';

CREATE INDEX IF NOT EXISTS idx_agent_commands_tenant
  ON agent_commands (msp_tenant_id);
