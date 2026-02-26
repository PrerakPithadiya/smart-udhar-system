-- Force clean drop and recreate to avoid dependency errors
DROP TABLE IF EXISTS payment_transactions CASCADE;
DROP TABLE IF EXISTS udhaar_transactions CASCADE;
DROP TABLE IF EXISTS bill_items CASCADE;
DROP TABLE IF EXISTS items CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Recreate tables with gen_random_uuid() and user_id columns from the start
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    avatar TEXT,
    role VARCHAR(50) CHECK (role IN ('admin', 'user', 'editor')) DEFAULT 'user',
    business_name VARCHAR(255),
    organization_id UUID NOT NULL DEFAULT gen_random_uuid(),
    mobile VARCHAR(20),
    password_hash TEXT,
    join_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Additional columns for auth integration
    created_by_user_id UUID,
    created_source VARCHAR(50),
    credentials_provided BOOLEAN DEFAULT false
);

CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    mobile VARCHAR(20) NOT NULL,
    balance DECIMAL(12,2) DEFAULT 0,
    status VARCHAR(50) CHECK (status IN ('active', 'inactive')) DEFAULT 'active',
    last_activity TIMESTAMP WITH TIME ZONE,
    address TEXT,
    notes TEXT,
    join_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL
);

CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100) UNIQUE NOT NULL,
    hsn_code VARCHAR(50),
    price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) CHECK (unit IN ('kg', 'L', 'm', 'Pack', 'Bottle', 'Box', 'Piece')) NOT NULL,
    category VARCHAR(50) CHECK (category IN ('Fertilizers', 'Seeds', 'Insecticides', 'Others')) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL
);

CREATE TABLE udhaar_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    customer_name VARCHAR(255) NOT NULL,
    bill_number VARCHAR(100) UNIQUE NOT NULL,
    date TIMESTAMP WITH TIME ZONE NOT NULL,
    paid_date TIMESTAMP WITH TIME ZONE,
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    status VARCHAR(50) CHECK (status IN ('Paid', 'Unpaid')) DEFAULT 'Unpaid',
    category VARCHAR(50) CHECK (category IN ('Fertilizers', 'Seeds', 'Insecticides', 'Others', 'Mixed')) NOT NULL,
    notes TEXT,
    discount DECIMAL(10,2) DEFAULT 0,
    transport_charge DECIMAL(10,2) DEFAULT 0,
    round_off DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL
);

CREATE TABLE bill_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    udhaar_transaction_id UUID NOT NULL REFERENCES udhaar_transactions(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id),
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    rate DECIMAL(10,2) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL
);

CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_number VARCHAR(100) NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    customer_name VARCHAR(255) NOT NULL,
    date TIMESTAMP WITH TIME ZONE NOT NULL,
    paid_date TIMESTAMP WITH TIME ZONE,
    amount DECIMAL(12,2) NOT NULL,
    payment_mode VARCHAR(50) CHECK (payment_mode IN ('Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card', 'Online')) NOT NULL,
    reference_number VARCHAR(255) NOT NULL,
    status VARCHAR(50) CHECK (status IN ('Paid', 'Pending', 'Overdue')) DEFAULT 'Paid',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL
);

-- Indexes
CREATE INDEX idx_customers_mobile ON customers(mobile);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_status ON customers(status);
CREATE INDEX idx_customers_user_id ON customers(user_id);
CREATE INDEX idx_items_code ON items(code);
CREATE INDEX idx_items_category ON items(category);
CREATE INDEX idx_items_user_id ON items(user_id);
CREATE INDEX idx_udhaar_customer_id ON udhaar_transactions(customer_id);
CREATE INDEX idx_udhaar_status ON udhaar_transactions(status);
CREATE INDEX idx_udhaar_due_date ON udhaar_transactions(due_date);
CREATE INDEX idx_udhaar_transactions_user_id ON udhaar_transactions(user_id);
CREATE INDEX idx_payment_customer_id ON payment_transactions(customer_id);
CREATE INDEX idx_payment_status ON payment_transactions(status);
CREATE INDEX idx_payment_date ON payment_transactions(date);
CREATE INDEX idx_payment_transactions_user_id ON payment_transactions(user_id);
CREATE INDEX idx_bill_items_user_id ON bill_items(user_id);

