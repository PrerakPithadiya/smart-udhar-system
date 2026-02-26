import mysql from 'mysql2/promise'

async function testMySQLConnection() {
  let connection;
  
  try {
    console.log('Testing MySQL connection...')
    
    // Create connection
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'prerak!2025_SQL*',
      database: 'smart_udhaar'
    })
    
    console.log('✅ Connected to MySQL database successfully!')
    
    // Test basic query
    const [rows] = await connection.execute('SELECT 1 as test')
    console.log('✅ Database query test successful:', rows)
    
    await connection.end()
    console.log('✅ Disconnected from MySQL database')
    
  } catch (error) {
    console.error('❌ MySQL connection test failed:', error)
    
    // Try to create database if it doesn't exist
    try {
      const tempConnection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'prerak!2025_SQL*'
      })
      
      await tempConnection.execute('CREATE DATABASE IF NOT EXISTS smart_udhaar')
      console.log('✅ Database created successfully')
      await tempConnection.end()
    } catch (dbError) {
      console.error('❌ Failed to create database:', dbError)
    }
    
    process.exit(1)
  }
}

// Run test if script is called directly
if (typeof require !== 'undefined' && require.main === module) {
  testMySQLConnection().catch(console.error);
}

export { testMySQLConnection }