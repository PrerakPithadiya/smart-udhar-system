# Database Setup Guide

## Current Status

The Supabase database has been connected and the following tables exist:
- ✅ `users`
- ✅ `customers` 
- ✅ `items`
- ✅ `udhaar_transactions`
- ✅ `payment_transactions`

However, the tables need proper schema setup and RLS policies.

## Required Actions

### 1. Run the Migration Script

Go to your Supabase dashboard (https://app.supabase.com) and:

1. Navigate to the SQL Editor
2. Copy and paste the contents of `supabase/migrations/001_setup_schema.sql`
3. Run the script to set up the proper table structure

### 2. Update RLS Policies

The current tables have Row Level Security (RLS) enabled but the policies may be too restrictive. You'll need to:

1. Go to Authentication > Policies in Supabase dashboard
2. Update or create policies that allow your application to access the data
3. For development, you can create policies that allow all operations (for testing only)
4. For production, implement proper authentication-based policies

### 3. Environment Variables

Make sure your `.env.local` file contains:

```env
VITE_SUPABASE_URL=https://jcnyeuguozfpeamrytna.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpjbnlldWd1b3pmcGVhbXJ5dG5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0ODkzMzksImV4cCI6MjA4NjA2NTMzOX0.uOq0qkyQ_9KBXAYOJD6rYDMQXCh82ISQ9n3NZaH8iHY
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    avatar TEXT,
    role VARCHAR(50) CHECK (role IN ('admin', 'user', 'editor')) DEFAULT 'user',
    business_name VARCHAR(255),
    organization_id UUID NOT NULL DEFAULT uuid_generate_v4(),
    mobile VARCHAR(20),
    password_hash TEXT,
    join_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Customers Table
```sql
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
```

### Items Table
```sql
CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
```

### Udhaar Transactions Table
```sql
CREATE TABLE udhaar_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Payment Transactions Table
```sql
CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
```

## Testing the Connection

After setting up the database, you can test the connection by running:

```bash
npm run dev
```

The application will attempt to connect to Supabase and you should see data loading properly.

## Troubleshooting

### RLS Policy Issues
If you get "row-level security policy" errors, you need to update the policies in the Supabase dashboard.

### Column Not Found Errors
If you get "column not found in schema cache" errors, it means the table structure doesn't match what the application expects. Run the migration script to fix this.

### Connection Issues
Make sure your environment variables are correctly set and that you're using the anon key (not the service role key) for client-side operations.
