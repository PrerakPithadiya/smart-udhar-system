import { Request, Response, NextFunction } from 'express'
import { verifyRefreshToken, generateTokens, TokenPayload } from '../lib/auth'
import { prisma } from '../lib/mysql'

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
    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: payload.userId }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Generate new tokens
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
 * Get current user profile
 */
export async function getProfile(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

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
        created_source: true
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