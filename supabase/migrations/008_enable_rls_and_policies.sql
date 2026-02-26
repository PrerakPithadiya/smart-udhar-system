-- Enable Row Level Security (RLS) and create strict per-user policies
-- Requires client to be authenticated with Supabase Auth.

-- USERS (profile table)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_select_own" ON public.users;
DROP POLICY IF EXISTS "users_insert_own" ON public.users;
DROP POLICY IF EXISTS "users_update_own" ON public.users;

CREATE POLICY "users_select_own"
ON public.users
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "users_insert_own"
ON public.users
FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_own"
ON public.users
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- CUSTOMERS
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "customers_select_own" ON public.customers;
DROP POLICY IF EXISTS "customers_insert_own" ON public.customers;
DROP POLICY IF EXISTS "customers_update_own" ON public.customers;
DROP POLICY IF EXISTS "customers_delete_own" ON public.customers;

CREATE POLICY "customers_select_own"
ON public.customers
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "customers_insert_own"
ON public.customers
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "customers_update_own"
ON public.customers
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "customers_delete_own"
ON public.customers
FOR DELETE
USING (auth.uid() = user_id);


-- ITEMS
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "items_select_own" ON public.items;
DROP POLICY IF EXISTS "items_insert_own" ON public.items;
DROP POLICY IF EXISTS "items_update_own" ON public.items;
DROP POLICY IF EXISTS "items_delete_own" ON public.items;

CREATE POLICY "items_select_own"
ON public.items
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "items_insert_own"
ON public.items
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "items_update_own"
ON public.items
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "items_delete_own"
ON public.items
FOR DELETE
USING (auth.uid() = user_id);


-- UDHAAR TRANSACTIONS
ALTER TABLE public.udhaar_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "udhaar_select_own" ON public.udhaar_transactions;
DROP POLICY IF EXISTS "udhaar_insert_own" ON public.udhaar_transactions;
DROP POLICY IF EXISTS "udhaar_update_own" ON public.udhaar_transactions;
DROP POLICY IF EXISTS "udhaar_delete_own" ON public.udhaar_transactions;

CREATE POLICY "udhaar_select_own"
ON public.udhaar_transactions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "udhaar_insert_own"
ON public.udhaar_transactions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "udhaar_update_own"
ON public.udhaar_transactions
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "udhaar_delete_own"
ON public.udhaar_transactions
FOR DELETE
USING (auth.uid() = user_id);


-- PAYMENT TRANSACTIONS
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payments_select_own" ON public.payment_transactions;
DROP POLICY IF EXISTS "payments_insert_own" ON public.payment_transactions;
DROP POLICY IF EXISTS "payments_update_own" ON public.payment_transactions;
DROP POLICY IF EXISTS "payments_delete_own" ON public.payment_transactions;

CREATE POLICY "payments_select_own"
ON public.payment_transactions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "payments_insert_own"
ON public.payment_transactions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "payments_update_own"
ON public.payment_transactions
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "payments_delete_own"
ON public.payment_transactions
FOR DELETE
USING (auth.uid() = user_id);


-- BILL ITEMS
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bill_items_select_own" ON public.bill_items;
DROP POLICY IF EXISTS "bill_items_insert_own" ON public.bill_items;
DROP POLICY IF EXISTS "bill_items_update_own" ON public.bill_items;
DROP POLICY IF EXISTS "bill_items_delete_own" ON public.bill_items;

CREATE POLICY "bill_items_select_own"
ON public.bill_items
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "bill_items_insert_own"
ON public.bill_items
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "bill_items_update_own"
ON public.bill_items
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "bill_items_delete_own"
ON public.bill_items
FOR DELETE
USING (auth.uid() = user_id);
