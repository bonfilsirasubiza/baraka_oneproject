-- V3 created these category slugs with Kinyarwanda words in brackets.
-- V13 tried to clean the names but matched slugs that did not exist, so the
-- old slugs stayed and demo products were skipped. Fix the slugs here without
-- editing V13 (already applied on existing databases).
UPDATE categories SET slug='small-phones', name='Small phones', active=true WHERE slug='small-phones-gatushi-';
UPDATE categories SET slug='earphones', name='Earphones', active=true WHERE slug='earphones-ekuteri-';
UPDATE categories SET slug='screen-protectors', name='Screen protectors', active=true WHERE slug='screen-protectors-antibroke-';
UPDATE categories SET slug='phone-pouches', name='Phone pouches', active=true WHERE slug='phone-pouches-poshete-';

-- Keep the clean names and active state even if an earlier migration already renamed the slug.
UPDATE categories SET name='Small phones', active=true WHERE slug='small-phones';
UPDATE categories SET name='Earphones', active=true WHERE slug='earphones';
UPDATE categories SET name='Screen protectors', active=true WHERE slug='screen-protectors';
UPDATE categories SET name='Phone pouches', active=true WHERE slug='phone-pouches';

-- Power banks stay hidden even if a category was renamed above.
UPDATE categories SET active=false WHERE slug='power-banks' OR lower(name) LIKE '%power bank%';
