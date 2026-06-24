-- Migration: 003_create_dataset_rows_table
-- Stores individual CSV rows. Dynamic columns are packed into the JSONB `data` field.

CREATE TABLE IF NOT EXISTS dataset_rows (
    id          SERIAL       PRIMARY KEY,
    dataset_id  INTEGER      NOT NULL REFERENCES datasets (id) ON DELETE CASCADE,
    upazila     VARCHAR(255) NOT NULL,
    data        JSONB        NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dataset_rows_dataset_id ON dataset_rows (dataset_id);
CREATE INDEX IF NOT EXISTS idx_dataset_rows_upazila    ON dataset_rows (upazila);

-- GIN index for fast JSONB key/value queries
CREATE INDEX IF NOT EXISTS idx_dataset_rows_data ON dataset_rows USING GIN (data);
