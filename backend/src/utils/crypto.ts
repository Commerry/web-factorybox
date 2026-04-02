import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'

export function generateToken(length = 32): string {
  return crypto.randomBytes(length).toString('hex')
}

export function generateApiKey(): string {
  const prefix = 'fbx'
  const random = crypto.randomBytes(18).toString('hex')
  return `${prefix}_${random}`
}

export function generateDeviceId(): string {
  return uuidv4()
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function generateMqttTopic(prefix: string, userId: string, deviceId: string): string {
  return `${prefix}/${userId}/${deviceId}/data`
}
