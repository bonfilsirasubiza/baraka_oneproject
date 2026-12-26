-- Roles: the platform keeps only three roles: Super Admin, Admin and Customer.
-- Users who had another staff role become Admin. Customers stay customers.
INSERT INTO user_roles(user_id, role_id)
SELECT DISTINCT ur.user_id, a.id
FROM user_roles ur
JOIN roles r ON r.id = ur.role_id
CROSS JOIN roles a
WHERE r.code NOT IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER')
  AND a.code = 'ADMIN'
ON CONFLICT DO NOTHING;

DELETE FROM user_roles ur
USING roles r
WHERE r.id = ur.role_id
  AND r.code NOT IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER');

DELETE FROM roles
WHERE code NOT IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER');

-- Eighth service: pay electricity and water bills.
INSERT INTO digital_services(name, institution, description, price, official_url, published, active)
SELECT 'Utility bills', 'UTILITY_BILLS', 'Help paying REG electricity and WASAC water bills.', 0, NULL, true, true
WHERE NOT EXISTS (SELECT 1 FROM digital_services WHERE name = 'Utility bills');

UPDATE digital_services SET published = true, active = true WHERE name = 'Utility bills';
