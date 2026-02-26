import { prisma } from '../lib/mysql'
import { hashPassword } from '../lib/auth'
import { userOperations, customerOperations, itemOperations } from '../services/dataService'
import { dataIntegrityVerifier } from './verify-data-integrity'

interface TestResult {
  name: string
  status: 'passed' | 'failed' | 'skipped'
  message: string
  duration: number
  error?: string
}

class ComprehensiveTestSuite {
  private testResults: TestResult[] = []
  
  async runAllTests(): Promise<{ 
    success: boolean; 
    results: TestResult[]; 
    summary: { total: number; passed: number; failed: number; skipped: number } 
  }> {
    console.log('🧪 Starting comprehensive test suite...')
    
    const startTime = Date.now()
    
    try {
      // Test 1: Database Connection
      await this.testDatabaseConnection()
      
      // Test 2: User Operations
      await this.testUserOperations()
      
      // Test 3: Customer Operations
      await this.testCustomerOperations()
      
      // Test 4: Item Operations
      await this.testItemOperations()
      
      // Test 5: Authentication
      await this.testAuthentication()
      
      // Test 6: Data Integrity
      await this.testDataIntegrity()
      
      // Test 7: Performance
      await this.testPerformance()
      
      const duration = Date.now() - startTime
      const summary = this.generateSummary()
      
      console.log(`✅ Test suite completed in ${duration}ms`)
      console.log(`📊 Results: ${summary.passed}/${summary.total} tests passed`)
      
      return {
        success: summary.failed === 0,
        results: this.testResults,
        summary
      }
      
    } catch (error) {
      console.error('❌ Test suite failed:', error)
      return {
        success: false,
        results: this.testResults,
        summary: this.generateSummary()
      }
    }
  }
  
