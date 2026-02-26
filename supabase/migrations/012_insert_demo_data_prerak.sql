-- Demo data for user: Prerak Pithadiya (prerakpithadiya@gmail.com)
-- Ensure this user exists; this script assumes the user_id is known.
-- Replace :USER_ID with the actual UUID for prerakpithadiya@gmail.com.

-- Step 1: Insert the user if not exists (run this first to get the UUID)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'prerakpithadiya@gmail.com') THEN
    INSERT INTO users (id, name, email, role, organization_id, mobile, join_date, created_by_user_id, created_source, credentials_provided)
    VALUES (
      gen_random_uuid(),
      'Prerak Pithadiya',
      'prerakpithadiya@gmail.com',
      'admin',
      gen_random_uuid(),
      '9876543210',
      NOW(),
      NULL,
      'self',
      true
    );
  END IF;
END
$$;

-- Step 2: Capture the user_id for the demo user
-- You can run: SELECT id FROM users WHERE email = 'prerakpithadiya@gmail.com';
-- Replace the placeholder below with the actual UUID.

DO $$
DECLARE
  demo_user_id UUID;
  demo_org_id UUID;
BEGIN
  SELECT id INTO demo_user_id FROM users WHERE email = 'prerakpithadiya@gmail.com';
  SELECT organization_id INTO demo_org_id FROM users WHERE email = 'prerakpithadiya@gmail.com';
  IF demo_user_id IS NULL THEN
    RAISE EXCEPTION 'Demo user not found. Please run the user-insert block first.';
  END IF;

  -- Clean existing demo data for this user to avoid duplicates on rerun
  DELETE FROM bill_items WHERE user_id = demo_user_id;
  DELETE FROM udhaar_transactions WHERE user_id = demo_user_id;
  DELETE FROM payment_transactions WHERE user_id = demo_user_id;
  DELETE FROM customers WHERE user_id = demo_user_id;
  DELETE FROM items WHERE user_id = demo_user_id;

  -- Insert 30 Customers
  INSERT INTO customers (id, name, email, mobile, balance, status, join_date, user_id, organization_id)
  SELECT
    gen_random_uuid(),
    'Customer ' || generate_series,
    'customer' || generate_series || '@example.com',
    '987654' || LPAD(generate_series::text, 4, '0'),
    (random() * 20000 - 10000)::numeric(12,2),
    CASE WHEN random() > 0.2 THEN 'active' ELSE 'inactive' END,
    NOW() - (random() * INTERVAL '2 years'),
    demo_user_id,
    demo_org_id
  FROM generate_series(1, 30);

  -- Insert 30 Items
  INSERT INTO items (id, name, code, hsn_code, price, unit, category, description, user_id, organization_id)
  SELECT
    gen_random_uuid(),
    CASE generate_series
      WHEN 1 THEN 'Urea Fertilizer'
      WHEN 2 THEN 'DAP'
      WHEN 3 THEN 'MOP'
      WHEN 4 THEN 'Wheat Seeds'
      WHEN 5 THEN 'Rice Seeds'
      WHEN 6 THEN 'Cotton Seeds'
      WHEN 7 THEN 'Pesticide Plus'
      WHEN 8 THEN 'Insecticide X'
      WHEN 9 THEN 'Herbicide Z'
      WHEN 10 THEN 'Fungicide Y'
      WHEN 11 THEN 'Micronutrient Mix'
      WHEN 12 THEN 'Bio Fertilizer'
      WHEN 13 THEN 'Organic Compost'
      WHEN 14 THEN 'Vermicompost'
      WHEN 15 THEN 'Neem Cake'
      WHEN 16 THEN 'Bone Meal'
      WHEN 17 THEN 'Blood Meal'
      WHEN 18 THEN 'Fish Emulsion'
      WHEN 19 THEN 'Seaweed Extract'
      WHEN 20 THEN 'Humic Acid'
      WHEN 21 THEN 'Gypsum'
      WHEN 22 THEN 'Lime'
      WHEN 23 THEN 'Zinc Sulphate'
      WHEN 24 THEN 'Ferrous Sulphate'
      WHEN 25 THEN 'Copper Sulphate'
      WHEN 26 THEN 'Manganese Sulphate'
      WHEN 27 THEN 'Borax'
      WHEN 28 THEN 'Ammonium Nitrate'
      WHEN 29 THEN 'Calcium Nitrate'
      WHEN 30 THEN 'Potassium Nitrate'
      ELSE 'Product ' || generate_series
    END,
    'ITEM' || LPAD(generate_series::text, 3, '0'),
    (CASE WHEN generate_series <= 10 THEN '3101' WHEN generate_series <= 20 THEN '1209' ELSE '3808' END) || LPAD((generate_series % 100)::text, 2, '0'),
    (random() * 1000 + 50)::numeric(10,2),
    CASE WHEN generate_series <= 15 THEN 'kg' WHEN generate_series <= 25 THEN 'L' ELSE 'Pack' END,
    CASE WHEN generate_series <= 10 THEN 'Fertilizers' WHEN generate_series <= 20 THEN 'Seeds' ELSE 'Insecticides' END,
    'Demo product ' || generate_series || ' for testing purposes.',
    demo_user_id,
    demo_org_id
  FROM generate_series(1, 30);

  -- Insert 30 Udhaar Transactions (with corresponding Bill Items)
  INSERT INTO udhaar_transactions (id, customer_id, customer_name, bill_number, date, due_date, amount, status, category, discount, transport_charge, round_off, user_id, organization_id)
  SELECT
    gen_random_uuid(),
    (SELECT id FROM customers WHERE user_id = demo_user_id ORDER BY random() LIMIT 1),
    (SELECT name FROM customers WHERE user_id = demo_user_id ORDER BY random() LIMIT 1),
    'BILL' || LPAD(generate_series::text, 4, '0'),
    NOW() - (random() * INTERVAL '1 year'),
    NOW() + (random() * INTERVAL '180 days'),
    (random() * 50000 + 5000)::numeric(12,2),
    CASE WHEN random() > 0.6 THEN 'Paid' ELSE 'Unpaid' END,
    CASE WHEN generate_series <= 10 THEN 'Fertilizers' WHEN generate_series <= 20 THEN 'Seeds' ELSE 'Insecticides' END,
    (random() * 2000)::numeric(10,2),
    (random() * 500)::numeric(10,2),
    (random() * 100 - 50)::numeric(10,2),
    demo_user_id,
    demo_org_id
  FROM generate_series(1, 30);

  -- Insert Bill Items for each Udhaar Transaction (2-5 items per bill)
  INSERT INTO bill_items (id, udhaar_transaction_id, item_id, name, quantity, unit, rate, amount, user_id, organization_id)
  SELECT
    gen_random_uuid(),
    t.id,
    i.id,
    i.name,
    (random() * 100 + 10)::numeric(10,2),
    i.unit,
    i.price,
    (i.price * (random() * 100 + 10))::numeric(10,2),
    demo_user_id,
    demo_org_id
  FROM (SELECT id, user_id FROM udhaar_transactions WHERE user_id = demo_user_id) t
  CROSS JOIN LATERAL (
    SELECT id, name, unit, price
    FROM items
    WHERE user_id = demo_user_id
    ORDER BY random()
    LIMIT (floor(random() * 4) + 2)::int
  ) i;

  -- Insert 30 Payment Transactions
  INSERT INTO payment_transactions (id, bill_number, customer_id, customer_name, date, paid_date, amount, payment_mode, reference_number, status, user_id, organization_id)
  SELECT
    gen_random_uuid(),
    'PAY' || LPAD(generate_series::text, 4, '0'),
    (SELECT id FROM customers WHERE user_id = demo_user_id ORDER BY random() LIMIT 1),
    (SELECT name FROM customers WHERE user_id = demo_user_id ORDER BY random() LIMIT 1),
    NOW() - (random() * INTERVAL '1 year'),
    CASE WHEN random() > 0.3 THEN NOW() - (random() * INTERVAL '30 days') ELSE NULL END,
    (random() * 30000 + 2000)::numeric(12,2),
    CASE WHEN generate_series % 6 = 0 THEN 'Cash'
         WHEN generate_series % 6 = 1 THEN 'UPI'
         WHEN generate_series % 6 = 2 THEN 'Bank Transfer'
         WHEN generate_series % 6 = 3 THEN 'Cheque'
         WHEN generate_series % 6 = 4 THEN 'Card'
         ELSE 'Online'
    END,
    'REF' || LPAD(generate_series::text, 6, '0'),
    CASE WHEN random() > 0.2 THEN 'Paid' ELSE 'Pending' END,
    demo_user_id,
    demo_org_id
  FROM generate_series(1, 30);

END
$$;
