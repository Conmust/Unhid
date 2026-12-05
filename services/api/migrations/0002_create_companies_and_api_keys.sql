-- Replaces the env-var placeholder auth (UNHID_API_KEYS) with a real
-- companies/api_keys table. Keys are stored only as a salted hash -- the
-- raw key is shown once, at creation time, and never persisted.

CREATE TABLE IF NOT EXISTS companies (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS api_keys (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id  UUID NOT NULL REFERENCES companies (id),
    key_prefix  TEXT NOT NULL,
    key_hash    TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at  TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS api_keys_key_hash_idx
    ON api_keys (key_hash);

CREATE INDEX IF NOT EXISTS api_keys_company_id_idx
    ON api_keys (company_id);
