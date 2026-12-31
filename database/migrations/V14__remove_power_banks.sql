-- Remove power banks from the shop, its categories, filters and search.
-- Past order records are kept: products are only hidden (published=false),
-- never deleted, so order_items, invoices and warranties stay intact.
-- Idempotent: safe to run more than once.
UPDATE categories
SET active = false
WHERE slug = 'power-banks' OR lower(name) LIKE '%power bank%';

UPDATE products
SET published = false
WHERE category_id IN (SELECT id FROM categories WHERE slug = 'power-banks' OR lower(name) LIKE '%power bank%')
   OR lower(name) LIKE '%power bank%'
   OR lower(name) LIKE '%powerbank%';
