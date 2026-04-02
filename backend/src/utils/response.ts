import { Response } from 'express'
import { ApiResponse, PaginationMeta } from '../types'

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200,
  meta?: PaginationMeta
): Response {
  const response: ApiResponse<T> = { success: true, data, message }
  if (meta) response.meta = meta
  return res.status(statusCode).json(response)
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 400,
  code?: string
): Response {
  const response: ApiResponse = { success: false, error: message }
  if (code) response.code = code
  return res.status(statusCode).json(response)
}

export function sendCreated<T>(res: Response, data: T, message = 'Created'): Response {
  return sendSuccess(res, data, message, 201)
}

export function paginate(total: number, page: number, limit: number): PaginationMeta {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

export function parsePagination(query: { page?: string; limit?: string }): {
  page: number
  limit: number
  skip: number
} {
  const page = Math.max(1, parseInt(query.page ?? '1', 10))
  const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? '20', 10)))
  const skip = (page - 1) * limit
  return { page, limit, skip }
}
