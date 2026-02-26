-- Disable Row Level Security for Development
-- This script disables RLS on all existing tables and sets default for new tables

-- Disable RLS on existing tables
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE items DISABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items DISABLE ROW LEVEL SECURITY;

-- Drop existing policies (optional, but good practice)
DROP POLICY IF EXISTS "Allow all operations on users" ON users;
DROP POLICY IF EXISTS "Allow all operations on customers" ON customers;
DROP POLICY IF EXISTS "Allow all operations on items" ON items;
DROP POLICY IF EXISTS "Allow all operations on udhaar_transactions" ON udhaar_transactions;
DROP POLICY IF EXISTS "Allow all operations on payment_transactions" ON payment_transactions;
DROP POLICY IF EXISTS "Allow all operations on bill_items" ON bill_items;

-- Set default RLS to disabled for future tables
-- Note: There's no database-level setting for RLS, so we'll handle this in application logic
-- For new tables, you'll need to explicitly DISABLE RLS when creating them

-- Verify RLS is disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
    AND tablename IN ('users', 'customers', 'items', 'udhaar_transactions', 'payment_transactions', 'bill_items')
ORDER BY tablename;

-- Note: When you're ready to re-enable RLS in production:
-- 1. Run ALTER TABLE [table_name] ENABLE ROW LEVEL SECURITY; for each table
-- 2. Create appropriate policies for each table
-- 3. For new tables, explicitly ENABLE RLS in table creation scripts

-- Example script to re-enable RLS on all tables (for future production use):
/*
DO $$
DECLARE
    table_name text;
BEGIN
    FOR table_name IN 
        SELECT tablename FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename IN ('users', 'customers', 'items', 'udhaar_transactions', 'payment_transactions', 'bill_items')
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    END LOOP;
END $$;
*/
