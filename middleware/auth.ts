import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken, TokenPayload } from '../lib/auth'

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload
    }
  }
}

/**
 * Middleware to verify JWT token and attach user info to request
 */
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' })
  }

  const payload = verifyAccessToken(token)
  if (!payload) {
    return res.status(403).json({ error: 'Invalid or expired token' })
  }

  req.user = payload
  next()
}

/**
 * Middleware to check if user is authenticated (for React context)
 */
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    req.user = undefined
    return next()
  }

  const payload = verifyAccessToken(token)
  req.user = payload || undefined
  next()
}