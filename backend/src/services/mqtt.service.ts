import mqtt, { MqttClient } from 'mqtt'
import { env } from '../config/env'
import { prisma } from '../config/database'
import { MqttSensorPayload } from '../types'
import { checkAlerts } from './alert.service'

type DataEventCallback = (
  deviceId: string,
  userId: string,
  sensors: { type: string; value: number; unit?: string }[],
  timestamp: string
) => void

type StatusEventCallback = (
  deviceId: string,
  userId: string,
  status: 'ONLINE' | 'OFFLINE' | 'ERROR'
) => void

type NotificationCallback = (notification: any) => void

export class MqttService {
  private client: MqttClient | null = null
  private onDataCallbacks: DataEventCallback[] = []
  private onStatusCallbacks: StatusEventCallback[] = []
  private onNotificationCallbacks: NotificationCallback[] = []

  connect(): void {
    const options: mqtt.IClientOptions = {
      clientId: `${env.MQTT_CLIENT_ID}-${Date.now()}`,
      clean: true,
      reconnectPeriod: 5000,
    }

    if (env.MQTT_USERNAME) {
      options.username = env.MQTT_USERNAME
      options.password = env.MQTT_PASSWORD
    }

    this.client = mqtt.connect(env.MQTT_BROKER_URL, options)

    this.client.on('connect', () => {
      console.log('[MQTT] Connected to broker:', env.MQTT_BROKER_URL)
      // Subscribe to all device data topics
      this.client!.subscribe(`${env.MQTT_TOPIC_PREFIX}/+/+/data`, { qos: 1 }, (err) => {
        if (err) console.error('[MQTT] Subscribe error:', err)
        else console.log(`[MQTT] Subscribed to ${env.MQTT_TOPIC_PREFIX}/+/+/data`)
      })
      this.client!.subscribe(`${env.MQTT_TOPIC_PREFIX}/+/+/status`, { qos: 0 }, (err) => {
        if (err) console.error('[MQTT] Subscribe error:', err)
      })
    })

    this.client.on('message', (topic, message) => {
      this.handleMessage(topic, message.toString()).catch((err) =>
        console.error('[MQTT] Message handler error:', err)
      )
    })

    this.client.on('error', (err) => {
      console.error('[MQTT] Error:', err.message)
    })

    this.client.on('reconnect', () => {
      console.log('[MQTT] Reconnecting...')
    })

    this.client.on('offline', () => {
      console.warn('[MQTT] Client offline')
    })
  }

  private async handleMessage(topic: string, payload: string): Promise<void> {
    // Topic format: factorybox/{userId}/{deviceId}/data
    const parts = topic.split('/')
    if (parts.length !== 4) return

    const [, , , type] = parts

    if (type === 'data') {
      await this.handleDataMessage(topic, payload)
    } else if (type === 'status') {
      await this.handleStatusMessage(topic, payload)
    }
  }

  private async handleDataMessage(topic: string, payload: string): Promise<void> {
    let data: MqttSensorPayload
    try {
      data = JSON.parse(payload)
    } catch {
      console.warn('[MQTT] Invalid JSON payload on topic:', topic)
      return
    }

    // Find device by api_key in payload or by topic
    const apiKey = data.api_key
    if (!apiKey) {
      console.warn('[MQTT] No api_key in payload:', topic)
      return
    }

    const device = await prisma.device.findUnique({
      where: { apiKey },
      include: { user: { select: { id: true } } },
    })

    if (!device || !device.isActive) {
      console.warn('[MQTT] Unknown or inactive device, api_key:', apiKey)
      return
    }

    // Validate sensors array
    if (!Array.isArray(data.sensors) || data.sensors.length === 0) return

    const timestamp = new Date()

    // Persist sensor readings
    await prisma.$transaction([
      ...data.sensors.map((sensor) =>
        prisma.sensorData.create({
          data: {
            deviceId: device.id,
            sensorType: sensor.type,
            value: sensor.value,
            unit: sensor.unit,
            timestamp,
          },
        })
      ),
      prisma.device.update({
        where: { id: device.id },
        data: {
          status: 'ONLINE',
          lastSeenAt: timestamp,
          ...(data.firmware && { firmware: data.firmware }),
          ...(data.ip && { ipAddress: data.ip }),
        },
      }),
    ])

    // Notify listeners (WebSocket)
    for (const cb of this.onDataCallbacks) {
      cb(device.id, device.userId, data.sensors, timestamp.toISOString())
    }

    // Check alerts (async, non-blocking)
    checkAlerts(device.id, device.userId, data.sensors, (notification) => {
      for (const cb of this.onNotificationCallbacks) {
        cb(notification)
      }
    }).catch((err) => console.error('[MQTT] Alert check error:', err))

    // Trigger data cleanup (async, non-blocking)
    this.cleanupOldData(device.id, device.userId).catch(() => {})
  }

  private async handleStatusMessage(topic: string, payload: string): Promise<void> {
    const parts = topic.split('/')
    const deviceTopicId = parts[2]

    let statusData: { status: 'ONLINE' | 'OFFLINE' | 'ERROR'; api_key?: string }
    try {
      statusData = JSON.parse(payload)
    } catch {
      return
    }

    const apiKey = statusData.api_key
    if (!apiKey) return

    const device = await prisma.device.findUnique({ where: { apiKey } })
    if (!device) return

    await prisma.device.update({
      where: { id: device.id },
      data: {
        status: statusData.status,
        lastSeenAt: new Date(),
      },
    })

    for (const cb of this.onStatusCallbacks) {
      cb(device.id, device.userId, statusData.status)
    }
  }

  private async cleanupOldData(deviceId: string, userId: string): Promise<void> {
    const license = await prisma.license.findUnique({ where: { userId } })
    const historyDays = license?.historyDays ?? 7
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - historyDays)

    await prisma.sensorData.deleteMany({
      where: { deviceId, timestamp: { lt: cutoff } },
    })
  }

  onData(callback: DataEventCallback): void {
    this.onDataCallbacks.push(callback)
  }

  onStatus(callback: StatusEventCallback): void {
    this.onStatusCallbacks.push(callback)
  }

  onNotification(callback: NotificationCallback): void {
    this.onNotificationCallbacks.push(callback)
  }

  publish(topic: string, payload: string, qos: 0 | 1 | 2 = 1): void {
    this.client?.publish(topic, payload, { qos })
  }

  disconnect(): void {
    this.client?.end()
  }
}

export const mqttService = new MqttService()
