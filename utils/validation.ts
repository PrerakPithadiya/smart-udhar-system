import { z } from 'zod'

// Validation schemas
export const userSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  businessName: z.string().optional(),
  mobile: z.string().optional(),
  avatar: z.string().optional(),
  role: z.enum(['admin', 'user', 'editor']).default('user')
})

export const customerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Invalid email format').optional().nullable(),
  mobile: z.string().min(1, 'Mobile is required'),
  balance: z.number().default(0),
  status: z.enum(['active', 'inactive']).default('active'),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  joinDate: z.string().optional()
})

export const itemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  code: z.string().min(1, 'Code is required').max(100),
  hsnCode: z.string().optional().nullable(),
  price: z.number().positive('Price must be positive'),
  unit: z.enum(['kg', 'L', 'm', 'Pack', 'Bottle', 'Box', 'Piece']),
  category: z.string().min(1, 'Category is required'),
  description: z.string().optional().nullable()
})

export const udhaarTransactionSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  customerName: z.string().min(1, 'Customer name is required').max(255),
  billNumber: z.string().min(1, 'Bill number is required').max(100),
  date: z.string().min(1, 'Date is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  amount: z.number().positive('Amount must be positive'),
  status: z.enum(['Paid', 'Unpaid']).default('Unpaid'),
  category: z.string().min(1, 'Category is required'),
  notes: z.string().optional().nullable(),
  discount: z.number().default(0),
  transportCharge: z.number().default(0),
  roundOff: z.number().default(0),
  items: z.array(z.object({
    itemId: z.string().min(1, 'Item ID is required'),
    name: z.string().min(1, 'Item name is required'),
    quantity: z.number().positive('Quantity must be positive'),
    unit: z.string().min(1, 'Unit is required'),
    rate: z.number().positive('Rate must be positive'),
    amount: z.number().positive('Amount must be positive')
  })).optional()
})

export const paymentTransactionSchema = z.object({
  billNumber: z.string().min(1, 'Bill number is required').max(100),
  customerId: z.string().min(1, 'Customer ID is required'),
  customerName: z.string().min(1, 'Customer name is required').max(255),
  date: z.string().min(1, 'Date is required'),
  amount: z.number().positive('Amount must be positive'),
  paymentMode: z.enum(['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card', 'Online']),
  referenceNumber: z.string().min(1, 'Reference number is required'),
  status: z.enum(['Paid', 'Pending', 'Overdue']).default('Paid'),
  notes: z.string().optional().nullable()
})

// Transformation functions
export const transformUser = (user: any) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  role: user.role,
  businessName: user.business_name,
  organizationId: user.organization_id,
  mobile: user.mobile,
  joinDate: user.join_date?.toISOString(),
  createdByUserId: user.created_by_user_id,
  createdSource: user.created_source,
  credentialsProvided: user.credentials_provided
})

export const transformCustomer = (customer: any) => ({
  id: customer.id,
  name: customer.name,
  email: customer.email,
  mobile: customer.mobile,
  balance: Number(customer.balance),
  status: customer.status,
  lastActivity: customer.last_activity?.toISOString(),
  address: customer.address,
  notes: customer.notes,
  joinDate: customer.join_date?.toISOString(),
  organization_id: customer.organization_id
})

export const transformItem = (item: any) => ({
  id: item.id,
  name: item.name,
  code: item.code,
  hsnCode: item.hsn_code,
  price: Number(item.price),
  unit: item.unit,
  category: item.category,
  description: item.description,
  createdAt: item.created_at?.toISOString(),
  organization_id: item.organization_id
})

export const transformUdhaarTransaction = (transaction: any) => ({
  id: transaction.id,
  customerId: transaction.customer_id,
  customerName: transaction.customer_name,
  billNumber: transaction.bill_number,
  date: transaction.date.toISOString(),
  paidDate: transaction.paid_date?.toISOString(),
  dueDate: transaction.due_date.toISOString(),
  amount: Number(transaction.amount),
  status: transaction.status,
  category: transaction.category,
  notes: transaction.notes,
  discount: Number(transaction.discount),
  transportCharge: Number(transaction.transport_charge),
  roundOff: Number(transaction.round_off),
  items: transaction.bill_items?.map((item: any) => ({
    id: item.id,
    itemId: item.item_id,
    name: item.name,
    quantity: Number(item.quantity),
    unit: item.unit,
    rate: Number(item.rate),
    amount: Number(item.amount)
  })) || []
})

export const transformPaymentTransaction = (payment: any) => ({
  id: payment.id,
  billNumber: payment.bill_number,
  customerId: payment.customer_id,
  customerName: payment.customer_name,
  date: payment.date.toISOString(),
  paidDate: payment.paid_date?.toISOString(),
  amount: Number(payment.amount),
  paymentMode: payment.payment_mode,
  referenceNumber: payment.reference_number,
  status: payment.status,
  notes: payment.notes
})

// Error handling utilities
export const handleValidationError = (error: any) => {
  if (error instanceof z.ZodError) {
    const errors = error.issues.map(err => ({
      field: err.path.join('.'),
      message: err.message
    }))
    return { type: 'validation', errors }
  }
  return { type: 'unknown', error: error.message }
}

export const createApiResponse = (data: any, success = true, message = '') => ({
  success,
  data,
  message,
  timestamp: new Date().toISOString()
})

export const handleDatabaseError = (error: any) => {
  console.error('Database error:', error)
  return {
    type: 'database',
    error: error.message || 'Database operation failed'
  }
}

// Data integrity validation
export const validateDataIntegrity = async (operation: string, data: any) => {
  try {
    switch (operation) {
      case 'user':
        return userSchema.parse(data)
      case 'customer':
        return customerSchema.parse(data)
      case 'item':
        return itemSchema.parse(data)
      case 'udhaarTransaction':
        return udhaarTransactionSchema.parse(data)
      case 'paymentTransaction':
        return paymentTransactionSchema.parse(data)
      default:
        return data
    }
  } catch (error) {
    return handleValidationError(error)
  }
}