-- DEVELOPMENT ONLY. Idempotent. Loaded only when SPRING_PROFILES_ACTIVE=dev. All records are labelled DEMO.
INSERT INTO brands(name) VALUES('Tecno'),('Itel'),('Oraimo'),('Hisense'),('HP'),('Samsung'),('Xiaomi'),('Anker'),('JBL'),('Generic') ON CONFLICT DO NOTHING;
INSERT INTO warehouses(name,location) VALUES('Main Shop','Rwanda'),('Kigali Store','Kigali') ON CONFLICT DO NOTHING;
INSERT INTO suppliers(name,phone,demo) SELECT 'DEMO Kigali Electronics Supply','+250788000000',true WHERE NOT EXISTS(SELECT 1 FROM suppliers WHERE name='DEMO Kigali Electronics Supply');
INSERT INTO products(sku,name,description,category_id,brand_id,price,discount_price,purchase_cost,warranty_months,featured,published,demo)
SELECT v.sku,v.name,'DEMO product for development.',c.id,b.id,v.price,v.dp,v.cost,v.w,v.f,true,true
FROM (VALUES
 ('DEMO-CH-01','DEMO USB charger cable','chargers',NULL,3500,NULL,2000,6,false),
 ('DEMO-CH-02','DEMO fast wall charger 20W','chargers',NULL,8500,NULL,5200,12,false),
 ('DEMO-CH-03','DEMO USB-C to USB-C cable 1m','chargers',NULL,4500,NULL,2600,6,false),
 ('DEMO-CH-04','DEMO Micro-USB cable 1.5m','chargers',NULL,3000,NULL,1800,6,false),
 ('DEMO-CH-05','DEMO 3-in-1 charging cable','chargers',NULL,5500,NULL,3200,6,false),
 ('DEMO-CH-06','DEMO car charger dual port','chargers',NULL,7500,NULL,4500,12,false),
 ('DEMO-CH-07','DEMO wireless charging pad','chargers',NULL,15000,NULL,9000,12,false),
 ('DEMO-CH-08','DEMO 65W GaN charger','chargers',NULL,25000,NULL,16000,12,true),
 ('DEMO-MIC-01','DEMO lapel microphone wired','microphones',NULL,6500,NULL,4000,6,false),
 ('DEMO-MIC-02','DEMO USB condenser mic','microphones',NULL,22000,NULL,14000,12,false),
 ('DEMO-MIC-03','DEMO wireless handheld mic','microphones',NULL,28000,NULL,18000,12,false),
 ('DEMO-MIC-04','DEMO desktop podcast mic','microphones',NULL,35000,NULL,22000,12,false),
 ('DEMO-MIC-05','DEMO lavalier clip mic','microphones',NULL,9500,NULL,6000,6,false),
 ('DEMO-MIC-06','DEMO karaoke mic bluetooth','microphones',NULL,18000,NULL,11000,6,false),
 ('DEMO-EB-01','DEMO Oraimo wireless earbuds','earphones','Oraimo',22000,19500,14000,3,false),
 ('DEMO-EP-01','DEMO wired earphones 3.5mm','earphones',NULL,5500,NULL,3200,3,false),
 ('DEMO-EP-02','DEMO USB-C earphones','earphones',NULL,7500,NULL,4500,3,false),
 ('DEMO-EP-03','DEMO bluetooth neckband','earphones',NULL,18000,NULL,11000,6,false),
 ('DEMO-EP-04','DEMO over-ear headphones','earphones','JBL',45000,41000,28000,12,true),
 ('DEMO-EP-05','DEMO gaming headset','earphones',NULL,32000,NULL,20000,12,false),
 ('DEMO-EP-06','DEMO TWS earbuds pro','earphones','Oraimo',28000,25000,17000,6,false),
 ('DEMO-BT-01','DEMO AA batteries 4-pack','batteries',NULL,3500,NULL,2200,0,false),
 ('DEMO-BT-02','DEMO AAA batteries 4-pack','batteries',NULL,3500,NULL,2200,0,false),
 ('DEMO-BT-03','DEMO 9V battery','batteries',NULL,2500,NULL,1500,0,false),
 ('DEMO-BT-04','DEMO rechargeable AA 4-pack','batteries',NULL,9500,NULL,6000,6,false),
 ('DEMO-BT-05','DEMO button cell CR2032','batteries',NULL,2000,NULL,1200,0,false),
 ('DEMO-BT-06','DEMO smartphone battery Tecno','batteries','Tecno',12000,NULL,7500,6,false),
 ('DEMO-BT-07','DEMO power bank 20000mAh','batteries','Anker',35000,NULL,22000,12,false),
 ('DEMO-SP-01','DEMO tempered glass 6.5 inch','screen-protectors',NULL,4500,NULL,2600,0,false),
 ('DEMO-SP-02','DEMO full cover glass','screen-protectors',NULL,5500,NULL,3200,0,false),
 ('DEMO-SP-03','DEMO privacy screen protector','screen-protectors',NULL,7500,NULL,4500,0,false),
 ('DEMO-SP-04','DEMO matte anti-glare film','screen-protectors',NULL,4000,NULL,2400,0,false),
 ('DEMO-SP-05','DEMO camera lens protector','screen-protectors',NULL,3500,NULL,2100,0,false),
 ('DEMO-SP-06','DEMO hydrogel film','screen-protectors',NULL,6500,NULL,4000,0,false),
 ('DEMO-PP-01','DEMO waist pouch','phone-pouches',NULL,6500,NULL,4000,0,false),
 ('DEMO-PP-02','DEMO belt pouch','phone-pouches',NULL,5500,NULL,3300,0,false),
 ('DEMO-PP-03','DEMO neck pouch','phone-pouches',NULL,7500,NULL,4500,0,false),
 ('DEMO-PP-04','DEMO crossbody pouch','phone-pouches',NULL,9500,NULL,5800,0,false),
 ('DEMO-PP-05','DEMO sleeve pouch','phone-pouches',NULL,4500,NULL,2700,0,false),
 ('DEMO-PP-06','DEMO waterproof pouch','phone-pouches',NULL,8500,NULL,5200,0,false),
 ('DEMO-PC-01','DEMO silicone cover','phone-covers',NULL,5500,NULL,3200,0,false),
 ('DEMO-PC-02','DEMO transparent cover','phone-covers',NULL,4500,NULL,2700,0,false),
 ('DEMO-PC-03','DEMO leather flip cover','phone-covers',NULL,12000,NULL,7500,0,false),
 ('DEMO-PC-04','DEMO shockproof case','phone-covers',NULL,9500,NULL,5800,0,false),
 ('DEMO-PC-05','DEMO wallet cover','phone-covers',NULL,11000,NULL,6800,0,false),
 ('DEMO-PC-06','DEMO hard shell case','phone-covers',NULL,6500,NULL,4000,0,false),
 ('DEMO-PH-02','DEMO Itel feature phone','small-phones','Itel',15000,NULL,11000,6,true),
 ('DEMO-SPH-01','DEMO Tecno button phone','small-phones','Tecno',18000,NULL,12000,6,false),
 ('DEMO-SPH-02','DEMO Itel keypad phone','small-phones','Itel',16000,NULL,10500,6,false),
 ('DEMO-SPH-03','DEMO feature phone dual SIM','small-phones',NULL,20000,NULL,13000,6,false),
 ('DEMO-SPH-04','DEMO long battery phone','small-phones',NULL,22000,NULL,14500,12,false),
 ('DEMO-SPH-05','DEMO basic phone with torch','small-phones',NULL,14000,NULL,9000,6,false),
 ('DEMO-PH-01','DEMO Tecno Spark smartphone','smartphones','Tecno',135000,125000,100000,12,true),
 ('DEMO-PB-01','DEMO Oraimo 10000mAh power bank','power-banks','Oraimo',18000,NULL,12000,6,true),
 ('DEMO-TC-01','DEMO solar torch','torches',NULL,4500,NULL,2800,0,false),
 ('DEMO-MS-01','DEMO multi-socket','multi-sockets',NULL,8000,NULL,5200,6,false),
 ('DEMO-TL-01','DEMO TV telecommand','telecommands',NULL,5000,NULL,3000,3,false),
 ('DEMO-BL-01','DEMO portable bluetooth speaker','bluetooth','JBL',28000,NULL,18000,12,true),
 ('DEMO-BL-02','DEMO mini bluetooth speaker','bluetooth',NULL,15000,NULL,9500,6,false),
 ('DEMO-BL-03','DEMO bluetooth party speaker','bluetooth',NULL,55000,NULL,36000,12,false),
 ('DEMO-BL-04','DEMO bluetooth headset with mic','bluetooth',NULL,12000,NULL,7500,6,false),
 ('DEMO-BL-05','DEMO bluetooth FM radio speaker','bluetooth',NULL,20000,NULL,13000,12,false),
 ('DEMO-BL-06','DEMO bluetooth hands-free car kit','bluetooth',NULL,9500,NULL,6000,6,false),
 ('DEMO-BL-07','DEMO bluetooth neckband earphones','bluetooth','Oraimo',18000,NULL,11000,6,false),
 ('DEMO-USB-01','DEMO USB flash drive 32GB','usb',NULL,6500,NULL,4000,6,false),
 ('DEMO-USB-02','DEMO USB flash drive 64GB','usb',NULL,9500,NULL,6000,6,false),
 ('DEMO-USB-03','DEMO USB-C flash drive 128GB','usb',NULL,18000,NULL,11500,12,false),
 ('DEMO-USB-04','DEMO USB 3.0 flash drive 256GB','usb',NULL,28000,NULL,18000,12,true),
 ('DEMO-USB-05','DEMO 1TB USB-C portable SSD','usb',NULL,120000,NULL,85000,12,false),
 ('DEMO-USB-06','DEMO 2-in-1 USB-A and USB-C flash drive','usb',NULL,12500,NULL,8000,6,false),
 ('DEMO-MC-01','DEMO memory card 16GB','memory-cards',NULL,5500,NULL,3300,0,false),
 ('DEMO-MC-02','DEMO memory card 32GB','memory-cards',NULL,8500,NULL,5400,0,false),
 ('DEMO-MC-03','DEMO microSD card 64GB','memory-cards',NULL,15000,NULL,9500,0,false),
 ('DEMO-MC-04','DEMO microSD card 128GB','memory-cards',NULL,26000,NULL,17000,6,false),
 ('DEMO-MC-05','DEMO memory card 256GB','memory-cards',NULL,45000,NULL,30000,12,false),
 ('DEMO-MC-06','DEMO 8GB microSD card','memory-cards',NULL,4000,NULL,2400,0,false),
 ('DEMO-CH-09','DEMO wireless charging pad 15W','chargers',NULL,18000,NULL,11000,12,false),
 ('DEMO-CH-10','DEMO iPhone lightning charger cable','chargers',NULL,6500,NULL,4000,6,false),
 ('DEMO-PC-07','DEMO phone case anti-shock','phone-covers',NULL,7500,NULL,4600,0,false),
 ('DEMO-PC-08','DEMO phone cover with screen protector','phone-covers',NULL,8500,NULL,5200,0,false),
 ('DEMO-SP-07','DEMO 9H tempered glass','screen-protectors',NULL,4500,NULL,2600,0,false),
 ('DEMO-RD-01','DEMO rechargeable radio','radios',NULL,12000,NULL,8000,3,false)) v(sku,name,cat,brand,price,dp,cost,w,f)
