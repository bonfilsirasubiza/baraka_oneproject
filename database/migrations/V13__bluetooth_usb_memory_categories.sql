-- Add Bluetooth, USB flash drives and memory cards categories.
-- Also rename categories that still show Kinyarwanda words in brackets.
INSERT INTO categories(name,slug,sort_order) VALUES
 ('Bluetooth','bluetooth',50),
 ('USB Flash Drives','usb',51),
 ('Memory Cards','memory-cards',52)
ON CONFLICT(slug) DO NOTHING;

UPDATE categories SET name='Small phones' WHERE slug='small-phones';
UPDATE categories SET name='Earphones' WHERE slug='earphones';
UPDATE categories SET name='Screen protectors' WHERE slug='screen-protectors';
UPDATE categories SET name='Phone pouches' WHERE slug='phone-pouches';

-- Make sure the phone accessory categories are visible.
UPDATE categories SET active=true WHERE slug IN
 ('chargers','microphones','bluetooth','earphones','usb','memory-cards','batteries',
  'screen-protectors','phone-pouches','phone-covers','small-phones');
