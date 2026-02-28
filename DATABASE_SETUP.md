# Database Setup Guide

## Current Status

The MySQL database connection has been configured and is ready to use with the application.

## Required Actions

### 1. Set Up Your MySQL Database

1. Install MySQL Server (version 8.0 or higher)
2. Create a new database for the application
3. Configure your database connection in `.env.local`

### 2. Run Prisma Migration

Run the following command to create and apply the database schema:

```bash
npx prisma migrate dev
```

This will create all required tables in your MySQL database with proper relationships.

### 3. Environment Variables

Make sure your `.env.local` file contains:

```env
DATABASE_URL=mysql://username:password@host:port/database_name
```

Replace `username`, `password`, `host`, `port`, and `database_name` with your actual MySQL database credentials.

## Database Schema

The Prisma schema defines the following tables:

### Users Table
- id: Unique identifier for each user
- name: User's full name
- email: User's email address
- avatar: URL to user's avatar image
- role: User's role (admin, user, editor)
- businessName: Name of user's business
- organizationId: Organization identifier
- mobile: User's mobile number
- joinDate: Date when user joined

### Customers Table
- id: Unique identifier for each customer
- name: Customer's name
- email: Customer's email address
- mobile: Customer's mobile number
- balance: Customer's current balance
- status: Customer status (active, inactive)
- lastActivity: Date of last activity
- address: Customer's address
- notes: Additional notes about the customer
- joinDate: Date when customer was added

### Items Table
- id: Unique identifier for each item
- name: Item name
- code: Unique item code
- hsnCode: HSN code for tax purposes
- price: Selling price of the item
- unit: Unit of measurement
- category: Item category
- description: Item description

### Udhaar Transactions Table
- id: Unique identifier for each transaction
- customerId: Reference to the customer
- customerName: Denormalized customer name
- billNumber: Unique bill number
- date: Transaction date
- paidDate: Date when payment was made
- dueDate: Due date for payment
- amount: Transaction amount
- status: Payment status (Paid, Unpaid)
- category: Category of items in the transaction
- notes: Additional notes
- discount: Discount applied
- transportCharge: Transport charges
- roundOff: Round off adjustment

### Payment Transactions Table
- id: Unique identifier for each payment
- billNumber: Reference to the bill being paid
- customerId: Reference to the customer
- customerName: Denormalized customer name
- date: Payment date
- paidDate: Actual date when payment was processed
- amount: Payment amount
- paymentMode: Payment method (Cash, UPI, Bank Transfer, etc.)
- referenceNumber: Reference number for the payment
- status: Payment status (Paid, Pending, Overdue)
- notes: Additional notes

## Testing the Connection

After setting up the database, you can test the connection by running:

```bash
npm run dev
```

The application will connect to your MySQL database and you should see data loading properly.

## Troubleshooting

### Connection Issues
- Make sure your MySQL server is running
- Verify your database credentials in `.env.local`
- Ensure your firewall allows connections to the MySQL port

### Migration Issues
- Run `npx prisma migrate dev` to apply pending migrations
- If you encounter issues, try `npx prisma db pull` to introspect your database