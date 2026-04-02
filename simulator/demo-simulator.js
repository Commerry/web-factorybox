const mqtt = require('mqtt')

// Demo user device configuration
const MQTT_BROKER = 'mqtt://localhost:1883'
const DEVICES = [
  {
    name: 'Temperature Monitor 1',
    deviceId: 'demo_device_temp_001',
    topic: 'factorybox/cmnd15kyz00021432aaawiydw/demo_device_temp_001',
    sensors: [
      { name: 'Temperature', unit: '°C', min: 18, max: 28, normal: 22 },
      { name: 'Humidity', unit: '%', min: 35, max: 65, normal: 50 },
      { name: 'Pressure', unit: 'hPa', min: 980, max: 1020, normal: 1013 },
    ],
  },
  {
    name: 'Environmental Sensor',
    deviceId: 'demo_device_env_002',
    topic: 'factorybox/cmnd15kyz00021432aaawiydw/demo_device_env_002',
    sensors: [
      { name: 'Temperature', unit: '°C', min: 20, max: 26, normal: 23 },
      { name: 'Humidity', unit: '%', min: 40, max: 60, normal: 50 },
      { name: 'CO2', unit: 'ppm', min: 350, max: 800, normal: 450 },
      { name: 'Light', unit: 'lux', min: 100, max: 500, normal: 300 },
    ],
  },
]

const UPDATE_INTERVAL = 3000 // 3 seconds

// Connect to MQTT broker
const client = mqtt.connect(MQTT_BROKER)

client.on('connect', () => {
  console.log('✅ Connected to MQTT broker')
  console.log('📡 Demo Device Simulator Started')
  console.log('⚠️  Note: Run seed script first to get actual demo user ID')
  console.log('=' .repeat(60))
  
  // Start simulation for each device
  DEVICES.forEach((device) => {
    console.log(`🔧 Device: ${device.name}`)
    console.log(`   ID: ${device.deviceId}`)
    console.log(`   Sensors: ${device.sensors.length}`)
    console.log(`   Topic: ${device.topic}`)
    console.log('-'.repeat(60))
    
    simulateDevice(device)
  })
})

client.on('error', (error) => {
  console.error('❌ MQTT Connection Error:', error.message)
})

function generateSensorValue(sensor) {
  const { min, max, normal } = sensor
  const range = max - min
  const variation = range * 0.15
  const value = normal + (Math.random() - 0.5) * 2 * variation
  return Math.max(min, Math.min(max, parseFloat(value.toFixed(2))))
}

function simulateDevice(device) {
  setInterval(() => {
    const timestamp = new Date().toISOString()
    const sensorData = {}
    
    device.sensors.forEach((sensor) => {
      sensorData[sensor.name.toLowerCase()] = {
        value: generateSensorValue(sensor),
        unit: sensor.unit,
        timestamp,
      }
    })
    
    const payload = {
      deviceId: device.deviceId,
      timestamp,
      data: sensorData,
    }
    
    client.publish(device.topic, JSON.stringify(payload), (err) => {
      if (err) {
        console.error(`❌ [${device.name}] Publish error:`, err.message)
      } else {
        console.log(`📤 [${device.name}] Data sent at ${new Date().toLocaleTimeString()}`)
        Object.entries(sensorData).forEach(([key, val]) => {
          console.log(`   ${key}: ${val.value} ${val.unit}`)
        })
      }
    })
  }, UPDATE_INTERVAL)
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping demo simulator...')
  client.end()
  process.exit(0)
})
