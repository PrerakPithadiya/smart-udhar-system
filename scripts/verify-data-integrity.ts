import { prisma } from '../lib/mysql'

interface VerificationResult {
  success: boolean
  message: string
  details: {
    [key: string]: {
      count: number
      status: 'passed' | 'failed' | 'warning'
      issues?: string[]
    }
  }
  summary: {
    totalTests: number
    passed: number
    failed: number
    warnings: number
  }
}

class DataIntegrityVerifier {
  async verifyAll(): Promise<VerificationResult> {
    console.log('🔍 Starting data integrity verification...')
    
    const results: VerificationResult = {
      success: true,
      message: '',
      details: {},
      summary: {
        totalTests: 0,
        passed: 0,
        failed: 0,
        warnings: 0
      }
    }
    
    try {
      // Test 1: Basic connectivity
      await this.testConnectivity(results)
      
      // Test 2: Table existence and structure
      await this.testTableStructure(results)
      
      // Test 3: Data consistency
      await this.testDataConsistency(results)
      
      // Test 4: Referential integrity
      await this.testReferentialIntegrity(results)
      
      // Test 5: Business logic validation
      await this.testBusinessLogic(results)
      
      // Test 6: Performance metrics
      await this.testPerformance(results)
      
      // Calculate summary
      results.summary.totalTests = Object.keys(results.details).length
      results.summary.passed = Object.values(results.details).filter(d => d.status === 'passed').length
      results.summary.failed = Object.values(results.details).filter(d => d.status === 'failed').length
      results.summary.warnings = Object.values(results.details).filter(d => d.status === 'warning').length
      
      results.success = results.summary.failed === 0
      results.message = this.generateSummaryMessage(results)
      
      console.log('✅ Data integrity verification completed')
      return results
      
    } catch (error) {
      console.error('❌ Data integrity verification failed:', error)
      results.success = false
      results.message = `Verification failed: ${error instanceof Error ? error.message : String(error)}`
      return results
    }
  }
  
  private async testConnectivity(results: VerificationResult) {
    const testName = 'database_connectivity'
    try {
      await prisma.$queryRaw`SELECT 1 as test`
      results.details[testName] = {
        count: 1,
        status: 'passed',
        issues: []
      }
    } catch (error) {
      results.details[testName] = {
        count: 0,
        status: 'failed',
        issues: [`Database connection failed: ${error}`]
      }
    }
  }
  
  private async testTableStructure(results: VerificationResult) {
    const testName = 'table_structure'
    const issues: string[] = []
    
    try {
      // Check if all required tables exist
      const tables = [
        'users', 'customers', 'items', 'udhaar_transactions', 
        'payment_transactions', 'bill_items', 'user_settings'
      ]
      
      const existingTables = await prisma.$queryRaw<{ TABLE_NAME: string }[]>`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = 'smart_udhaar' 
        AND TABLE_NAME IN (${tables})
      `
      
      const count = existingTables.length
      const expected = tables.length
      const actual = existingTables.length
      const status = count === expected ? 'passed' : 'warning'
      if (actual !== expected) issues.push(`Found ${actual} tables of expected ${expected}.`)
      
      const missingTables = tables.filter(table => 
        !existingTables.some((t: any) => t.TABLE_NAME === table)
      )
      if (missingTables.length > 0) {
        issues.push(`Missing tables: ${missingTables.join(', ')}`)
      }
      
      results.details[testName] = {
        count,
        status,
        issues
      }
    } catch (error) {
      results.details[testName] = {
        count: 0,
        status: 'failed',
        issues: [`Table structure check failed: ${error}`]
      }
    }
  }
  
