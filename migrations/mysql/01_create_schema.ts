import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting database migration...')
  
  // Create database schema
  await prisma.$executeRaw`CREATE DATABASE IF NOT EXISTS smart_udhaar`
  await prisma.$executeRaw`USE smart_udhaar`
  
  console.log('Database created successfully')
  
  // Run Prisma migrations
  console.log('Applying Prisma migrations...')
  // This will be handled by Prisma CLI: npx prisma migrate dev
  
  console.log('Migration completed!')
}

main()
  .catch((e) => {
    console.error('Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })