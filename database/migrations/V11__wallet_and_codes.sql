-- 6-digit email verification codes (10 minute life, 5 tries, resend after 60 seconds).
CREATE TABLE IF NOT EXISTS email_verification_codes(
  user_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  sent_at timestamptz NOT NULL DEFAULT now()
);

-- Test wallet: TEST MONEY only. It is switched off on the live site by configuration.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check;
ALTER TABLE orders ADD CONSTRAINT orders_payment_method_check
  CHECK(payment_method IN('MTN_MOMO','AIRTEL_MONEY','BANK_TRANSFER','CASH','COD','CARD','TEST_WALLET'));

CREATE TABLE IF NOT EXISTS wallets(
  user_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance numeric(14,2) NOT NULL DEFAULT 0 CHECK(balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wallet_transactions(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK(type IN('TOPUP','PAYMENT','REFUND')),
  direction text NOT NULL CHECK(direction IN('CREDIT','DEBIT')),
  amount numeric(14,2) NOT NULL CHECK(amount > 0),
  balance_after numeric(14,2) NOT NULL CHECK(balance_after >= 0),
  reference text NOT NULL UNIQUE,
  order_id bigint REFERENCES orders(id) ON DELETE SET NULL,
  note text,
  idempotency_key text UNIQUE,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wallet_transactions_user_ix ON wallet_transactions(user_id, created_at DESC);

-- Staff who may view customer wallet transactions (role based).
INSERT INTO permissions(code, description) VALUES ('WALLET_VIEW', 'View customer test wallet transactions')
ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id, permission)
SELECT r.id, 'WALLET_VIEW' FROM roles r WHERE r.code IN ('SUPER_ADMIN','ADMIN')
ON CONFLICT DO NOTHING;
