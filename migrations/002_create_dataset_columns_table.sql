-- Migration: 002_create_dataset_columns_table
-- Stores the schema of dynamic columns detected from each uploaded CSV.

CREATE TABLE IF NOT EXISTS dataset_columns (
    id          SERIAL       PRIMARY KEY,
    dataset_id  INTEGER      NOT NULL REFERENCES datasets (id) ON DELETE CASCADE,
    column_name VARCHAR(255) NOT NULL,
    data_type   VARCHAR(50)  NOT NULL DEFAULT 'string'
);

CREATE INDEX IF NOT EXISTS idx_dataset_columns_dataset_id ON dataset_columns (dataset_id);