JOIN categories c ON c.slug=v.cat LEFT JOIN brands b ON b.name=v.brand ON CONFLICT(sku) DO NOTHING;
-- The demo seed runs after the migrations, so make the categories of these demo products visible.
UPDATE categories SET active=true WHERE slug IN ('smartphones','small-phones','radios','telecommands','torches','multi-sockets','headphones','earphones','microphones','chargers','chargers-and-cables','batteries','screen-protectors','phone-pouches','phone-covers','bluetooth','usb','memory-cards');
-- Power banks are removed from the shop (the demo rows stay only for past test orders).
UPDATE categories SET active=false WHERE slug='power-banks';
UPDATE products SET published=false WHERE lower(name) LIKE '%power bank%' OR lower(name) LIKE '%powerbank%' OR category_id IN (SELECT id FROM categories WHERE slug='power-banks');
INSERT INTO stock_movements(product_id,warehouse_id,quantity,type,unit_cost,reference,reason)
SELECT p.id,w.id,50,'PURCHASE',p.purchase_cost,'DEMO-OPENING','DEMO opening stock' FROM products p JOIN warehouses w ON w.name='Main Shop'
WHERE p.demo AND NOT EXISTS(SELECT 1 FROM stock_movements m WHERE m.product_id=p.id AND m.reference='DEMO-OPENING');
INSERT INTO delivery_zones(name,district,fee,free_over,eta_days,cod_allowed) SELECT * FROM (VALUES
 ('Southern town','Southern',1000,50000,1,true),('Kigali city','Kigali',3000,200000,2,true),('Other districts','Other',5000,NULL::int,4,false)) v
