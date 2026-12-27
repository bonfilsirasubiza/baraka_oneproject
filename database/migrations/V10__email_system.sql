-- Real email login: pending email change, change-email tokens, and the email log / queue.

ALTER TABLE users ADD COLUMN IF NOT EXISTS pending_email text;
CREATE UNIQUE INDEX IF NOT EXISTS users_pending_email_uq ON users(lower(pending_email)) WHERE pending_email IS NOT NULL;

ALTER TABLE user_tokens DROP CONSTRAINT IF EXISTS user_tokens_purpose_check;
ALTER TABLE user_tokens ADD CONSTRAINT user_tokens_purpose_check CHECK(purpose IN('VERIFY','RESET','CHANGE_EMAIL'));

-- Every outgoing email is written here first. A background worker sends it and retries failures.
-- The same table is the log shown in the Super Admin dashboard.
CREATE TABLE IF NOT EXISTS email_log(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_ref text,
  user_id bigint REFERENCES users ON DELETE SET NULL,
  recipient text NOT NULL,
  recipient_role text NOT NULL DEFAULT 'CUSTOMER' CHECK(recipient_role IN('CUSTOMER','ADMIN','SUPER_ADMIN','SYSTEM')),
  kind text NOT NULL DEFAULT 'CUSTOMER' CHECK(kind IN('CUSTOMER','ADMIN','SUPER_ADMIN','SUPER_ADMIN_COPY','SYSTEM')),
  action text NOT NULL,
  subject text NOT NULL,
  body_html text NOT NULL,
  body_text text NOT NULL,
  status text NOT NULL DEFAULT 'QUEUED' CHECK(status IN('QUEUED','SENT','FAILED')),
  attempts int NOT NULL DEFAULT 0,
  last_error text,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS email_log_queue_idx ON email_log(status, next_attempt_at);
CREATE INDEX IF NOT EXISTS email_log_created_idx ON email_log(created_at DESC);
CREATE INDEX IF NOT EXISTS email_log_recipient_idx ON email_log(lower(recipient));

-- V9 folded the other staff roles into ADMIN. Give ADMIN the delivery agent permission back,
-- so the delivery screens and delivery agent actions work for Admins.
INSERT INTO role_permissions(role_id, permission)
SELECT r.id, 'DELIVERY_EXECUTE' FROM roles r WHERE r.code='ADMIN'
ON CONFLICT DO NOTHING;
