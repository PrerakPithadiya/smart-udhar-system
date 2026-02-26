import { Request, Response } from 'express'
import { prisma } from '../lib/mysql'
import { hashPassword, verifyPassword, generateTokens, isPasswordValid } from '../lib/auth'
import { isAllowedUser, isEmailAllowed } from '../lib/allowedUsers'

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
        organization_id: require('crypto').randomUUID(), // Generate new org ID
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
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Login user
 */
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Find user in the database
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    })

    // If user doesn't exist in DB, they need to register first
    if (!user) {
      return res.status(401).json({ error: 'User not found. Please register first.' });
    }

    // If user exists in DB, verify the password against the stored hash
    if (!user.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password_hash)
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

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

    res.json({
      user: userWithoutPassword,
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