WHERE NOT EXISTS(SELECT 1 FROM delivery_zones);
INSERT INTO digital_services(name,institution,description,price,official_url) VALUES
 ('Irembo','Irembo','Help preparing and submitting online applications.',0,'https://irembo.gov.rw'),
 ('RRA','RRA','Declaration and payment help for taxes.',0,'https://www.rra.gov.rw'),
 ('RDB','RDB','Business registration and other business services.',0,'https://rdb.rw'),
 ('RSSB','RSSB','Help with social security and health insurance processes.',0,'https://www.rssb.rw'),
 ('RURA','RURA','Motorcycle authorisation and other transport services.',0,'https://rura.rw'),
 ('Bank Agent','BANK_AGENT','Bank agent help with BK, BPR, Equity, I&M and others.',0,NULL),
 ('Mobile Money','MOBILE_MONEY','Help with Mobile Money where the service allows it.',0,NULL),
 ('Utility bills','UTILITY_BILLS','Help paying REG electricity and WASAC water bills.',0,NULL)
ON CONFLICT(name) DO UPDATE SET institution=EXCLUDED.institution, description=EXCLUDED.description, price=0, official_url=EXCLUDED.official_url, active=true;
INSERT INTO promotions(name,code,kind,value,min_order,per_customer_limit) SELECT 'DEMO welcome coupon','KARIBU','PERCENT',5,10000,1 WHERE NOT EXISTS(SELECT 1 FROM promotions WHERE code='KARIBU');
-- DEMO limited-time automatic offers (no code needed) so the storefront can show real flash-sale countdowns.
INSERT INTO promotions(name,kind,value,scope,min_order,max_discount,priority,starts_at,ends_at)
SELECT 'DEMO Flash sale: 10% off', 'PERCENT', 10, 'ALL', 25000, 15000, 10, now()-interval '1 day', now()+interval '10 days'
WHERE NOT EXISTS(SELECT 1 FROM promotions WHERE name='DEMO Flash sale: 10% off');
INSERT INTO promotions(name,kind,value,scope,min_order,max_discount,priority,starts_at,ends_at)
SELECT 'DEMO Weekend deal: 5% off everything', 'PERCENT', 5, 'ALL', 10000, 8000, 5, now()-interval '1 day', now()+interval '4 days'
WHERE NOT EXISTS(SELECT 1 FROM promotions WHERE name='DEMO Weekend deal: 5% off everything');

