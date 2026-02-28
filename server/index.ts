import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import * as authController from '../controllers/authController.js'
import * as userController from '../controllers/userController.js'
import { authenticateToken } from '../middleware/auth.js'
import { extractTenant } from '../middleware/tenant.js'
import {
  customerOperations,
  itemOperations,
  udhaarTransactionOperations,
  paymentTransactionOperations,
  userSettingsOperations,
  userOperations,
  userCreationLogOperations,
  createdMemberOperations,
} from '../services/dataService.js'

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors({ origin: true, credentials: true }))
app.use(express.json())

// --- Auth (no token required) ---
app.post('/api/auth/register', userController.register)
app.post('/api/auth/login', userController.login)
app.post('/api/auth/reset-password', userController.resetPassword)
app.post('/api/auth/refresh', authController.refreshToken)
app.post('/api/auth/logout', authController.logout)

// --- Auth (token required): use router so PUT /api/auth/profile is always registered ---
const authProtectedRouter = express.Router()
authProtectedRouter.get('/auth/me', authenticateToken, authController.getProfile)
authProtectedRouter.put('/auth/profile', authenticateToken, authController.updateProfile)
app.use('/api', authProtectedRouter)

// --- Protected API: require auth + tenant ---
app.use('/api', authenticateToken, extractTenant)

// --- Customers ---
app.get('/api/customers', async (req, res) => {
  try {
    const userId = req.user!.userId
    const rows = await customerOperations.findAll(userId)
    res.json(rows.map(toCustomerResponse))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to fetch customers' })
  }
})

app.post('/api/customers', async (req, res) => {
  try {
    const userId = req.user!.userId
    const body = req.body
    const data = {
      id: body.id || undefined,
      name: body.name,
      email: body.email || null,
      mobile: body.mobile || '',
      balance: body.balance ?? 0,
      status: body.status || 'active',
      last_activity: body.lastActivity ? new Date(body.lastActivity) : null,
      address: body.address || null,
      notes: body.notes || null,
      join_date: body.joinDate ? new Date(body.joinDate) : new Date(),
      organization_id: body.organization_id || null,
      user_id: userId,
    }
    const created = await customerOperations.create(data)
    res.status(201).json(toCustomerResponse(created))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create customer' })
  }
})

app.put('/api/customers/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    const id = req.params.id
    const body = req.body
    const data: any = {
      name: body.name,
      email: body.email ?? undefined,
      mobile: body.mobile,
      balance: body.balance,
      status: body.status,
      address: body.address,
      notes: body.notes,
    }
    if (body.lastActivity) data.last_activity = new Date(body.lastActivity)
    if (body.joinDate) data.join_date = new Date(body.joinDate)
    const updated = await customerOperations.update(id, userId, data)
    res.json(toCustomerResponse(updated))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update customer' })
  }
})

app.delete('/api/customers/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    await customerOperations.delete(req.params.id, userId)
    res.status(204).send()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete customer' })
  }
})

// --- Items ---
app.get('/api/items', async (req, res) => {
  try {
    const userId = req.user!.userId
    const rows = await itemOperations.findAll(userId)
    res.json(rows.map(toItemResponse))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to fetch items' })
  }
})

app.post('/api/items', async (req, res) => {
  try {
    const userId = req.user!.userId
    const body = req.body
    const data = {
      id: body.id || undefined,
      name: body.name,
      code: body.code,
      hsn_code: body.hsnCode || null,
      price: body.price ?? 0,
      unit: body.unit || 'Piece',
      category: body.category || 'Others',
      description: body.description || null,
      organization_id: body.organization_id || null,
      user_id: userId,
    }
    const created = await itemOperations.create(data)
    res.status(201).json(toItemResponse(created))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create item' })
  }
})

app.put('/api/items/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    const id = req.params.id
    const body = req.body
    const data: any = {
      name: body.name,
      code: body.code,
      hsn_code: body.hsnCode ?? undefined,
      price: body.price,
      unit: body.unit,
      category: body.category,
      description: body.description,
    }
    const updated = await itemOperations.update(id, userId, data)
    res.json(toItemResponse(updated))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update item' })
  }
})

app.delete('/api/items/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    await itemOperations.delete(req.params.id, userId)
    res.status(204).send()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete item' })
  }
})

