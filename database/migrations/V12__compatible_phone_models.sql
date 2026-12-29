-- Add compatible_models column and update search vector to include it.
-- Run after V1__schema.sql has already added the column (via CREATE TABLE) in a fresh DB,
-- or to add it to an existing DB where the column does not yet exist.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'compatible_models') THEN
        ALTER TABLE products ADD COLUMN compatible_models text;
        COMMENT ON COLUMN products.compatible_models IS 'Phone models this product is compatible with (space-separated)';
    END IF;
END$$;

-- Recreate the generated column definition to include compatible_models
-- (PostgreSQL won't allow ALTER on a GENERATED column, so we drop and re-add it)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'search') THEN
        ALTER TABLE products DROP COLUMN search;
        ALTER TABLE products ADD COLUMN search tsvector GENERATED ALWAYS AS (to_tsvector('simple', name || ' ' || sku || ' ' || description || ' ' || coalesce(compatible_models, ''))) STORED;
        CREATE INDEX IF NOT EXISTS products_search_ix ON products USING gin(search);
    END IF;
END$$;
