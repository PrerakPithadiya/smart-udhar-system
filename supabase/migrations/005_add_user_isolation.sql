-- Add per-user data isolation across domain tables
-- Each row is owned by a specific user_id. App queries must filter by user_id.

-- Customers
ALTER TABLE customers ADD COLUMN IF NOT EXISTS user_id UUID;
UPDATE customers
SET user_id = (SELECT id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE user_id IS NULL;
ALTER TABLE customers ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);

-- Items
ALTER TABLE items ADD COLUMN IF NOT EXISTS user_id UUID;
UPDATE items
SET user_id = (SELECT id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE user_id IS NULL;
ALTER TABLE items ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id);

-- Udhaar Transactions
ALTER TABLE udhaar_transactions ADD COLUMN IF NOT EXISTS user_id UUID;
UPDATE udhaar_transactions
SET user_id = (SELECT id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE user_id IS NULL;
ALTER TABLE udhaar_transactions ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_udhaar_transactions_user_id ON udhaar_transactions(user_id);

-- Payment Transactions
ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS user_id UUID;
UPDATE payment_transactions
SET user_id = (SELECT id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE user_id IS NULL;
ALTER TABLE payment_transactions ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON payment_transactions(user_id);

-- Bill Items
ALTER TABLE bill_items ADD COLUMN IF NOT EXISTS user_id UUID;
UPDATE bill_items
SET user_id = (SELECT id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE user_id IS NULL;
ALTER TABLE bill_items ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bill_items_user_id ON bill_items(user_id);

-- Optional: add foreign keys (separate statements so existing data must be valid)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_customers_user_id'
  ) THEN
    ALTER TABLE public.customers
      ADD CONSTRAINT fk_customers_user_id
      FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_items_user_id'
  ) THEN
    ALTER TABLE public.items
      ADD CONSTRAINT fk_items_user_id
      FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_udhaar_transactions_user_id'
  ) THEN
    ALTER TABLE public.udhaar_transactions
      ADD CONSTRAINT fk_udhaar_transactions_user_id
      FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_payment_transactions_user_id'
  ) THEN
    ALTER TABLE public.payment_transactions
      ADD CONSTRAINT fk_payment_transactions_user_id
      FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_bill_items_user_id'
  ) THEN
    ALTER TABLE public.bill_items
      ADD CONSTRAINT fk_bill_items_user_id
      FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;
END
$$;

-- Keep RLS disabled for dev
ALTER TABLE customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE items DISABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items DISABLE ROW LEVEL SECURITY;
