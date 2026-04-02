import { Request, Response, NextFunction } from 'express'
import { env } from '../config/env'

export interface AppError extends Error {
  statusCode?: number
  code?: string
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode ?? 500
  const message = err.message ?? 'Internal Server Error'

  if (env.isDevelopment) {
    console.error('[Error]', err.stack)
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    code: err.code ?? 'INTERNAL_ERROR',
    ...(env.isDevelopment && { stack: err.stack }),
  })
}

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    code: 'NOT_FOUND',
  })
}

export function createError(
  message: string,
  statusCode = 400,
  code?: string
): AppError {
  const err: AppError = new Error(message)
  err.statusCode = statusCode
  err.code = code
  return err
}
