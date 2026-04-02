import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

function required(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(`Missing required environment variable: ${key}`)
  return value
}

function optional(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue
}

export const env = {
  NODE_ENV: optional('NODE_ENV', 'development'),
  APP_NAME: optional('APP_NAME', 'FactoryBox'),
  PORT: parseInt(optional('PORT', '3000'), 10),
  FRONTEND_URL: optional('FRONTEND_URL', 'http://localhost:5173'),

  DATABASE_URL: required('DATABASE_URL'),

  JWT_SECRET: required('JWT_SECRET'),
  JWT_EXPIRES_IN: optional('JWT_EXPIRES_IN', '15m'),
  JWT_REFRESH_SECRET: required('JWT_REFRESH_SECRET'),
  JWT_REFRESH_EXPIRES_IN: optional('JWT_REFRESH_EXPIRES_IN', '30d'),

  MQTT_BROKER_URL: optional('MQTT_BROKER_URL', 'mqtt://localhost:1883'),
  MQTT_USERNAME: optional('MQTT_USERNAME', ''),
  MQTT_PASSWORD: optional('MQTT_PASSWORD', ''),
  MQTT_TOPIC_PREFIX: optional('MQTT_TOPIC_PREFIX', 'factorybox'),
  MQTT_CLIENT_ID: optional('MQTT_CLIENT_ID', 'factorybox-server'),

  SMTP_HOST: optional('SMTP_HOST', 'smtp.gmail.com'),
  SMTP_PORT: parseInt(optional('SMTP_PORT', '587'), 10),
  SMTP_SECURE: optional('SMTP_SECURE', 'false') === 'true',
  SMTP_USER: optional('SMTP_USER', ''),
  SMTP_PASS: optional('SMTP_PASS', ''),
  EMAIL_FROM: optional('EMAIL_FROM', 'FactoryBox <noreply@factorybox.io>'),

  REDIS_URL: optional('REDIS_URL', 'redis://localhost:6379'),

  DEFAULT_HISTORY_DAYS: parseInt(optional('DEFAULT_HISTORY_DAYS', '7'), 10),

  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV === 'development',
}
