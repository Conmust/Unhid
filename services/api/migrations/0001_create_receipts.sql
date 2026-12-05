-- One table per MVP, partitioned/indexed by (company_id, user_id, collected_at).
-- The receipt is a record that collection happened, not the collected data
-- itself -- never store the actual field value here, only the description
-- of the event.

CREATE TABLE IF NOT EXISTS receipts (
    id              BIGSERIAL PRIMARY KEY,
    receipt_id      UUID NOT NULL DEFAULT gen_random_uuid(),
    company_id      TEXT NOT NULL,
    user_id         TEXT NOT NULL,
    field           TEXT NOT NULL,
    purpose         TEXT NOT NULL,
    retention_days  INTEGER NOT NULL,
    shared_with     TEXT[] NOT NULL DEFAULT '{}',
    source          TEXT,
    collected_at    TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS receipts_company_user_collected_idx
    ON receipts (company_id, user_id, collected_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS receipts_receipt_id_idx
    ON receipts (receipt_id);