// --- Udhaar Transactions ---
app.get('/api/transactions', async (req, res) => {
  try {
    const userId = req.user!.userId
    const rows = await udhaarTransactionOperations.findAll(userId)
    res.json(rows.map(toTransactionResponse))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to fetch transactions' })
  }
})

app.post('/api/transactions', async (req, res) => {
  try {
    const userId = req.user!.userId
    const body = req.body
    const data = {
      id: body.id || undefined,
      customer_id: body.customerId,
      customer_name: body.customerName,
      bill_number: body.billNumber,
      date: new Date(body.date),
      paid_date: body.paidDate ? new Date(body.paidDate) : null,
      due_date: new Date(body.dueDate),
      amount: body.amount ?? 0,
      status: body.status || 'Unpaid',
      category: body.category || 'Mixed',
      notes: body.notes || null,
      discount: body.discount ?? 0,
      transport_charge: body.transportCharge ?? 0,
      round_off: body.roundOff ?? 0,
      organization_id: body.organization_id || null,
      user_id: userId,
    }
    const items = (body.items || []).map((bi: any) => ({
      item_id: bi.itemId,
      name: bi.name,
      quantity: bi.quantity ?? 0,
      unit: bi.unit || 'Piece',
      rate: bi.rate ?? 0,
      amount: bi.amount ?? 0,
    }))
    const created = await udhaarTransactionOperations.create(data, items, userId)
    const withItems = await udhaarTransactionOperations.findById(created.id, userId)
    res.status(201).json(toTransactionResponse(withItems!))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create transaction' })
  }
})

app.put('/api/transactions/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    const id = req.params.id
    const body = req.body
    const data: any = {
      customer_id: body.customerId,
      customer_name: body.customerName,
      bill_number: body.billNumber,
      date: new Date(body.date),
      paid_date: body.paidDate ? new Date(body.paidDate) : null,
      due_date: new Date(body.dueDate),
      amount: body.amount,
      status: body.status,
      category: body.category,
      notes: body.notes,
      discount: body.discount ?? 0,
      transport_charge: body.transportCharge ?? 0,
      round_off: body.roundOff ?? 0,
    }
    const items = (body.items || []).map((bi: any) => ({
      item_id: bi.itemId,
      name: bi.name,
      quantity: bi.quantity ?? 0,
      unit: bi.unit || 'Piece',
      rate: bi.rate ?? 0,
      amount: bi.amount ?? 0,
    }))
    const updated = await udhaarTransactionOperations.update(id, userId, data, items)
    const withItems = await udhaarTransactionOperations.findById(updated.id, userId)
    res.json(toTransactionResponse(withItems!))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update transaction' })
  }
})

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    await udhaarTransactionOperations.delete(req.params.id, userId)
    res.status(204).send()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete transaction' })
  }
})

// --- Payments ---
app.get('/api/payments', async (req, res) => {
  try {
    const userId = req.user!.userId
    const rows = await paymentTransactionOperations.findAll(userId)
    res.json(rows.map(toPaymentResponse))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to fetch payments' })
  }
})

app.post('/api/payments', async (req, res) => {
  try {
    const userId = req.user!.userId
    const body = req.body
    const data = {
      id: body.id || undefined,
      bill_number: body.billNumber || '',
      customer_id: body.customerId,
      customer_name: body.customerName,
      date: new Date(body.date),
      paid_date: body.paidDate ? new Date(body.paidDate) : null,
      amount: body.amount ?? 0,
      payment_mode: body.paymentMode || 'Cash',
      reference_number: body.referenceNumber || '',
      status: body.status || 'Paid',
      notes: body.notes || null,
      organization_id: body.organization_id || null,
      user_id: userId,
    }
    const created = await paymentTransactionOperations.create(data)
    res.status(201).json(toPaymentResponse(created))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create payment' })
  }
})

app.put('/api/payments/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    const id = req.params.id
    const body = req.body
    const data: any = {
      bill_number: body.billNumber,
      customer_id: body.customerId,
      customer_name: body.customerName,
      date: new Date(body.date),
      paid_date: body.paidDate ? new Date(body.paidDate) : null,
      amount: body.amount,
      payment_mode: body.paymentMode,
      reference_number: body.referenceNumber,
      status: body.status,
      notes: body.notes,
    }
    const updated = await paymentTransactionOperations.update(id, userId, data)
    res.json(toPaymentResponse(updated))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update payment' })
  }
})

app.delete('/api/payments/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    await paymentTransactionOperations.delete(req.params.id, userId)
    res.status(204).send()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete payment' })
  }
})

