-- UCG migration 002 — users table + controller credentials
-- Run: psql $DATABASE_URL -f migrate-002.sql

CREATE TABLE IF NOT EXISTS users (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entra_object_id  TEXT NOT NULL UNIQUE,
  email            TEXT NOT NULL,
  full_name        TEXT NOT NULL,
  company_name     TEXT NOT NULL,
  phone            TEXT NOT NULL,
  msp_tenant_id    UUID NOT NULL REFERENCES msp_tenants(id),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_entra_object_id ON users(entra_object_id);

ALTER TABLE controllers
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS password_enc TEXT;
