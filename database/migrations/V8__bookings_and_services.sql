-- Bookings: a customer reserves a date and time for a service.
CREATE SEQUENCE booking_ref_seq;
CREATE TABLE bookings(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference text NOT NULL UNIQUE DEFAULT 'BK-' || lpad(nextval('booking_ref_seq')::text, 6, '0'),
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text,
  service_id bigint REFERENCES digital_services(id) ON DELETE SET NULL,
  service_name text NOT NULL,
  preferred_date date NOT NULL,
  preferred_time text,
  notes text,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','CONFIRMED','COMPLETED','CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bookings_user_ix ON bookings(user_id);
CREATE INDEX bookings_status_ix ON bookings(status);

-- Services: photo and a separate draft/published switch.
ALTER TABLE digital_services ADD COLUMN image_url text;
ALTER TABLE digital_services ADD COLUMN published boolean NOT NULL DEFAULT true;
UPDATE digital_services SET published = active;

INSERT INTO permissions(code, description) VALUES ('BOOKING_HANDLE', 'Handle bookings') ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id, permission)
SELECT r.id, 'BOOKING_HANDLE' FROM roles r WHERE r.code IN ('SUPER_ADMIN','ADMIN','SUPPORT_AGENT')
ON CONFLICT DO NOTHING;