// --- Settings (custom categories stored on User) ---
app.get('/api/settings', async (req, res) => {
  try {
    const userId = req.user!.userId
    const user = await userOperations.findById(userId)
    const raw = (user as any)?.custom_categories
    const customCategories = Array.isArray(raw) ? raw : []
    res.json({ customCategories })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to fetch settings' })
  }
})

app.put('/api/settings', async (req, res) => {
  try {
    const userId = req.user!.userId
    const { customCategories } = req.body || {}
    const list = Array.isArray(customCategories) ? customCategories : []
    await userOperations.updateCustomCategories(userId, list)
    res.json({ customCategories: list })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to update settings' })
  }
})

// --- Organization members (profile "Add Member") - list from CreatedMember table with creator name ---
app.get('/api/users', async (req, res) => {
  try {
    const userId = req.user!.userId
    const list = await createdMemberOperations.findByCreatorUserId(userId)
    const users = list.map(m => {
      const { password_hash, ...rest } = m
      return {
        ...rest,
        join_date: m.join_date?.toISOString?.() ?? m.join_date,
        created_by_user_name: m.creator_name
      }
    })
    res.json(users)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to fetch organization members' })
  }
})

app.post('/api/users', userController.createMember)

app.delete('/api/users/:id', async (req, res) => {
  try {
    const userId = req.user!.userId
    const memberId = req.params.id
    const result = await createdMemberOperations.deleteForCreator(memberId, userId)
    if (result.count === 0) {
      return res.status(404).json({ error: 'Member not found' })
    }
    res.status(204).send()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to delete member' })
  }
})

// --- Response mappers (Prisma -> JSON camelCase, Decimal -> number) ---
function num(v: any): number {
  if (v == null) return 0
  if (typeof v === 'number') return v
  if (typeof v === 'object' && v !== null && typeof v.toString === 'function') return Number(v.toString())
  return Number(v)
}

function toCustomerResponse(r: any) {
  return {
    id: r.id,
    name: r.name,
    email: r.email ?? '',
    mobile: r.mobile ?? '',
    balance: num(r.balance),
    status: r.status ?? 'active',
    lastActivity: r.last_activity ? new Date(r.last_activity).toISOString() : new Date().toISOString(),
    address: r.address,
    notes: r.notes,
    joinDate: r.join_date ? new Date(r.join_date).toISOString() : new Date().toISOString(),
    organization_id: r.organization_id,
  }
}

function toItemResponse(r: any) {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    hsnCode: r.hsn_code ?? '',
    price: num(r.price),
    unit: r.unit ?? 'Piece',
    category: r.category,
    description: r.description,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    organization_id: r.organization_id,
  }
}

function toTransactionResponse(r: any) {
  const items = (r.bill_items || []).map((bi: any) => ({
    id: bi.id,
    itemId: bi.item_id,
    name: bi.name,
    quantity: num(bi.quantity),
    unit: bi.unit,
    rate: num(bi.rate),
    amount: num(bi.amount),
  }))
  return {
    id: r.id,
    customerId: r.customer_id,
    customerName: r.customer_name ?? '',
    billNumber: r.bill_number ?? '',
    date: r.date ? new Date(r.date).toISOString().split('T')[0] : '',
    paidDate: r.paid_date ? new Date(r.paid_date).toISOString().split('T')[0] : undefined,
    dueDate: r.due_date ? new Date(r.due_date).toISOString().split('T')[0] : '',
    amount: num(r.amount),
    status: r.status ?? 'Unpaid',
    category: r.category ?? 'Mixed',
    items,
    notes: r.notes,
    discount: num(r.discount),
    transportCharge: num(r.transport_charge),
    roundOff: num(r.round_off),
  }
}

function toPaymentResponse(r: any) {
  return {
    id: r.id,
    billNumber: r.bill_number ?? '',
    customerId: r.customer_id,
    customerName: r.customer_name ?? '',
    date: r.date ? new Date(r.date).toISOString().split('T')[0] : '',
    paidDate: r.paid_date ? new Date(r.paid_date).toISOString().split('T')[0] : undefined,
    amount: num(r.amount),
    paymentMode: r.payment_mode ?? 'Cash',
    referenceNumber: r.reference_number ?? '',
    status: r.status ?? 'Paid',
    notes: r.notes,
  }
}

app.listen(PORT, () => {
  console.log(`API server running at http://localhost:${PORT}`)
})
