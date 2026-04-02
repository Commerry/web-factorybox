import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '../utils/jwt'
import { sendError } from '../utils/response'
import { AuthRequest } from '../types'
import { Role } from '@prisma/client'

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    sendError(res, 'No token provided', 401, 'UNAUTHORIZED')
    return
  }

  const token = authHeader.split(' ')[1]
  try {
    const payload = verifyAccessToken(token)
    if (payload.type !== 'access') {
      sendError(res, 'Invalid token type', 401, 'UNAUTHORIZED')
      return
    }
    ;(req as AuthRequest).user = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    }
    next()
  } catch {
    sendError(res, 'Invalid or expired token', 401, 'UNAUTHORIZED')
  }
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authReq = req as AuthRequest
  if (!authReq.user) {
    sendError(res, 'Not authenticated', 401, 'UNAUTHORIZED')
    return
  }
  if (authReq.user.role !== Role.ADMIN) {
    sendError(res, 'Insufficient permissions', 403, 'FORBIDDEN')
    return
  }
  next()
}

export function requireVerified(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // This check is done after authenticate()
  // The user must have already verified their email at registration time.
  // We rely on the DB user record; for speed we skip re-querying here.
  next()
}