  private async testDataConsistency(results: VerificationResult) {
    const testName = 'data_consistency'
    const issues: string[] = []
    
    try {
      // Check for orphaned records
      const orphanedCustomers = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM customers c
        LEFT JOIN users u ON c.user_id = u.id
        WHERE u.id IS NULL
      `
      
      const orphanedItems = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM items i
        LEFT JOIN users u ON i.user_id = u.id
        WHERE u.id IS NULL
      `
      
      const orphanedCount = (orphanedCustomers[0] as any).count + (orphanedItems[0] as any).count
      const status = orphanedCount === 0 ? 'passed' : 'warning'
      if (orphanedCount > 0) {
        issues.push(`Found ${orphanedCount} orphaned records`)
      }
      
      results.details[testName] = {
        count: orphanedCount,
        status,
        issues
      }
    } catch (error) {
      results.details[testName] = {
        count: 0,
        status: 'failed',
        issues: [`Data consistency check failed: ${error}`]
      }
    }
  }
  
  private async testReferentialIntegrity(results: VerificationResult) {
    const testName = 'referential_integrity'
    const issues: string[] = []
    
    try {
      // Check foreign key relationships
      const invalidReferences = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM udhaar_transactions ut
        LEFT JOIN customers c ON ut.customer_id = c.id
        WHERE c.id IS NULL
      `
      
      const count = (invalidReferences[0] as any).count
      const status = count === 0 ? 'passed' : 'warning'
      if (count > 0) {
        issues.push(`Found ${count} invalid customer references in udhaar transactions`)
      }
      
      results.details[testName] = {
        count,
        status,
        issues
      }
    } catch (error) {
      results.details[testName] = {
        count: 0,
        status: 'failed',
        issues: [`Referential integrity check failed: ${error}`]
      }
    }
  }
  
  private async testBusinessLogic(results: VerificationResult) {
    const testName = 'business_logic'
    const issues: string[] = []
    
    try {
      // Check for negative balances
      const negativeBalances = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM customers
        WHERE balance < 0
      `
      
      // Check for invalid payment statuses
      const invalidPayments = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM payment_transactions
        WHERE status NOT IN ('Paid', 'Pending', 'Overdue')
      `
      
      const negativeCount = (negativeBalances[0] as any).count
      const invalidCount = (invalidPayments[0] as any).count
      const totalCount = negativeCount + invalidCount
      const status = totalCount === 0 ? 'passed' : 'warning'
      
      if (negativeCount > 0) {
        issues.push(`Found ${negativeCount} customers with negative balances`)
      }
      if (invalidCount > 0) {
        issues.push(`Found ${invalidCount} payments with invalid statuses`)
      }
      
      results.details[testName] = {
        count: totalCount,
        status,
        issues
      }
    } catch (error) {
      results.details[testName] = {
        count: 0,
        status: 'failed',
        issues: [`Business logic check failed: ${error}`]
      }
    }
  }
  
  private async testPerformance(results: VerificationResult) {
    const testName = 'performance_metrics'
    const issues: string[] = []
    
    try {
      // Test query performance
      const startTime = Date.now()
      await prisma.user.findMany({ take: 100 })
      const queryTime = Date.now() - startTime
      
      const status = queryTime < 1000 ? 'passed' : 'warning'
      if (queryTime >= 1000) {
        issues.push(`Slow query performance: ${queryTime}ms`)
      }
      
      results.details[testName] = {
        count: queryTime,
        status,
        issues
      }
    } catch (error) {
      results.details[testName] = {
        count: 0,
        status: 'failed',
        issues: [`Performance test failed: ${error}`]
      }
    }
  }
  
  private generateSummaryMessage(results: VerificationResult): string {
    const { passed, failed, warnings, totalTests } = results.summary
    
    if (failed > 0) {
      return `Verification failed: ${failed}/${totalTests} tests failed`
    } else if (warnings > 0) {
      return `Verification completed with warnings: ${passed}/${totalTests} passed, ${warnings} warnings`
    } else {
      return `Verification successful: All ${totalTests} tests passed`
    }
  }
  
  async getDetailedReport() {
    const result = await this.verifyAll()
    return {
      timestamp: new Date().toISOString(),
      ...result
    }
  }
}

// Export singleton instance
export const dataIntegrityVerifier = new DataIntegrityVerifier()

// Run verification if script is called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  dataIntegrityVerifier.verifyAll().then(result => {
    console.log('Verification result:', JSON.stringify(result, null, 2))
    process.exit(result.success ? 0 : 1)
  })
}