-- TEST DATA for dashboard checks. Every record starts with TEST and test users have demo=true.
-- Password for every TEST user: Test12345!
INSERT INTO users(email,password_hash,full_name,phone,email_verified,demo,status) VALUES
 ('test.superadmin@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Super Admin','+250788000010',true,true,'ACTIVE'),
 ('test.admin@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Admin User','+250788000011',true,true,'ACTIVE'),
 ('test.salesmanager@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Sales Manager','+250788000012',true,true,'ACTIVE'),
 ('test.salesstaff@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Sales Staff','+250788000013',true,true,'ACTIVE'),
 ('test.inventorymanager@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Inventory Manager','+250788000014',true,true,'ACTIVE'),
 ('test.deliverymanager@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Delivery Manager','+250788000015',true,true,'ACTIVE'),
 ('test.deliveryagent@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Delivery Agent','+250788000016',true,true,'ACTIVE'),
 ('test.financemanager@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Finance Manager','+250788000017',true,true,'ACTIVE'),
 ('test.supportagent@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Support Agent','+250788000018',true,true,'ACTIVE'),
 ('test.technician@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Technician','+250788000019',true,true,'ACTIVE'),
 ('test.warehouse@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Warehouse Staff','+250788000020',true,true,'ACTIVE'),
 ('test.marketing@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Marketing Manager','+250788000021',true,true,'ACTIVE'),
 ('test.customer@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Amina Customer','+250788000001',true,true,'ACTIVE'),
 ('test.customer2@baraka.test','$2a$12$WLh3xoKCOt/g8S7AFj.2..VnaVVDR6zFdAYgkTTIB9hc2oI.80wVW','TEST Eric Customer','+250788000002',true,true,'ACTIVE')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles(user_id,role_id)