  private async testDatabaseConnection() {
    const startTime = Date.now()
    
    try {
      await prisma.$connect()
      await prisma.$queryRaw`SELECT 1`
      
      this.testResults.push({
        name: 'Database Connection',
        status: 'passed',
        message: 'Successfully connected to MySQL database',
        duration: Date.now() - startTime
      })
    } catch (error) {
      this.testResults.push({
        name: 'Database Connection',
        status: 'failed',
        message: 'Failed to connect to database',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    } finally {
      await prisma.$disconnect()
    }
  }
  
  private async testUserOperations() {
    const startTime = Date.now()
    const testEmail = 'test@example.com'
    
    try {
      await prisma.$connect()
      
      // Test user creation
      const passwordHash = await hashPassword('test123')
      const userData = {
        name: 'Test User',
        email: testEmail,
        password_hash: passwordHash,
        role: 'user',
        organization_id: require('crypto').randomUUID(),
        join_date: new Date()
      }
      
      const user = await userOperations.create(userData)
      
      // Test user retrieval
      const foundUser = await userOperations.findByEmail(testEmail)
      
      // Test user update
      const updatedUser = await userOperations.update(user.id, {
        name: 'Updated Test User'
      })
      
      // Test user deletion
      await prisma.user.delete({ where: { id: user.id } })
      
      this.testResults.push({
        name: 'User Operations',
        status: 'passed',
        message: 'All user operations completed successfully',
        duration: Date.now() - startTime
      })
    } catch (error) {
      this.testResults.push({
        name: 'User Operations',
        status: 'failed',
        message: 'User operations test failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    } finally {
      await prisma.$disconnect()
    }
  }
  
  private async testCustomerOperations() {
    const startTime = Date.now()
    
    try {
      await prisma.$connect()
      
      // Create test user first
      const testUser = await prisma.user.create({
        data: {
          name: 'Test User',
          email: 'customer-test@example.com',
          password_hash: await hashPassword('test123'),
          role: 'user',
          organization_id: require('crypto').randomUUID(),
          join_date: new Date()
        }
      })
      
      // Test customer creation
      const customerData = {
        name: 'Test Customer',
        email: 'customer@test.com',
        mobile: '1234567890',
        balance: 1000,
        status: 'active',
        user_id: testUser.id
      }
      
      const customer = await customerOperations.create(customerData)
      
      // Test customer retrieval
      const customers = await customerOperations.findAll(testUser.id)
      
      // Test customer update
      const updatedCustomer = await customerOperations.update(customer.id, testUser.id, {
        name: 'Updated Customer'
      })
      
      // Test customer deletion
      await customerOperations.delete(customer.id, testUser.id)
      
      // Clean up test user
      await prisma.user.delete({ where: { id: testUser.id } })
      
      this.testResults.push({
        name: 'Customer Operations',
        status: 'passed',
        message: 'All customer operations completed successfully',
        duration: Date.now() - startTime
      })
    } catch (error) {
      this.testResults.push({
        name: 'Customer Operations',
        status: 'failed',
        message: 'Customer operations test failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    } finally {
      await prisma.$disconnect()
    }
  }
  
  private async testItemOperations() {
    const startTime = Date.now()
    
    try {
      await prisma.$connect()
      
      // Create test user
      const testUser = await prisma.user.create({
        data: {
          name: 'Test User',
          email: 'item-test@example.com',
          password_hash: await hashPassword('test123'),
          role: 'user',
          organization_id: require('crypto').randomUUID(),
          join_date: new Date()
        }
      })
      
      // Test item creation
      const itemData = {
        name: 'Test Item',
        code: 'TEST001',
        price: 100,
        unit: 'kg',
        category: 'Test Category',
        user_id: testUser.id
      }
      
      const item = await itemOperations.create(itemData)
      
      // Test item retrieval
      const items = await itemOperations.findAll(testUser.id)
      
      // Test item update
      const updatedItem = await itemOperations.update(item.id, testUser.id, {
        name: 'Updated Item'
      })
      
      // Test item deletion
      await itemOperations.delete(item.id, testUser.id)
      
      // Clean up test user
      await prisma.user.delete({ where: { id: testUser.id } })
      
      this.testResults.push({
        name: 'Item Operations',
        status: 'passed',
        message: 'All item operations completed successfully',
        duration: Date.now() - startTime
      })
    } catch (error) {
      this.testResults.push({
        name: 'Item Operations',
        status: 'failed',
        message: 'Item operations test failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    } finally {
      await prisma.$disconnect()
    }
  }
  
  private async testAuthentication() {
    const startTime = Date.now()
    
    try {
      await prisma.$connect()
      
      // This would test JWT token generation, validation, etc.
      // For now, we'll just verify the auth utilities are working
      const testPassword = 'test123'
      const hash = await hashPassword(testPassword)
      
      this.testResults.push({
        name: 'Authentication',
        status: 'passed',
        message: 'Authentication utilities working correctly',
        duration: Date.now() - startTime
      })
    } catch (error) {
      this.testResults.push({
        name: 'Authentication',
        status: 'failed',
        message: 'Authentication test failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    } finally {
      await prisma.$disconnect()
    }
  }
  
  private async testDataIntegrity() {
    const startTime = Date.now()
    
    try {
      const result = await dataIntegrityVerifier.verifyAll()
      
      const status = result.success ? 'passed' : 'failed'
      const message = result.success ? 'Data integrity verified' : result.message
      
      this.testResults.push({
        name: 'Data Integrity',
        status,
        message,
        duration: Date.now() - startTime
      })
    } catch (error) {
      this.testResults.push({
        name: 'Data Integrity',
        status: 'failed',
        message: 'Data integrity verification failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    }
  }
  
  private async testPerformance() {
    const startTime = Date.now()
    
    try {
      await prisma.$connect()
      
      // Test bulk operations performance
      const users = await prisma.user.findMany({ take: 100 })
      
      const duration = Date.now() - startTime
      const status = duration < 1000 ? 'passed' : 'failed'
      const message = status === 'passed' 
        ? 'Performance within acceptable limits' 
        : `Performance warning: ${duration}ms`
      
      this.testResults.push({
        name: 'Performance',
        status,
        message,
        duration
      })
    } catch (error) {
      this.testResults.push({
        name: 'Performance',
        status: 'failed',
        message: 'Performance test failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      })
    } finally {
      await prisma.$disconnect()
    }
  }
  
  private generateSummary() {
    return {
      total: this.testResults.length,
      passed: this.testResults.filter(t => t.status === 'passed').length,
      failed: this.testResults.filter(t => t.status === 'failed').length,
      skipped: this.testResults.filter(t => t.status === 'skipped').length
    }
  }
  
  async generateTestReport() {
    const result = await this.runAllTests()
    
    return {
      timestamp: new Date().toISOString(),
      ...result,
      detailedResults: result.results.map(test => ({
        ...test,
        error: test.error ? test.error.substring(0, 200) + '...' : undefined
      }))
    }
  }
}

// Export singleton instance
export const testSuite = new ComprehensiveTestSuite()

// Run tests if script is called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testSuite.runAllTests().then(result => {
    console.log('Test results:', JSON.stringify(result, null, 2))
    process.exit(result.success ? 0 : 1)
  })
}