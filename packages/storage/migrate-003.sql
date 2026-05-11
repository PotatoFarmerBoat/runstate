-- UCG migration 003 — agent model support
-- Run: psql $DATABASE_URL -f migrate-003.sql

ALTER TABLE controllers
  ADD COLUMN IF NOT EXISTS connection_type TEXT NOT NULL DEFAULT 'cloud',
  ADD COLUMN IF NOT EXISTS agent_token_hash TEXT;

-- Ensure existing rows are explicitly marked as cloud-type
UPDATE controllers SET connection_type = 'cloud' WHERE connection_type = 'cloud';
