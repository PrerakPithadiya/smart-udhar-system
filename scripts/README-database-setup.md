# Database Setup Instructions

## Adding Allowed Users to Database

To add the two allowed users (prerak@gmail.com and bhavy@gmail.com) to your database, follow these steps:

### Prerequisites
1. Ensure MySQL service is running
2. Make sure the database `smart_udhaar` exists
3. Ensure the tables have been created (run `npx prisma migrate deploy` if needed)

### Method 1: Using MySQL Command Line
```bash
mysql -u root -p prerak!2025_SQL* -D smart_udhaar < insert-allowed-users.sql
```

### Method 2: Using MySQL Workbench or phpMyAdmin
1. Open your MySQL client
2. Connect to the `smart_udhaar` database
3. Copy and paste the contents of `insert-allowed-users.sql` into the SQL editor
4. Execute the script

### Method 3: Using Node.js (when connection issues are resolved)
If the database connection issues are resolved, you can run:
```bash
npx ts-node add-allowed-users.ts
```

## Verification
After running the script, you can verify that the users were added by running:
```sql
SELECT id, name, email, role FROM User 
WHERE email IN ('prerak@gmail.com', 'bhavy@gmail.com');
```

## Notes
- The passwords are securely hashed using bcrypt
- The script uses `ON DUPLICATE KEY UPDATE` to safely update the users if they already exist
- Both users are assigned the 'admin' role and appropriate business names