# 🚀 MySQL Database Setup Instructions

## Step 1: Set Up MySQL Database
1. Install MySQL Server (version 8.0 or higher)
2. Create a new database for the application
3. Configure your database connection in `.env.local`

## Step 2: Run Prisma Migration
1. Open your terminal in the project directory
2. Run the following command to create and apply the database schema:
   ```bash
   npx prisma migrate dev
   ```
3. This will create all required tables in your MySQL database

## Step 3: Verify Success
After running the migration, you should see:
- ✅ Tables created successfully in your MySQL database
- ✅ Foreign key constraints set up properly
- ✅ Sample data inserted (if applicable)

## Step 4: Test Your Application
1. Start your dev server: `npm run dev`
2. Visit: http://localhost:3000/
3. The application should connect to your MySQL database

## What the Migration Does

✅ **Creates proper table structure** with proper datatypes and constraints  
✅ **Sets up foreign key relationships** for data integrity  
✅ **Prepares the database** for customer, item, transaction, and payment operations  

## Expected Results After Migration

- **Users table**: Proper structure with user management
- **Customers table**: Ready for customer management
- **Items table**: Product catalog functionality
- **Transactions tables**: Full udhaar and payment tracking

## Troubleshooting

If you get errors:
1. **"Connection refused"**: Check your MySQL server is running and credentials are correct
2. **"Access denied"**: Verify your database username and password
3. **"Table already exists"**: Drop existing tables or use a fresh database

---

**🎯 Your MySQL database will be fully set up after running this migration!**