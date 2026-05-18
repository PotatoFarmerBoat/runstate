-- RunState migration 005 — agent telemetry
-- Run: psql $DATABASE_URL -f migrate-005.sql

ALTER TABLE controllers
  ADD COLUMN IF NOT EXISTS agent_telemetry JSONB;
