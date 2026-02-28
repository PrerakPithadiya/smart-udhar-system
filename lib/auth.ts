import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { User } from '../types'

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production'
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key-change-this-in-production'
const JWT_EXPIRES_IN = '15m'
const REFRESH_EXPIRES_IN = '7d'

export interface TokenPayload {
  userId: string
  email: string
  memberId?: string  // Set when logged in as a CreatedMember (userId is then creator_user_id)
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

/**
 * Generate JWT tokens for a user (main User table)
 */
export function generateTokens(user: User): AuthTokens {
  const payload: TokenPayload = {
    userId: user.id,
    email: user.email
  }

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES_IN })

  return { accessToken, refreshToken }
}

/**
 * Generate JWT tokens for a CreatedMember (scoped under creator's userId for data access)
 */
export function generateTokensForMember(member: { id: string; email: string }, creatorUserId: string): AuthTokens {
  const payload: TokenPayload = {
    userId: creatorUserId,
    email: member.email,
    memberId: member.id
  }

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES_IN })

  return { accessToken, refreshToken }
}

/**
 * Verify access token
 */
export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload
  } catch (error) {
    return null
  }
}

/**
 * Verify refresh token
 */
export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as TokenPayload
  } catch (error) {
    return null
  }
}

/**
 * Hash a password
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12
  return await bcrypt.hash(password, saltRounds)
}

/**
 * Verify a password against hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash)
}

/**
 * Check if a password is valid
 */
export function isPasswordValid(password: string): boolean {
  return password.length >= 6
}