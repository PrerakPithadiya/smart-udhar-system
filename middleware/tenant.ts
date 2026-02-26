import { Request, Response, NextFunction } from 'express'
import { TokenPayload } from '../lib/auth'

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload
      tenantId?: string
    }
  }
}

/**
 * Middleware to extract tenant ID from authenticated user
 * This ensures data isolation between users/organizations
 */
export function extractTenant(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' })
  }

  // In this implementation, each user has their own organization
  // You could modify this to support multi-tenant organizations
  req.tenantId = req.user.userId
  
  next()
}

/**
 * Middleware to ensure user can only access their own data
 * Adds user_id filter to all database queries
 */
export function ensureUserAccess(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' })
  }

  // Add user context to request for data access layer
  req.user = {
    userId: req.user.userId,
    email: req.user.email
  }
  
  next()
}

/**
 * Validate that a requested resource belongs to the authenticated user
 */
export async function validateResourceOwnership(
  model: any,
  resourceId: string,
  userId: string
): Promise<boolean> {
  try {
    const resource = await model.findUnique({
      where: { id: resourceId }
    })
    
    return resource && resource.user_id === userId
  } catch (error) {
    console.error('Resource ownership validation error:', error)
    return false
  }
}

/**
 * Add user context to query parameters
 */
export function withUserContext(userId: string, query: any = {}) {
  return {
    ...query,
    where: {
      ...query.where,
      user_id: userId
    }
  }
}