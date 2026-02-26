# MySQL Migration Setup Guide

## Prerequisites

1. **Install MySQL Server**
   - Download MySQL Community Server from https://dev.mysql.com/downloads/mysql/
   - Install with default settings
   - Set root password during installation (use "password" as in the config)

2. **Verify MySQL Installation**
   ```bash
   mysql -u root -p
   # Enter password: password
   ```

3. **Create Database**
   ```sql
   CREATE DATABASE smart_udhaar;
   CREATE USER 'smartudhaar'@'localhost' IDENTIFIED BY 'password';
   GRANT ALL PRIVILEGES ON smart_udhaar.* TO 'smartudhaar'@'localhost';
   FLUSH PRIVILEGES;
   ```

## Configuration Files

### Environment Variables (.env)
```env
# MySQL Database Configuration
DATABASE_URL="mysql://smartudhaar:password@localhost:3306/smart_udhaar"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-this-in-production"

# Supabase Configuration (for migration reference)
VITE_SUPABASE_URL=https://jcnyeuguozfpeamrytna.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpjbnlldWd1b3pmcGVhbXJ5dG5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0ODkzMzksImV4cCI6MjA4NjA2NTMzOX0.uOq0qkyQ_9KBXAYOJD6rYDMQXCh82ISQ9n3NZaH8iHY
```

### Prisma Schema (prisma/schema.prisma)
The schema has been converted from PostgreSQL to MySQL:
- UUID fields changed to String @id @default(uuid())
- String[] arrays changed to Json? for MySQL compatibility
- All PostgreSQL-specific types mapped to MySQL equivalents

## Migration Steps

1. **Set up MySQL database** (as described above)
2. **Run Prisma migrations**:
   ```bash
   npx prisma migrate dev --name init
   ```
3. **Generate Prisma client**:
   ```bash
   npx prisma generate
   ```
4. **Test connection**:
   ```bash
   npx tsx scripts/test-connection.ts
   ```
5. **Migrate data from Supabase**:
   ```bash
   npx tsx scripts/migrate-data.ts
   ```

## Key Changes from Supabase to MySQL

### Database Layer
- **Before**: Supabase PostgreSQL with RLS policies
- **After**: MySQL with Prisma ORM and application-level authorization

### Authentication
- **Before**: Supabase Auth with built-in session management
- **After**: Custom JWT implementation with refresh tokens

### Data Access
- **Before**: Supabase client SDK (.from(), .select(), .insert())
- **After**: Prisma Client with type-safe queries

### Authorization
- **Before**: Row Level Security (RLS) policies in database
- **After**: Application-level middleware checking user context

## Security Considerations

1. **JWT Tokens**: Use strong secret keys in production
2. **Password Hashing**: bcrypt with 12 salt rounds
3. **Database Security**: Proper user permissions and firewall rules
4. **Environment Variables**: Never commit sensitive configuration to version control

## Testing

Run the following tests to verify the migration:

1. **Connection test**: `npx tsx scripts/test-connection.ts`
2. **Data migration test**: `npx tsx scripts/migrate-data.ts`
3. **Application integration**: Start the development server and test all features

## Rollback Plan

If issues occur:
1. Restore the original Supabase configuration
2. Revert the .env file to use Supabase
3. Run the application with original Supabase backend
4. Address migration issues and retry