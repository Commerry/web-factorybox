import { prisma } from '../config/database'
import { AlertCondition, AlertSeverity, AlertStatus, NotificationStatus } from '@prisma/client'

interface SensorReading {
  type: string
  value: number
  unit?: string
}

/**
 * Check alerts for a device's sensor readings
 */
export async function checkAlerts(
  deviceId: string,
  userId: string,
  sensors: SensorReading[],
  onNotification?: (notification: any) => void
): Promise<void> {
  try {
    // Fetch active alerts for this device
    const alerts = await prisma.alert.findMany({
      where: {
        deviceId,
        isActive: true,
        status: { in: [AlertStatus.ACTIVE, AlertStatus.TRIGGERED] }
      },
      include: {
        device: {
          select: { name: true }
        }
      }
    })

    if (alerts.length === 0) return

    const now = new Date()

    for (const alert of alerts) {
      // Find matching sensor reading
      const sensor = sensors.find((s) => s.type === alert.sensorType)
      if (!sensor) continue

      // Check if alert is in cooldown period
      if (alert.lastTriggeredAt) {
        const timeSinceLastTrigger = (now.getTime() - alert.lastTriggeredAt.getTime()) / 1000
        if (timeSinceLastTrigger < alert.cooldown) {
          continue // Still in cooldown
        }
      }

      // Evaluate condition
      const triggered = evaluateCondition(sensor.value, alert.condition, alert.value, alert.value2)

      if (triggered) {
        // Create notification
        const notification = await prisma.notification.create({
          data: {
            userId,
            alertId: alert.id,
            title: `Alert: ${alert.name}`,
            message: formatAlertMessage(alert, sensor),
            type: alert.severity,
            status: NotificationStatus.UNREAD,
            metadata: {
              deviceId,
              deviceName: alert.device.name,
              sensorType: sensor.type,
              sensorValue: sensor.value,
              sensorUnit: sensor.unit,
              condition: alert.condition,
              threshold: alert.value
            }
          }
        })

        // Update alert status
        await prisma.alert.update({
          where: { id: alert.id },
          data: {
            status: AlertStatus.TRIGGERED,
            lastTriggeredAt: now,
            triggerCount: { increment: 1 }
          }
        })

        // Notify via callback (WebSocket)
        if (onNotification) {
          onNotification(notification)
        }

        console.log(`[Alert] Triggered: ${alert.name} for device ${alert.device.name}`)
      }
    }
  } catch (error) {
    console.error('[Alert] Check error:', error)
  }
}

/**
 * Evaluate alert condition
 */
function evaluateCondition(
  value: number,
  condition: AlertCondition,
  threshold: number,
  threshold2: number | null
): boolean {
  switch (condition) {
    case AlertCondition.GREATER_THAN:
      return value > threshold
    case AlertCondition.LESS_THAN:
      return value < threshold
    case AlertCondition.EQUAL:
      return Math.abs(value - threshold) < 0.01 // Floating point tolerance
    case AlertCondition.NOT_EQUAL:
      return Math.abs(value - threshold) >= 0.01
    case AlertCondition.BETWEEN:
      return threshold2 !== null && value >= threshold && value <= threshold2
    default:
      return false
  }
}

/**
 * Format alert message
 */
function formatAlertMessage(alert: any, sensor: SensorReading): string {
  const unit = sensor.unit ? ` ${sensor.unit}` : ''
  const conditionText = getConditionText(alert.condition)
  
  if (alert.condition === AlertCondition.BETWEEN && alert.value2) {
    return `${alert.device.name} ${sensor.type} is ${sensor.value}${unit} (should be ${conditionText} ${alert.value} and ${alert.value2}${unit})`
  }
  
  return `${alert.device.name} ${sensor.type} is ${sensor.value}${unit} (${conditionText} ${alert.value}${unit})`
}

/**
 * Get human-readable condition text
 */
function getConditionText(condition: AlertCondition): string {
  switch (condition) {
    case AlertCondition.GREATER_THAN:
      return 'should be ≤'
    case AlertCondition.LESS_THAN:
      return 'should be ≥'
    case AlertCondition.EQUAL:
      return 'should be ='
    case AlertCondition.NOT_EQUAL:
      return 'should not be'
    case AlertCondition.BETWEEN:
      return 'should be between'
    default:
      return ''
  }
}

/**
 * Get alert severity color for UI
 */
export function getSeverityColor(severity: AlertSeverity): string {
  switch (severity) {
    case AlertSeverity.INFO:
      return 'blue'
    case AlertSeverity.WARNING:
      return 'amber'
    case AlertSeverity.CRITICAL:
      return 'red'
    default:
      return 'gray'
  }
}