SELECT u.id,r.id FROM (VALUES
 ('test.superadmin@baraka.test','SUPER_ADMIN'),('test.admin@baraka.test','ADMIN'),
 ('test.salesmanager@baraka.test','ADMIN'),('test.salesstaff@baraka.test','ADMIN'),
 ('test.inventorymanager@baraka.test','ADMIN'),('test.deliverymanager@baraka.test','ADMIN'),
 ('test.deliveryagent@baraka.test','ADMIN'),('test.financemanager@baraka.test','ADMIN'),
 ('test.supportagent@baraka.test','ADMIN'),('test.technician@baraka.test','ADMIN'),
 ('test.warehouse@baraka.test','ADMIN'),('test.marketing@baraka.test','ADMIN'),
 ('test.customer@baraka.test','CUSTOMER'),('test.customer2@baraka.test','CUSTOMER')
) v(e,c) JOIN users u ON lower(u.email)=v.e JOIN roles r ON r.code=v.c ON CONFLICT DO NOTHING;
INSERT INTO customer_profiles(user_id,district,sector,address,segment,notes)
SELECT u.id,'Kigali','Gasabo','TEST Kimironko','TEST','TEST customer account' FROM users u
WHERE u.email IN ('test.customer@baraka.test','test.customer2@baraka.test') ON CONFLICT DO NOTHING;

DO $$
DECLARE
  v_cust bigint; v_cust2 bigint; v_staff bigint; v_agent bigint; v_support bigint;
  v_prod bigint; v_prod2 bigint; v_prod3 bigint; v_zone bigint;
  v_order bigint; v_pay bigint; v_svc bigint; v_ticket bigint;
