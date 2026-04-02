import 'dotenv/config'
import http from 'http'
import app from './app'
import { env } from './config/env'
import { prisma } from './config/database'
import { mqttService } from './services/mqtt.service'
import { wsService } from './services/websocket.service'

async function bootstrap(): Promise<void> {
  // Connect to database
  try {
    await prisma.$connect()
    console.log('[DB] Connected to PostgreSQL')
  } catch (err) {
    console.error('[DB] Connection failed:', err)
    process.exit(1)
  }

  // Create HTTP server
  const server = http.createServer(app)

  // Initialize WebSocket
  wsService.init(server)

  // Connect MQTT and wire up events
  mqttService.connect()

  mqttService.onData((deviceId, userId, sensors, timestamp) => {
    wsService.emitDeviceData(deviceId, userId, sensors, timestamp)
  })

  mqttService.onStatus((deviceId, userId, status) => {
    wsService.emitDeviceStatus(deviceId, userId, status)
  })

  mqttService.onNotification((notification) => {
    wsService.emitNotification(notification)
  })

  // Start HTTP server
  server.listen(env.PORT, () => {
    console.log(`\n🌐 ${env.APP_NAME} server running on port ${env.PORT}`)
    console.log(`   Environment: ${env.NODE_ENV}`)
    console.log(`   API: http://localhost:${env.PORT}/api`)
    console.log(`   Health: http://localhost:${env.PORT}/health\n`)
  })

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[Server] Received ${signal}, shutting down gracefully...`)
    server.close(async () => {
      mqttService.disconnect()
      await prisma.$disconnect()
      console.log('[Server] Shutdown complete')
      process.exit(0)
    })
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

bootstrap().catch((err) => {
  console.error('[Fatal]', err)
  process.exit(1)
})
