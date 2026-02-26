-- Add organization-based data isolation across domain tables
-- This ensures each dashboard only sees its own org's data

-- Customers
ALTER TABLE customers ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE customers
SET organization_id = (SELECT organization_id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE organization_id IS NULL;
ALTER TABLE customers ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customers_organization_id ON customers(organization_id);

-- Items
ALTER TABLE items ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE items
SET organization_id = (SELECT organization_id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE organization_id IS NULL;
ALTER TABLE items ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_items_organization_id ON items(organization_id);

-- Udhaar Transactions
ALTER TABLE udhaar_transactions ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE udhaar_transactions
SET organization_id = (SELECT organization_id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE organization_id IS NULL;
ALTER TABLE udhaar_transactions ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_udhaar_transactions_organization_id ON udhaar_transactions(organization_id);

-- Payment Transactions
ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE payment_transactions
SET organization_id = (SELECT organization_id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE organization_id IS NULL;
ALTER TABLE payment_transactions ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_transactions_organization_id ON payment_transactions(organization_id);

-- Bill Items
ALTER TABLE bill_items ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE bill_items
SET organization_id = (SELECT organization_id FROM users ORDER BY created_at NULLS LAST LIMIT 1)
WHERE organization_id IS NULL;
ALTER TABLE bill_items ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bill_items_organization_id ON bill_items(organization_id);

-- Keep RLS disabled for dev
ALTER TABLE customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE items DISABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items DISABLE ROW LEVEL SECURITY;
