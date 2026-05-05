-- UCG Phase 1 schema — local dev (no RLS; added in production migration)
-- Run once: docker exec ucg-postgres psql -U ucg -d ucg_dev -f /migrate.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS msp_tenants (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  subscription_tier TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS client_sites (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  msp_tenant_id    UUID NOT NULL REFERENCES msp_tenants(id),
  name             TEXT NOT NULL,
  retention_days   INTEGER NOT NULL DEFAULT 90,
  poll_interval_minutes INTEGER NOT NULL DEFAULT 15,
  blob_container   TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS controllers (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_site_id   UUID NOT NULL REFERENCES client_sites(id),
  msp_tenant_id    UUID NOT NULL REFERENCES msp_tenants(id),
  display_name     TEXT NOT NULL,
  host             TEXT NOT NULL,
  model            TEXT,
  firmware_version TEXT,
  last_polled_at   TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS snapshot_metadata (
  id                   UUID PRIMARY KEY,
  controller_id        UUID NOT NULL REFERENCES controllers(id),
  client_site_id       UUID NOT NULL,
  msp_tenant_id        UUID NOT NULL,
  endpoint             TEXT NOT NULL,
  captured_at          TIMESTAMPTZ NOT NULL,
  blob_path            TEXT NOT NULL,
  payload_hash         TEXT NOT NULL,
  is_change_triggered  BOOLEAN NOT NULL DEFAULT false,
  expires_at           TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snapshot_controller_endpoint
  ON snapshot_metadata(controller_id, endpoint, captured_at DESC);

CREATE TABLE IF NOT EXISTS change_events (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  controller_id        UUID NOT NULL REFERENCES controllers(id),
  client_site_id       UUID NOT NULL,
  msp_tenant_id        UUID NOT NULL,
  endpoint             TEXT NOT NULL,
  detected_at          TIMESTAMPTZ NOT NULL,
  snapshot_before_id   UUID REFERENCES snapshot_metadata(id),
  snapshot_after_id    UUID REFERENCES snapshot_metadata(id),
  semantic_description TEXT NOT NULL,
  severity             TEXT NOT NULL,
  alert_sent           BOOLEAN NOT NULL DEFAULT false,
  object_name          TEXT,
  object_id            TEXT,
  change_type          TEXT NOT NULL,
  changed_fields       JSONB,
  before_values        JSONB,
  after_values         JSONB
);

CREATE INDEX IF NOT EXISTS idx_change_events_controller
  ON change_events(controller_id, detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_change_events_object_name
  ON change_events(object_name);

-- Dev seed: one MSP tenant, one client site, one controller pointing at the home lab UDM
INSERT INTO msp_tenants (id, name, subscription_tier)
VALUES ('00000000-0000-0000-0000-000000000001', 'Dev MSP', 'growth')
ON CONFLICT (id) DO NOTHING;

INSERT INTO client_sites (id, msp_tenant_id, name, retention_days, blob_container)
VALUES ('00000000-0000-0000-0000-000000000002',
        '00000000-0000-0000-0000-000000000001',
        'Home Lab', 90, 'client-00000000-0000-0000-0000-000000000002')
ON CONFLICT (id) DO NOTHING;

INSERT INTO controllers (id, client_site_id, msp_tenant_id, display_name, host)
VALUES ('00000000-0000-0000-0000-000000000003',
        '00000000-0000-0000-0000-000000000002',
        '00000000-0000-0000-0000-000000000001',
        'Home Lab UDM', 'https://192.168.0.1')
ON CONFLICT (id) DO NOTHING;
