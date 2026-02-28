import crypto from 'node:crypto'
import { Request, Response } from 'express'
import { prisma } from '../lib/mysql'
import { hashPassword, verifyPassword, generateTokens, generateTokensForMember, isPasswordValid } from '../lib/auth'
import { isAllowedUser, isEmailAllowed } from '../lib/allowedUsers'
import { userOperations, userCreationLogOperations, createdMemberOperations } from '../services/dataService'

/**
 * Register a new user
 */
export async function register(req: Request, res: Response) {
  try {
    const { name, email, password, businessName, mobile } = req.body

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' })
    }

    if (!isPasswordValid(password)) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    })

    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' })
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password_hash: passwordHash,
        business_name: businessName?.trim() || null,
        mobile: mobile?.trim() || null,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}`,
        role: 'admin',
        organization_id: crypto.randomUUID(),
        join_date: new Date(),
        created_source: 'self',
        credentials_provided: true
      }
    })

    // Generate tokens
    const tokens = generateTokens({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar || '',
      role: user.role,
      businessName: user.business_name || '',
      organizationId: user.organization_id,
      mobile: user.mobile || '',
      joinDate: user.join_date.toISOString(),
      createdByUserId: user.created_by_user_id || null,
      createdSource: user.created_source || null,
      credentialsProvided: user.credentials_provided
    } as any)

    // Return user data without password hash
    const { password_hash, ...userWithoutPassword } = user

    res.status(201).json({
      user: userWithoutPassword,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    })
  } catch (error: any) {
    console.error('Registration error:', error)
    // Prisma unique constraint (e.g. duplicate email)
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: 'User with this email already exists' })
    }
    // Database connection / unreachable
    if (error?.code === 'P1001' || error?.code === 'P1017') {
      return res.status(503).json({ error: 'Database unavailable. Please try again later.' })
    }
    // Surface the actual error message in dev to help debugging
    const message = typeof error?.message === 'string' ? error.message : 'Internal server error'
    res.status(500).json({ error: `Registration failed: ${message}` })
  }
}

/**
 * Login user (main User table or CreatedMember table)
 */
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const emailNorm = email.toLowerCase().trim()

    // Try main User table first
    const user = await prisma.user.findUnique({
      where: { email: emailNorm }
    })

    if (user) {
      if (!user.password_hash) {
        return res.status(401).json({ error: 'Invalid email or password' })
      }
      const isValidPassword = await verifyPassword(password, user.password_hash)
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid email or password' })
      }
      const tokens = generateTokens({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        role: user.role,
        businessName: user.business_name || '',
        organizationId: user.organization_id,
        mobile: user.mobile || '',
        joinDate: user.join_date.toISOString(),
        createdByUserId: user.created_by_user_id || null,
        createdSource: user.created_source || null,
        credentialsProvided: user.credentials_provided
      } as any)
      const { password_hash, ...userWithoutPassword } = user
      return res.json({
        user: userWithoutPassword,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken
      })
    }

    // Try CreatedMember table (user created by another user)
    const member = await createdMemberOperations.findByEmail(emailNorm)
    if (!member) {
      return res.status(401).json({ error: 'User not found. Please register first.' })
    }
    if (!member.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    const isValidPassword = await verifyPassword(password, member.password_hash)
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    const tokens = generateTokensForMember(
      { id: member.id, email: member.email },
      member.creator_user_id
    )
    const { password_hash, ...memberWithoutPassword } = member
    return res.json({
      user: {
        ...memberWithoutPassword,
        business_name: null,
        created_by_user_name: member.creator_name
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Reset password
 */
export async function resetPassword(req: Request, res: Response) {
  try {
    const { email, newPassword } = req.body

    if (!email || !newPassword) {
      return res.status(400).json({ error: 'Email and new password are required' })
    }

    if (!isPasswordValid(newPassword)) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword)

    // Update password
    await prisma.user.update({
      where: { id: user.id },
      data: { password_hash: newPasswordHash }
    })

    res.json({ message: 'Password updated successfully' })
  } catch (error) {
    console.error('Password reset error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Create a new member from profile - stored in CreatedMember table (not User), with creator name
 */
export async function createMember(req: Request, res: Response) {
  try {
    const creatorUserId = req.user?.userId
    if (!creatorUserId) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const { name, email, password } = req.body || {}
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' })
    }

    if (!isPasswordValid(password)) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    const creator = await userOperations.findById(creatorUserId)
    if (!creator) {
      return res.status(401).json({ error: 'Creator user not found' })
    }

    const emailNorm = email.trim().toLowerCase()
    const existingUser = await userOperations.findByEmail(emailNorm)
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' })
    }

    const existingMember = await createdMemberOperations.findByEmail(emailNorm)
    if (existingMember) {
      return res.status(409).json({ error: 'User with this email already exists' })
    }

    const passwordHash = await hashPassword(password)
    const member = await createdMemberOperations.create({
      name: name.trim(),
      email: emailNorm,
      password_hash: passwordHash,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}`,
      organization_id: creator.organization_id,
      creator_user_id: creatorUserId,
      creator_name: creator.name,
    })

    const { password_hash, ...memberWithoutPassword } = member
    res.status(201).json({ user: { ...memberWithoutPassword, created_by_user_name: member.creator_name } })
  } catch (error: any) {
    console.error('Create member error:', error)
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: 'User with this email already exists' })
    }
    res.status(500).json({ error: error?.message || 'Internal server error' })
  }
}