-- Foreign keys to users
ALTER TABLE customers ADD CONSTRAINT fk_customers_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE items ADD CONSTRAINT fk_items_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE udhaar_transactions ADD CONSTRAINT fk_udhaar_transactions_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE payment_transactions ADD CONSTRAINT fk_payment_transactions_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE bill_items ADD CONSTRAINT fk_bill_items_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_udhaar_transactions_updated_at BEFORE UPDATE ON udhaar_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_transactions_updated_at BEFORE UPDATE ON payment_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;

-- Policies (allow all for now; tighten later)
CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all operations on customers" ON customers FOR ALL USING (true);
CREATE POLICY "Allow all operations on items" ON items FOR ALL USING (true);
CREATE POLICY "Allow all operations on udhaar_transactions" ON udhaar_transactions FOR ALL USING (true);
CREATE POLICY "Allow all operations on payment_transactions" ON payment_transactions FOR ALL USING (true);
CREATE POLICY "Allow all operations on bill_items" ON bill_items FOR ALL USING (true);

-- Insert demo user Prerak Pithadiya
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
) ON CONFLICT (email) DO NOTHING;

-- Insert demo data for Prerak
DO $$
DECLARE
  demo_user_id UUID;
BEGIN
  SELECT id INTO demo_user_id FROM users WHERE email = 'prerakpithadiya@gmail.com';
  IF demo_user_id IS NULL THEN
    RAISE EXCEPTION 'Demo user not found.';
  END IF;

  -- Insert 30 Customers
  INSERT INTO customers (id, name, email, mobile, balance, status, join_date, user_id)
  SELECT
    gen_random_uuid(),
    'Customer ' || generate_series,
    'customer' || generate_series || '@example.com',
    '987654' || LPAD(generate_series::text, 4, '0'),
    (random() * 20000 - 10000)::numeric(12,2),
    CASE WHEN random() > 0.2 THEN 'active' ELSE 'inactive' END,
    NOW() - (random() * INTERVAL '2 years'),
    demo_user_id
  FROM generate_series(1, 30);

  -- Insert 30 Items
  INSERT INTO items (id, name, code, hsn_code, price, unit, category, description, user_id)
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
    demo_user_id
  FROM generate_series(1, 30);

  -- Insert 30 Udhaar Transactions
  INSERT INTO udhaar_transactions (id, customer_id, customer_name, bill_number, date, due_date, amount, status, category, discount, transport_charge, round_off, user_id)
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
    demo_user_id
  FROM generate_series(1, 30);

  -- Insert Bill Items for each Udhaar Transaction (2-5 items per bill)
  INSERT INTO bill_items (id, udhaar_transaction_id, item_id, name, quantity, unit, rate, amount, user_id)
  SELECT
    gen_random_uuid(),
    t.id,
    i.id,
    i.name,
    (random() * 100 + 10)::numeric(10,2),
    i.unit,
    i.price,
    (i.price * (random() * 100 + 10))::numeric(10,2),
    demo_user_id
  FROM (SELECT id, user_id FROM udhaar_transactions WHERE user_id = demo_user_id) t
  CROSS JOIN LATERAL (
    SELECT id, name, unit, price
    FROM items
    WHERE user_id = demo_user_id
    ORDER BY random()
    LIMIT (floor(random() * 4) + 2)::int
  ) i;

  -- Insert 30 Payment Transactions
  INSERT INTO payment_transactions (id, bill_number, customer_id, customer_name, date, paid_date, amount, payment_mode, reference_number, status, user_id)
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
    demo_user_id
  FROM generate_series(1, 30);

END
$$;