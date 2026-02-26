-- Setup schema for Smart Udhaar System
-- This migration creates the necessary tables and policies

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (for fresh setup)
DROP TABLE IF EXISTS payment_transactions CASCADE;
DROP TABLE IF EXISTS udhaar_transactions CASCADE;
DROP TABLE IF EXISTS items CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    avatar TEXT,
    role VARCHAR(50) CHECK (role IN ('admin', 'user', 'editor')) DEFAULT 'user',
    business_name VARCHAR(255),
    organization_id UUID NOT NULL DEFAULT gen_random_uuid(),
    mobile VARCHAR(20),
    password_hash TEXT, -- Never store plain text passwords
    join_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Customers table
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Items table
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Udhaar Transactions table
CREATE TABLE udhaar_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    customer_name VARCHAR(255) NOT NULL, -- Denormalized for easier display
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bill Items table (for storing individual items in a bill)
CREATE TABLE bill_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    udhaar_transaction_id UUID NOT NULL REFERENCES udhaar_transactions(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id),
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    rate DECIMAL(10,2) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment Transactions table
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_customers_mobile ON customers(mobile);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_status ON customers(status);
CREATE INDEX idx_items_code ON items(code);
CREATE INDEX idx_items_category ON items(category);
CREATE INDEX idx_udhaar_customer_id ON udhaar_transactions(customer_id);
CREATE INDEX idx_udhaar_status ON udhaar_transactions(status);
CREATE INDEX idx_udhaar_due_date ON udhaar_transactions(due_date);
CREATE INDEX idx_payment_customer_id ON payment_transactions(customer_id);
CREATE INDEX idx_payment_status ON payment_transactions(status);
CREATE INDEX idx_payment_date ON payment_transactions(date);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_udhaar_transactions_updated_at BEFORE UPDATE ON udhaar_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_transactions_updated_at BEFORE UPDATE ON payment_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (for demo purposes - in production, implement proper auth)
CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all operations on customers" ON customers FOR ALL USING (true);
CREATE POLICY "Allow all operations on items" ON items FOR ALL USING (true);
CREATE POLICY "Allow all operations on udhaar_transactions" ON udhaar_transactions FOR ALL USING (true);
CREATE POLICY "Allow all operations on payment_transactions" ON payment_transactions FOR ALL USING (true);
CREATE POLICY "Allow all operations on bill_items" ON bill_items FOR ALL USING (true);

-- Insert some sample data for testing
INSERT INTO users (name, email, role, organization_id, mobile, password_hash) VALUES 
('Admin User', 'admin@example.com', 'admin', gen_random_uuid(), '9876543210', 'admin123'),
('Test User', 'user@example.com', 'user', gen_random_uuid(), '9876543211', 'user123');

INSERT INTO customers (name, email, mobile, balance, status, join_date) VALUES 
('John Farmer', 'john@example.com', '9876543212', 5000, 'active', NOW()),
('Mary Agriculture', 'mary@example.com', '9876543213', 3000, 'active', NOW()),
('Bob Farms', 'bob@example.com', '9876543214', 7500, 'active', NOW());

INSERT INTO items (name, code, hsn_code, price, unit, category, description) VALUES 
('Urea Fertilizer', 'UREA001', '310100', 250, 'kg', 'Fertilizers', 'High nitrogen fertilizer'),
('Wheat Seeds', 'WHEAT001', '120910', 45, 'kg', 'Seeds', 'High quality wheat seeds'),
('Pesticide Plus', 'PEST001', '380891', 350, 'L', 'Insecticides', 'Broad spectrum pesticide');
