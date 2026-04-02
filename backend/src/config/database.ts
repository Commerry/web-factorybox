import { PrismaClient } from '@prisma/client'
import { env } from './env'

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

// Prevent multiple Prisma instances in development (hot reload)
export const prisma: PrismaClient =
  global.__prisma ??
  new PrismaClient({
    log: env.isDevelopment ? ['query', 'error', 'warn'] : ['error'],
  })

if (env.isDevelopment) {
  global.__prisma = prisma
}
