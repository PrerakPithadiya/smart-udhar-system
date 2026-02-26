-- Ensure user_id foreign keys cascade on user id migration

DO $$
BEGIN
  -- Customers
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_customers_user_id') THEN
    ALTER TABLE public.customers DROP CONSTRAINT fk_customers_user_id;
  END IF;
  ALTER TABLE public.customers
    ADD CONSTRAINT fk_customers_user_id
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE;

  -- Items
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_items_user_id') THEN
    ALTER TABLE public.items DROP CONSTRAINT fk_items_user_id;
  END IF;
  ALTER TABLE public.items
    ADD CONSTRAINT fk_items_user_id
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON DELETE CASCADEf
    ON UPDATE CASCADE;

  -- Udhaar Transactions
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_udhaar_transactions_user_id') THEN
    ALTER TABLE public.udhaar_transactions DROP CONSTRAINT fk_udhaar_transactions_user_id;
  END IF;
  ALTER TABLE public.udhaar_transactions
    ADD CONSTRAINT fk_udhaar_transactions_user_id
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE;

  -- Payment Transactions
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_payment_transactions_user_id') THEN
    ALTER TABLE public.payment_transactions DROP CONSTRAINT fk_payment_transactions_user_id;
  END IF;
  ALTER TABLE public.payment_transactions
    ADD CONSTRAINT fk_payment_transactions_user_id
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE;

  -- Bill Items
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_bill_items_user_id') THEN
    ALTER TABLE public.bill_items DROP CONSTRAINT fk_bill_items_user_id;
  END IF;
  ALTER TABLE public.bill_items
    ADD CONSTRAINT fk_bill_items_user_id
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE;
END
$$;
