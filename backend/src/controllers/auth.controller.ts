import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { env } from '../config/env'
import { AuthRequest } from '../types'
import {
  hashPassword,
  comparePassword,
  generateToken,
} from '../utils/crypto'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt'
import { sendSuccess, sendError, sendCreated } from '../utils/response'
import { EmailService } from '../services/email.service'
import { Role } from '@prisma/client'

const emailService = new EmailService()

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict' as const,
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  path: '/api/auth',
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, email, password } = req.body

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      sendError(res, 'Email already registered', 409, 'EMAIL_EXISTS')
      return
    }

    const hashed = await hashPassword(password)
    const verifyToken = generateToken()
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        license: {
          create: {
            plan: 'FREE',
            deviceLimit: 1,
            historyDays: env.DEFAULT_HISTORY_DAYS,
          },
        },
        emailVerifications: {
          create: { token: verifyToken, expiresAt },
        },
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    })

    await emailService.sendVerificationEmail(email, name, verifyToken)

    sendCreated(res, user, 'Registration successful. Please verify your email.')
  } catch (error) {
    next(error)
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      sendError(res, 'Invalid credentials', 401, 'INVALID_CREDENTIALS')
      return
    }

    if (!user.isActive) {
      sendError(res, 'Account has been deactivated', 403, 'ACCOUNT_INACTIVE')
      return
    }

    const valid = await comparePassword(password, user.password)
    if (!valid) {
      sendError(res, 'Invalid credentials', 401, 'INVALID_CREDENTIALS')
      return
    }

    if (!user.isVerified) {
      sendError(res, 'Please verify your email before logging in', 403, 'EMAIL_NOT_VERIFIED')
      return
    }

    const tokenPayload = { userId: user.id, email: user.email, role: user.role }
    const accessToken = signAccessToken(tokenPayload)
    const refreshToken = signRefreshToken(tokenPayload)

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    res.cookie('refresh_token', refreshToken, REFRESH_COOKIE_OPTIONS)

    sendSuccess(res, {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isVerified: user.isVerified,
        avatar: user.avatar,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('refresh_token', { path: '/api/auth' })
  sendSuccess(res, null, 'Logged out successfully')
}

export async function refreshToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.refresh_token
    if (!token) {
      sendError(res, 'No refresh token', 401, 'UNAUTHORIZED')
      return
    }

    let payload
    try {
      payload = verifyRefreshToken(token)
    } catch {
      sendError(res, 'Invalid refresh token', 401, 'UNAUTHORIZED')
      return
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } })
    if (!user || !user.isActive) {
      sendError(res, 'User not found or inactive', 401, 'UNAUTHORIZED')
      return
    }

    const tokenPayload = { userId: user.id, email: user.email, role: user.role }
    const accessToken = signAccessToken(tokenPayload)
    const newRefreshToken = signRefreshToken(tokenPayload)

    res.cookie('refresh_token', newRefreshToken, REFRESH_COOKIE_OPTIONS)

    sendSuccess(res, { accessToken })
  } catch (error) {
    next(error)
  }
}

export async function verifyEmail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token } = req.params

    const verification = await prisma.emailVerification.findUnique({
      where: { token },
      include: { user: true },
    })

    if (!verification) {
      sendError(res, 'Invalid verification token', 400, 'INVALID_TOKEN')
      return
    }

    if (verification.expiresAt < new Date()) {
      sendError(res, 'Verification token has expired', 400, 'TOKEN_EXPIRED')
      return
    }

    if (verification.user.isVerified) {
      sendSuccess(res, null, 'Email already verified')
      return
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: verification.userId },
        data: { isVerified: true },
      }),
      prisma.emailVerification.delete({ where: { token } }),
    ])

    sendSuccess(res, null, 'Email verified successfully')
  } catch (error) {
    next(error)
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email } = req.body

    const user = await prisma.user.findUnique({ where: { email } })
    // Always return success to prevent email enumeration
    if (!user || !user.isActive) {
      sendSuccess(res, null, 'If the email exists, a reset link has been sent.')
      return
    }

    await prisma.passwordReset.deleteMany({ where: { userId: user.id } })

    const token = generateToken()
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    await prisma.passwordReset.create({
      data: { userId: user.id, token, expiresAt },
    })

    await emailService.sendPasswordResetEmail(email, user.name, token)

    sendSuccess(res, null, 'If the email exists, a reset link has been sent.')
  } catch (error) {
    next(error)
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token } = req.params
    const { password } = req.body

    const reset = await prisma.passwordReset.findUnique({ where: { token } })
    if (!reset || reset.expiresAt < new Date()) {
      sendError(res, 'Invalid or expired reset token', 400, 'INVALID_TOKEN')
      return
    }

    const hashed = await hashPassword(password)
    await prisma.$transaction([
      prisma.user.update({
        where: { id: reset.userId },
        data: { password: hashed },
      }),
      prisma.passwordReset.delete({ where: { token } }),
    ])

    sendSuccess(res, null, 'Password reset successfully')
  } catch (error) {
    next(error)
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isVerified: true,
        avatar: true,
        createdAt: true,
        lastLoginAt: true,
        license: true,
        _count: { select: { devices: { where: { isActive: true } } } },
      },
    })

    if (!user) {
      sendError(res, 'User not found', 404)
      return
    }

    sendSuccess(res, user)
  } catch (error) {
    next(error)
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const { currentPassword, newPassword } = req.body

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      sendError(res, 'User not found', 404)
      return
    }

    const valid = await comparePassword(currentPassword, user.password)
    if (!valid) {
      sendError(res, 'Current password is incorrect', 400, 'INVALID_PASSWORD')
      return
    }

    const hashed = await hashPassword(newPassword)
    await prisma.user.update({ where: { id: userId }, data: { password: hashed } })

    sendSuccess(res, null, 'Password changed successfully')
  } catch (error) {
    next(error)
  }
}
