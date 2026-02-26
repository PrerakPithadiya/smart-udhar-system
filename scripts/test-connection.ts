import { prisma } from '../lib/mysql'

async function testConnection() {
  try {
    console.log('Testing MySQL connection...')
    
    // Test connection by querying the database
    await prisma.$connect()
    console.log('✅ Connected to MySQL database successfully!')
    
    // Test basic query
    const result = await prisma.$queryRaw`SELECT 1 as test`
    console.log('✅ Database query test successful:', result)
    
    await prisma.$disconnect()
    console.log('✅ Disconnected from MySQL database')
    
  } catch (error) {
    console.error('❌ MySQL connection test failed:', error)
    process.exit(1)
  }
}

// Run test if script is called directly
if (require.main === module) {
  testConnection()
}

export { testConnection }