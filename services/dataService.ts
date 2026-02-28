import { prisma } from '../lib/mysql'
import { User, Customer, Item, UdhaarTransaction, PaymentTransaction, BillItem } from '../types'

// User operations
export const userOperations = {
  findById: async (id: string) => {
    return await prisma.user.findUnique({ where: { id } })
  },
  
  findByEmail: async (email: string) => {
    return await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
  },
  
  create: async (data: any) => {
    return await prisma.user.create({ data })
  },
  
  update: async (id: string, data: any) => {
    return await prisma.user.update({ where: { id }, data })
  },
  
  updateCustomCategories: async (id: string, categories: string[]) => {
    return await prisma.user.update({
      where: { id },
      data: { custom_categories: categories }
    })
  },

  findByOrganizationId: async (organizationId: string) => {
    return await prisma.user.findMany({
      where: { organization_id: organizationId },
      orderBy: { created_at: 'asc' }
    })
  }
}

// UserCreationLog: track which user created which (Add Member from profile)
export const userCreationLogOperations = {
  create: async (creatorUserId: string, createdUserId: string) => {
    return await prisma.userCreationLog.create({
      data: { creator_user_id: creatorUserId, created_user_id: createdUserId }
    })
  }
}

// CreatedMember: users created by another user (stored in separate table, not in User)
export const createdMemberOperations = {
  create: async (data: {
    name: string
    email: string
    password_hash: string
    avatar: string | null
    organization_id: string
    creator_user_id: string
    creator_name: string
  }) => {
    return await prisma.createdMember.create({ data })
  },

  findByEmail: async (email: string) => {
    return await prisma.createdMember.findUnique({
      where: { email: email.toLowerCase().trim() }
    })
  },

  findById: async (id: string) => {
    return await prisma.createdMember.findUnique({ where: { id } })
  },

  findByCreatorUserId: async (creatorUserId: string) => {
    return await prisma.createdMember.findMany({
      where: { creator_user_id: creatorUserId },
      orderBy: { created_at: 'asc' }
    })
  },

  deleteForCreator: async (id: string, creatorUserId: string) => {
    return await prisma.createdMember.deleteMany({
      where: { id, creator_user_id: creatorUserId }
    })
  }
}

// Customer operations
export const customerOperations = {
  findAll: async (userId: string) => {
    return await prisma.customer.findMany({ 
      where: { user_id: userId },
      orderBy: { created_at: 'desc' }
    })
  },
  
  findById: async (id: string, userId: string) => {
    return await prisma.customer.findUnique({ 
      where: { id, user_id: userId } 
    })
  },
  
  create: async (data: any) => {
    return await prisma.customer.create({ data })
  },
  
  update: async (id: string, userId: string, data: any) => {
    return await prisma.customer.update({ 
      where: { id, user_id: userId }, 
      data 
    })
  },
  
  delete: async (id: string, userId: string) => {
    return await prisma.customer.delete({ 
      where: { id, user_id: userId } 
    })
  }
}

// Item operations
export const itemOperations = {
  findAll: async (userId: string) => {
    return await prisma.item.findMany({ 
      where: { user_id: userId },
      orderBy: { created_at: 'desc' }
    })
  },
  
  findById: async (id: string, userId: string) => {
    return await prisma.item.findUnique({ 
      where: { id, user_id: userId } 
    })
  },
  
  findByCode: async (code: string, userId: string) => {
    return await prisma.item.findUnique({ 
      where: { code, user_id: userId } 
    })
  },
  
  create: async (data: any) => {
    return await prisma.item.create({ data })
  },
  
  update: async (id: string, userId: string, data: any) => {
    return await prisma.item.update({ 
      where: { id, user_id: userId }, 
      data 
    })
  },
  
  delete: async (id: string, userId: string) => {
    return await prisma.item.delete({ 
      where: { id, user_id: userId } 
    })
  },
  
  updateCategory: async (id: string, userId: string, newCategory: string) => {
    return await prisma.item.update({
      where: { id, user_id: userId },
      data: { category: newCategory }
    })
  }
}

// Udhaar Transaction operations
export const udhaarTransactionOperations = {
  findAll: async (userId: string) => {
    return await prisma.udhaarTransaction.findMany({ 
      where: { user_id: userId },
      include: { 
        bill_items: true 
      },
      orderBy: { created_at: 'desc' }
    })
  },
  
  findById: async (id: string, userId: string) => {
    return await prisma.udhaarTransaction.findUnique({ 
      where: { id, user_id: userId },
      include: { bill_items: true }
    })
  },
  
  findByBillNumber: async (billNumber: string, userId: string) => {
    return await prisma.udhaarTransaction.findUnique({ 
      where: { bill_number: billNumber, user_id: userId },
      include: { bill_items: true }
    })
  },
  
  create: async (data: any, billItems: any[], userId: string) => {
    return await prisma.$transaction(async (tx) => {
      const transaction = await tx.udhaarTransaction.create({ data })
      
      if (billItems && billItems.length > 0) {
        const billItemsData = billItems.map(item => ({
          ...item,
          udhaar_transaction_id: transaction.id,
          user_id: userId
        }))
        await tx.billItem.createMany({ data: billItemsData })
      }
      
      return transaction
    })
  },
  
  update: async (id: string, userId: string, data: any, billItems: any[]) => {
    return await prisma.$transaction(async (tx) => {
      const transaction = await tx.udhaarTransaction.update({ 
        where: { id, user_id: userId }, 
        data 
      })
      
      // Delete existing bill items
      await tx.billItem.deleteMany({ 
        where: { udhaar_transaction_id: id, user_id: userId } 
      })
      
      // Create new bill items
      if (billItems && billItems.length > 0) {
        const billItemsData = billItems.map(item => ({
          ...item,
          udhaar_transaction_id: transaction.id,
          user_id: userId
        }))
        await tx.billItem.createMany({ data: billItemsData })
      }
      
      return transaction
    })
  },
  
  delete: async (id: string, userId: string) => {
    return await prisma.$transaction(async (tx) => {
      // Delete bill items first
      await tx.billItem.deleteMany({ 
        where: { udhaar_transaction_id: id, user_id: userId } 
      })
      
      // Delete transaction
      return await tx.udhaarTransaction.delete({ 
        where: { id, user_id: userId } 
      })
    })
  }
}

// Payment Transaction operations
export const paymentTransactionOperations = {
  findAll: async (userId: string) => {
    return await prisma.paymentTransaction.findMany({ 
      where: { user_id: userId },
      orderBy: { created_at: 'desc' }
    })
  },
  
  findById: async (id: string, userId: string) => {
    return await prisma.paymentTransaction.findUnique({ 
      where: { id, user_id: userId } 
    })
  },
  
  create: async (data: any) => {
    return await prisma.paymentTransaction.create({ data })
  },
  
  update: async (id: string, userId: string, data: any) => {
    return await prisma.paymentTransaction.update({ 
      where: { id, user_id: userId }, 
      data 
    })
  },
  
  delete: async (id: string, userId: string) => {
    return await prisma.paymentTransaction.delete({ 
      where: { id, user_id: userId } 
    })
  }
}

// User Settings operations
export const userSettingsOperations = {
  findByUserId: async (userId: string) => {
    return await prisma.userSetting.findUnique({ where: { user_id: userId } })
  },
  
  upsert: async (userId: string, data: any) => {
    return await prisma.userSetting.upsert({
      where: { user_id: userId },
      update: data,
      create: { user_id: userId, ...data }
    })
  }
}