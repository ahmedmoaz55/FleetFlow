BEGIN;

ALTER TABLE vehicles
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_vehicles_active_category
    ON vehicles(is_active, category);

COMMIT;
