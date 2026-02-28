import { Request, Response } from 'express'
import { verifyRefreshToken, generateTokens, TokenPayload, hashPassword, verifyPassword, isPasswordValid } from '../lib/auth'
import { prisma } from '../lib/mysql'
import { createdMemberOperations } from '../services/dataService'

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload
    }
  }
}

/**
 * Refresh access token using refresh token
 */
export async function refreshToken(req: Request, res: Response) {
  const { refreshToken } = req.body

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' })
  }

  const payload = verifyRefreshToken(refreshToken)
  if (!payload) {
    return res.status(403).json({ error: 'Invalid or expired refresh token' })
  }

  try {
    // Refresh for CreatedMember (created by another user)
    if (payload.memberId) {
      const member = await createdMemberOperations.findById(payload.memberId)
      if (!member) {
        return res.status(404).json({ error: 'User not found' })
      }
      const newTokens = generateTokensForMember(
        { id: member.id, email: member.email },
        member.creator_user_id
      )
      return res.json({
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken
      })
    }

    // Refresh for main User
    const user = await prisma.user.findUnique({
      where: { id: payload.userId }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    const newTokens = generateTokens({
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

    res.json({
      accessToken: newTokens.accessToken,
      refreshToken: newTokens.refreshToken
    })
  } catch (error) {
    console.error('Token refresh error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Logout user (invalidate tokens)
 */
export async function logout(req: Request, res: Response) {
  // In a real implementation, you might want to maintain a blacklist of revoked tokens
  // For now, we'll just clear the client-side storage
  res.json({ message: 'Logged out successfully' })
}

/**
 * Get current user profile (main User or CreatedMember)
 */
export async function getProfile(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // Logged in as a CreatedMember (created by another user)
    if (req.user.memberId) {
      const member = await createdMemberOperations.findById(req.user.memberId)
      if (!member) {
        return res.status(404).json({ error: 'User not found' })
      }
      return res.json({
        id: member.id,
        name: member.name,
        email: member.email,
        avatar: member.avatar,
        role: member.role,
        business_name: null,
        organization_id: member.organization_id,
        mobile: null,
        join_date: member.join_date,
        created_by_user_id: member.creator_user_id,
        created_source: 'created_by_user',
        credentials_provided: true,
        created_by_user_name: member.creator_name
      })
    }

    // Main User table
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        business_name: true,
        organization_id: true,
        mobile: true,
        join_date: true,
        created_by_user_id: true,
        created_source: true,
        credentials_provided: true
      }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json(user)
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Update current user profile (name, email, mobile, password) - User or CreatedMember
 */
export async function updateProfile(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const { name, email, mobile, currentPassword, newPassword } = req.body || {}

    // Update CreatedMember (user created by another user)
    if (req.user.memberId) {
      const existing = await prisma.createdMember.findUnique({ where: { id: req.user.memberId } })
      if (!existing) {
        return res.status(404).json({ error: 'User not found' })
      }
      const updates: { name?: string; email?: string; password_hash?: string } = {}
      if (typeof name === 'string' && name.trim()) updates.name = name.trim()
      if (typeof email === 'string' && email.trim()) {
        const newEmail = email.trim().toLowerCase()
        if (newEmail !== existing.email) {
          const takenUser = await prisma.user.findUnique({ where: { email: newEmail } })
          const takenMember = await prisma.createdMember.findUnique({ where: { email: newEmail } })
          if (takenUser || takenMember) {
            return res.status(409).json({ error: 'Email already in use' })
          }
          updates.email = newEmail
        }
      }
      if (typeof newPassword === 'string' && newPassword) {
        if (!isPasswordValid(newPassword)) {
          return res.status(400).json({ error: 'Password must be at least 6 characters' })
        }
        if (!existing.password_hash) {
          return res.status(400).json({ error: 'Current password is required to set a new password' })
        }
        const current = typeof currentPassword === 'string' ? currentPassword : ''
        const valid = await verifyPassword(current, existing.password_hash)
        if (!valid) {
          return res.status(401).json({ error: 'Current password is incorrect' })
        }
        updates.password_hash = await hashPassword(newPassword)
      }
      const member = await prisma.createdMember.update({
        where: { id: req.user.memberId },
        data: updates,
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          role: true,
          organization_id: true,
          creator_user_id: true,
          creator_name: true,
          join_date: true
        }
      })
      return res.json({
        ...member,
        business_name: null,
        mobile: null,
        created_source: 'created_by_user',
        credentials_provided: true,
        created_by_user_name: member.creator_name
      })
    }

    // Update main User
    const userId = req.user.userId
    const existing = await prisma.user.findUnique({ where: { id: userId } })
    if (!existing) {
      return res.status(404).json({ error: 'User not found' })
    }

    const updates: { name?: string; email?: string; mobile?: string | null; password_hash?: string } = {}
    if (typeof name === 'string' && name.trim()) updates.name = name.trim()
    if (typeof email === 'string' && email.trim()) {
      const newEmail = email.trim().toLowerCase()
      if (newEmail !== existing.email) {
        const taken = await prisma.user.findUnique({ where: { email: newEmail } })
        const takenMember = await prisma.createdMember.findUnique({ where: { email: newEmail } })
        if (taken || takenMember) {
          return res.status(409).json({ error: 'Email already in use' })
        }
        updates.email = newEmail
      }
    }
    if (typeof mobile === 'string') updates.mobile = mobile.trim() || null
    if (typeof newPassword === 'string' && newPassword) {
      if (!isPasswordValid(newPassword)) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' })
      }
      if (!existing.password_hash) {
        return res.status(400).json({ error: 'Current password is required to set a new password' })
      }
      const current = typeof currentPassword === 'string' ? currentPassword : ''
      const valid = await verifyPassword(current, existing.password_hash)
      if (!valid) {
        return res.status(401).json({ error: 'Current password is incorrect' })
      }
      updates.password_hash = await hashPassword(newPassword)
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updates,
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        business_name: true,
        organization_id: true,
        mobile: true,
        join_date: true,
        created_by_user_id: true,
        created_source: true,
        credentials_provided: true
      }
    })

    res.json(user)
  } catch (error: any) {
    console.error('Update profile error:', error)
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: 'Email already in use' })
    }
    res.status(500).json({ error: 'Internal server error' })
  }
}