import { createClient } from '@supabase/supabase-js'
import { prisma } from '../lib/mysql'

// Supabase connection for data migration
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://jcnyeuguozfpeamrytna.supabase.co'
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpjbnlldWd1b3pmcGVhbXJ5dG5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0ODkzMzksImV4cCI6MjA4NjA2NTMzOX0.uOq0qkyQ_9KBXAYOJD6rYDMQXCh82ISQ9n3NZaH8iHY'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function migrateData() {
  console.log('Starting data migration from Supabase to MySQL...')
  
  try {
    // Fetch data from Supabase
    console.log('Fetching data from Supabase...')
    
    const [
      { data: users, error: usersError },
      { data: customers, error: customersError },
      { data: items, error: itemsError },
      { data: udhaarTransactions, error: udhaarError },
      { data: paymentTransactions, error: paymentError },
      { data: billItems, error: billItemsError }
    ] = await Promise.all([
      supabase.from('users').select('*'),
      supabase.from('customers').select('*'),
      supabase.from('items').select('*'),
      supabase.from('udhaar_transactions').select('*'),
      supabase.from('payment_transactions').select('*'),
      supabase.from('bill_items').select('*')
    ])

    if (usersError || customersError || itemsError || udhaarError || paymentError || billItemsError) {
      throw new Error(`Failed to fetch data: ${usersError?.message || customersError?.message || itemsError?.message || udhaarError?.message || paymentError?.message || billItemsError?.message}`)
    }

    console.log(`Fetched data: ${users?.length} users, ${customers?.length} customers, ${items?.length} items, ${udhaarTransactions?.length} udhaar transactions, ${paymentTransactions?.length} payments, ${billItems?.length} bill items`)

    // Start transaction
    await prisma.$transaction(async (tx) => {
      // Migrate users
      if (users && users.length > 0) {
        console.log('Migrating users...')
        for (const user of users) {
          await tx.user.create({
            data: {
              id: user.id,
              name: user.name,
              email: user.email,
              avatar: user.avatar,
              role: user.role,
              business_name: user.business_name,
              organization_id: user.organization_id,
              mobile: user.mobile,
              password_hash: user.password_hash,
              join_date: new Date(user.join_date),
              created_at: new Date(user.created_at),
              updated_at: new Date(user.updated_at),
              created_by_user_id: user.created_by_user_id,
              created_source: user.created_source,
              credentials_provided: user.credentials_provided,
              custom_categories: user.custom_categories ? JSON.parse(user.custom_categories) : null
            }
          })
        }
        console.log(`Migrated ${users.length} users`)
      }

      // Migrate customers
      if (customers && customers.length > 0) {
        console.log('Migrating customers...')
        for (const customer of customers) {
          await tx.customer.create({
            data: {
              id: customer.id,
              name: customer.name,
              email: customer.email,
              mobile: customer.mobile,
              balance: customer.balance,
              status: customer.status,
              last_activity: customer.last_activity ? new Date(customer.last_activity) : null,
              address: customer.address,
              notes: customer.notes,
              join_date: new Date(customer.join_date),
              created_at: new Date(customer.created_at),
              updated_at: new Date(customer.updated_at),
              organization_id: customer.organization_id,
              user_id: customer.user_id
            }
          })
        }
        console.log(`Migrated ${customers.length} customers`)
      }

      // Migrate items
      if (items && items.length > 0) {
        console.log('Migrating items...')
        for (const item of items) {
          await tx.item.create({
            data: {
              id: item.id,
              name: item.name,
              code: item.code,
              hsn_code: item.hsn_code,
              price: item.price,
              unit: item.unit,
              category: item.category,
              description: item.description,
              created_at: new Date(item.created_at),
              updated_at: new Date(item.updated_at),
              organization_id: item.organization_id,
              user_id: item.user_id
            }
          })
        }
        console.log(`Migrated ${items.length} items`)
      }

      // Migrate udhaar transactions
      if (udhaarTransactions && udhaarTransactions.length > 0) {
        console.log('Migrating udhaar transactions...')
        for (const transaction of udhaarTransactions) {
          await tx.udhaarTransaction.create({
            data: {
              id: transaction.id,
              customer_id: transaction.customer_id,
              customer_name: transaction.customer_name,
              bill_number: transaction.bill_number,
              date: new Date(transaction.date),
              paid_date: transaction.paid_date ? new Date(transaction.paid_date) : null,
              due_date: new Date(transaction.due_date),
              amount: transaction.amount,
              status: transaction.status,
              category: transaction.category,
              notes: transaction.notes,
              discount: transaction.discount,
              transport_charge: transaction.transport_charge,
              round_off: transaction.round_off,
              created_at: new Date(transaction.created_at),
              updated_at: new Date(transaction.updated_at),
              organization_id: transaction.organization_id,
              user_id: transaction.user_id
            }
          })
        }
        console.log(`Migrated ${udhaarTransactions.length} udhaar transactions`)
      }

      // Migrate payment transactions
      if (paymentTransactions && paymentTransactions.length > 0) {
        console.log('Migrating payment transactions...')
        for (const payment of paymentTransactions) {
          await tx.paymentTransaction.create({
            data: {
              id: payment.id,
              bill_number: payment.bill_number,
              customer_id: payment.customer_id,
              customer_name: payment.customer_name,
              date: new Date(payment.date),
              paid_date: payment.paid_date ? new Date(payment.paid_date) : null,
              amount: payment.amount,
              payment_mode: payment.payment_mode,
              reference_number: payment.reference_number,
              status: payment.status,
              notes: payment.notes,
              created_at: new Date(payment.created_at),
              updated_at: new Date(payment.updated_at),
              organization_id: payment.organization_id,
              user_id: payment.user_id
            }
          })
        }
        console.log(`Migrated ${paymentTransactions.length} payment transactions`)
      }

      // Migrate bill items
      if (billItems && billItems.length > 0) {
        console.log('Migrating bill items...')
        for (const billItem of billItems) {
          await tx.billItem.create({
            data: {
              id: billItem.id,
              udhaar_transaction_id: billItem.udhaar_transaction_id,
              item_id: billItem.item_id,
              name: billItem.name,
              quantity: billItem.quantity,
              unit: billItem.unit,
              rate: billItem.rate,
              amount: billItem.amount,
              created_at: new Date(billItem.created_at),
              user_id: billItem.user_id,
              organization_id: billItem.organization_id
            }
          })
        }
        console.log(`Migrated ${billItems.length} bill items`)
      }
    })

    console.log('Data migration completed successfully!')
    
  } catch (error) {
    console.error('Data migration failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run migration if script is called directly
if (require.main === module) {
  migrateData().catch((error) => {
    console.error('Migration script failed:', error)
    process.exit(1)
  })
}

export { migrateData }