BEGIN
  SELECT id INTO v_cust FROM users WHERE email='test.customer@baraka.test';
  SELECT id INTO v_cust2 FROM users WHERE email='test.customer2@baraka.test';
  SELECT id INTO v_staff FROM users WHERE email='test.salesstaff@baraka.test';
  SELECT id INTO v_agent FROM users WHERE email='test.deliveryagent@baraka.test';
  SELECT id INTO v_support FROM users WHERE email='test.supportagent@baraka.test';
  SELECT id INTO v_prod FROM products WHERE sku='DEMO-PH-01';
  SELECT id INTO v_prod2 FROM products WHERE sku='DEMO-EB-01';
  SELECT id INTO v_prod3 FROM products WHERE sku='DEMO-BL-01';
  SELECT id INTO v_zone FROM delivery_zones WHERE name='Kigali city';

  -- TEST counter sale today (paid, delivered) for today's sales card and sales trend.
  IF NOT EXISTS (SELECT 1 FROM orders WHERE idempotency_key='TEST-SEED-POS-1') THEN
    v_order := place_order(NULL,'TEST Walk-in customer','+250788000001',jsonb_build_array(jsonb_build_object('productId',v_prod,'quantity',1)),'CASH',NULL,NULL,NULL,'TEST-SEED-POS-1','POS',v_staff);
    INSERT INTO payments(order_id,reference,method,amount) VALUES(v_order,'TEST-PAY-POS-1','CASH',(SELECT total FROM orders WHERE id=v_order)) RETURNING id INTO v_pay;
    PERFORM settle_payment(v_pay, v_staff);
    UPDATE orders SET status='PROCESSING' WHERE id=v_order;
    UPDATE orders SET status='READY_FOR_PICKUP' WHERE id=v_order;
    UPDATE orders SET status='DELIVERED' WHERE id=v_order;
  END IF;
  -- TEST counter sale 2 days ago (paid, delivered) so the sales chart has more than one day.
  IF NOT EXISTS (SELECT 1 FROM orders WHERE idempotency_key='TEST-SEED-POS-2') THEN
    v_order := place_order(NULL,'TEST Walk-in customer 2','+250788000002',jsonb_build_array(jsonb_build_object('productId',v_prod3,'quantity',1)),'CASH',NULL,NULL,NULL,'TEST-SEED-POS-2','POS',v_staff);
    INSERT INTO payments(order_id,reference,method,amount) VALUES(v_order,'TEST-PAY-POS-2','CASH',(SELECT total FROM orders WHERE id=v_order)) RETURNING id INTO v_pay;
    PERFORM settle_payment(v_pay, v_staff);
    UPDATE orders SET status='PROCESSING' WHERE id=v_order;
    UPDATE orders SET status='READY_FOR_PICKUP' WHERE id=v_order;
    UPDATE orders SET status='DELIVERED' WHERE id=v_order;
    UPDATE orders SET created_at=now()-interval '2 days', updated_at=now()-interval '2 days' WHERE id=v_order;
    UPDATE invoices SET issued_at=now()-interval '2 days' WHERE order_id=v_order;
    UPDATE payments SET created_at=now()-interval '2 days' WHERE order_id=v_order;
  END IF;
  -- TEST delivery orders (one assigned, one waiting) for the deliveries page.
  IF NOT EXISTS (SELECT 1 FROM orders WHERE idempotency_key='TEST-SEED-COD-1') THEN
    v_order := place_order(v_cust,'TEST Amina Customer','+250788000001',jsonb_build_array(jsonb_build_object('productId',v_prod2,'quantity',1)),'COD',v_zone,'TEST Kigali, Gasabo, Kimironko',NULL,'TEST-SEED-COD-1','ONLINE',NULL);
    PERFORM confirm_order(v_order, v_staff);
    UPDATE deliveries SET agent_id=v_agent, status='ASSIGNED', assigned_at=now() WHERE order_id=v_order;
    INSERT INTO delivery_assignments(delivery_id,actor_id,action,note) SELECT id,v_staff,'ASSIGN','TEST seed' FROM deliveries WHERE order_id=v_order;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM orders WHERE idempotency_key='TEST-SEED-COD-2') THEN
    v_order := place_order(v_cust2,'TEST Eric Customer','+250788000002',jsonb_build_array(jsonb_build_object('productId',v_prod3,'quantity',1)),'COD',v_zone,'TEST Kigali, Gasabo',NULL,'TEST-SEED-COD-2','ONLINE',NULL);
    PERFORM confirm_order(v_order, v_staff);
  END IF;

  -- TEST service requests (open, in progress, completed).
  SELECT id INTO v_svc FROM digital_services WHERE name='Irembo';
  INSERT INTO service_requests(reference,service_id,customer_id,details,status)
  SELECT 'SR-TEST0001',v_svc,v_cust,'TEST request: help with an Irembo application.','SUBMITTED'
  WHERE NOT EXISTS (SELECT 1 FROM service_requests WHERE reference='SR-TEST0001');
  SELECT id INTO v_svc FROM digital_services WHERE name='RRA';
  INSERT INTO service_requests(reference,service_id,customer_id,details,status,assigned_to,charge)
  SELECT 'SR-TEST0002',v_svc,v_cust2,'TEST request: tax declaration help.','PROCESSING',v_support,5000
  WHERE NOT EXISTS (SELECT 1 FROM service_requests WHERE reference='SR-TEST0002');
  SELECT id INTO v_svc FROM digital_services WHERE name='RSSB';
  INSERT INTO service_requests(reference,service_id,customer_id,details,status,assigned_to,charge,paid)
  SELECT 'SR-TEST0003',v_svc,v_cust,'TEST request: RSSB registration help.','COMPLETED',v_support,7500,true
  WHERE NOT EXISTS (SELECT 1 FROM service_requests WHERE reference='SR-TEST0003');
  INSERT INTO service_messages(request_id,author_id,body)
  SELECT s.id,v_support,'TEST note: we are checking your documents.'
  FROM service_requests s WHERE s.reference IN ('SR-TEST0002','SR-TEST0003')
    AND NOT EXISTS (SELECT 1 FROM service_messages m WHERE m.request_id=s.id AND m.body='TEST note: we are checking your documents.');

  -- TEST support tickets (one open, one closed).
  INSERT INTO support_tickets(customer_id,subject,priority,status,sla_due_at)
  SELECT v_cust,'TEST Ticket: Cannot sign in','HIGH','OPEN',now()+interval '1 day'
  WHERE NOT EXISTS (SELECT 1 FROM support_tickets WHERE subject='TEST Ticket: Cannot sign in');
  INSERT INTO support_tickets(customer_id,subject,priority,status,assigned_to)
  SELECT v_cust2,'TEST Ticket: Delivery question','LOW','CLOSED',v_support
  WHERE NOT EXISTS (SELECT 1 FROM support_tickets WHERE subject='TEST Ticket: Delivery question');
  INSERT INTO ticket_messages(ticket_id,author_id,body)
  SELECT t.id,v_cust,'TEST ticket message: I cannot sign in on my phone.'
  FROM support_tickets t WHERE t.subject='TEST Ticket: Cannot sign in'
    AND NOT EXISTS (SELECT 1 FROM ticket_messages m WHERE m.ticket_id=t.id);
  INSERT INTO ticket_messages(ticket_id,author_id,body)
  SELECT t.id,v_support,'TEST reply: this is resolved.'
  FROM support_tickets t WHERE t.subject='TEST Ticket: Delivery question'
    AND NOT EXISTS (SELECT 1 FROM ticket_messages m WHERE m.ticket_id=t.id);

  -- TEST notifications, repair job and expense for the matching dashboards.
  INSERT INTO notifications(user_id,title,body)
  SELECT v_cust,'TEST notification','TEST notification body for dashboard checks.'
  WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE user_id=v_cust AND title='TEST notification');
  INSERT INTO repair_jobs(reference,customer_name,customer_phone,device,problem,status,cost,technician_id)
  SELECT 'RJ-TEST001','TEST Amina Customer','+250788000001','TEST smartphone','TEST screen repair','REPAIRING',12000,
    (SELECT id FROM users WHERE email='test.technician@baraka.test')
  WHERE NOT EXISTS (SELECT 1 FROM repair_jobs WHERE reference='RJ-TEST001');
  INSERT INTO expenses(category,amount,spent_on,reference,created_by)
  SELECT 'OTHER',2500,current_date,'TEST-EXPENSE-1',(SELECT id FROM users WHERE email='test.financemanager@baraka.test')
  WHERE NOT EXISTS (SELECT 1 FROM expenses WHERE reference='TEST-EXPENSE-1');

  -- TEST banner and advertising campaign (inactive/paused so the storefront is not changed).
  INSERT INTO cms_content(slot,title,body,sort_order,active)
  SELECT 'HERO','TEST banner','TEST banner for dashboard checks.',0,false
  WHERE NOT EXISTS (SELECT 1 FROM cms_content WHERE title='TEST banner');
  INSERT INTO advertising_campaigns(name,headline,placement,status,budget)
  SELECT 'TEST campaign','TEST headline','HOME_BANNER','PAUSED',0
  WHERE NOT EXISTS (SELECT 1 FROM advertising_campaigns WHERE name='TEST campaign');

  INSERT INTO audit_logs(actor_id,action,entity,entity_id,after_value)
  SELECT (SELECT id FROM users WHERE email='test.superadmin@baraka.test'),'TEST_SEED','test_data',NULL,'Seeded TEST data for dashboard checks'
  WHERE NOT EXISTS (SELECT 1 FROM audit_logs WHERE action='TEST_SEED' AND entity='test_data');
END $$;
