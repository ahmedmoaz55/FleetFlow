BEGIN;

ALTER TABLE vehicles
    ADD COLUMN IF NOT EXISTS image_data BYTEA,
    ADD COLUMN IF NOT EXISTS image_mime_type VARCHAR(32);

DO $$
DECLARE
    has_legacy_image_url BOOLEAN;
    has_legacy_images BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'vehicles'
          AND column_name = 'image_url'
    ) INTO has_legacy_image_url;

    IF has_legacy_image_url THEN
        EXECUTE 'SELECT EXISTS (
            SELECT 1 FROM vehicles
            WHERE image_url IS NOT NULL AND btrim(image_url) <> ''''
        )' INTO has_legacy_images;

        IF has_legacy_images THEN
            RAISE EXCEPTION 'vehicles.image_url contains legacy images; export or replace them before applying this migration';
        END IF;

        ALTER TABLE vehicles DROP COLUMN image_url;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'vehicles_image_data_pair_check'
          AND conrelid = 'vehicles'::regclass
    ) THEN
        ALTER TABLE vehicles
            ADD CONSTRAINT vehicles_image_data_pair_check
            CHECK ((image_data IS NULL) = (image_mime_type IS NULL));
    END IF;
END $$;

COMMIT;
