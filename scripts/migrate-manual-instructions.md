# 🚀 Manual Migration Instructions

Since the automated migration requires special SQL execution permissions, here's how to run it manually:

## Step 1: Go to Supabase Dashboard
1. Visit: https://app.supabase.com
2. Select your project: `jcnyeuguozfpeamrytna.supabase.co`
3. Click on **"SQL Editor"** in the left sidebar

## Step 2: Run the Migration Script
1. Click **"New query"** to create a new SQL window
2. Copy the entire contents of: `supabase/migrations/001_setup_schema.sql`
3. Paste it into the SQL editor
4. Click **"Run"** (or press `Ctrl+Enter`)

## Step 3: Verify Success
After running the script, you should see:
- ✅ Tables created successfully
- ✅ Indexes created
- ✅ RLS policies enabled
- ✅ Sample data inserted

## Step 4: Test Your Application
1. Start your dev server: `npm run dev`
2. Visit: http://localhost:3001/
3. Try creating a new user account
4. Check if data appears in Supabase Dashboard

## What the Migration Does

✅ **Creates proper table structure** with UUIDs, timestamps, constraints
✅ **Sets up indexes** for better performance
✅ **Enables RLS policies** that work with your application
✅ **Inserts sample data** for immediate testing
✅ **Creates triggers** for automatic timestamp updates

## Expected Results After Migration

- **Users table**: Proper structure with auth fields
- **Customers table**: Ready for customer management
- **Items table**: Product catalog functionality
- **Transactions tables**: Full udhaar and payment tracking
- **Sample data**: 2 users, 3 customers, 3 items for testing

## Troubleshooting

If you get errors:
1. **"Table already exists"**: Run `DROP TABLE` statements first
2. **"Permission denied"**: Make sure you're using the service role key
3. **"Syntax error"**: Check if the entire script was copied correctly

## Security Note

The service role key you provided has admin privileges. After migration:
- Consider regenerating it for security
- Use anon key for client-side operations
- Keep service role key secure and only for server-side use

---

**🎯 Your database will be fully set up after running this migration!**
