#!/usr/bin/env node

/**
 * FactoryBox Device Simulator
 * Simulates an ESP32/ESP8266 device sending sensor data via MQTT
 */

const mqtt = require('mqtt');
const chalk = require('chalk');
require('dotenv').config();

// Configuration
const config = {
  mqttBroker: process.env.MQTT_BROKER || 'mqtt://localhost:1883',
  userId: process.env.USER_ID || '',
  deviceId: process.env.DEVICE_ID || '',
  apiKey: process.env.API_KEY || '',
  updateInterval: parseInt(process.env.UPDATE_INTERVAL || '3000'),
  simulateErrors: process.env.SIMULATE_ERRORS === 'true',
};

// Validate configuration
if (!config.userId || !config.deviceId || !config.apiKey) {
  console.error(chalk.red('❌ Missing configuration!'));
  console.log(chalk.yellow('\nPlease set the following in .env file:'));
  console.log('  USER_ID=your_user_id');
  console.log('  DEVICE_ID=your_device_id');
  console.log('  API_KEY=fbx_your_api_key');
  console.log(chalk.gray('\nYou can find these in FactoryBox Dashboard after creating a device.'));
  process.exit(1);
}

// MQTT Topic
const topic = `factorybox/${config.userId}/${config.deviceId}/data`;

// Connect to MQTT broker
console.log(chalk.blue('🔌 Connecting to MQTT broker...'));
console.log(chalk.gray(`   Broker: ${config.mqttBroker}`));
console.log(chalk.gray(`   Topic: ${topic}`));

const client = mqtt.connect(config.mqttBroker, {
  clientId: `factorybox-simulator-${config.deviceId}`,
  clean: true,
  reconnectPeriod: 1000,
});

// Sensor simulation state
let baseTemperature = 25.0;
let baseHumidity = 60.0;
let basePressure = 1013.25;
let messageCount = 0;

// Generate realistic sensor values with smooth variations
function generateSensorData() {
  // Add smooth random walk with drift
  baseTemperature += (Math.random() - 0.5) * 0.5;
  baseHumidity += (Math.random() - 0.5) * 1.0;
  basePressure += (Math.random() - 0.5) * 0.1;

  // Keep within realistic bounds
  baseTemperature = Math.max(15, Math.min(35, baseTemperature));
  baseHumidity = Math.max(30, Math.min(90, baseHumidity));
  basePressure = Math.max(980, Math.min(1040, basePressure));

  // Simulate occasional errors (5% chance if enabled)
  if (config.simulateErrors && Math.random() < 0.05) {
    return {
      api_key: config.apiKey,
      sensors: [
        { type: 'temperature', value: null, unit: '°C' },
        { type: 'humidity', value: null, unit: '%' },
        { type: 'error', value: 1, unit: 'count' }
      ],
      error: 'Sensor read timeout'
    };
  }

  // Calculate derived values
  const altitude = 44330 * (1 - Math.pow(basePressure / 1013.25, 1 / 5.255));
  const dewPoint = baseTemperature - ((100 - baseHumidity) / 5);
  const heatIndex = baseTemperature + 0.5 * (baseHumidity / 100) * (baseTemperature - 14);

  return {
    api_key: config.apiKey,
    sensors: [
      { type: 'temperature', value: parseFloat(baseTemperature.toFixed(2)), unit: '°C' },
      { type: 'humidity', value: parseFloat(baseHumidity.toFixed(1)), unit: '%' },
      { type: 'pressure', value: parseFloat(basePressure.toFixed(2)), unit: 'hPa' },
      { type: 'altitude', value: parseFloat(altitude.toFixed(1)), unit: 'm' },
      { type: 'dewpoint', value: parseFloat(dewPoint.toFixed(1)), unit: '°C' },
      { type: 'heatindex', value: parseFloat(heatIndex.toFixed(1)), unit: '°C' },
    ]
  };
}

// Display sensor values in console
function displaySensorData(data) {
  console.log(chalk.gray('─'.repeat(60)));
  console.log(chalk.cyan(`📊 Message #${messageCount}`));
  console.log(chalk.gray(`   Time: ${new Date().toLocaleTimeString()}`));
  
  if (data.error) {
    console.log(chalk.red(`   ⚠️  Error: ${data.error}`));
  } else {
    data.sensors.forEach(sensor => {
      const value = sensor.value !== null ? sensor.value : 'N/A';
      const color = sensor.type === 'error' ? chalk.red : chalk.green;
      console.log(color(`   ${sensor.type.padEnd(12)} : ${value} ${sensor.unit}`));
    });
  }
}

// MQTT event handlers
client.on('connect', () => {
  console.log(chalk.green('✅ Connected to MQTT broker'));
  console.log(chalk.yellow(`🚀 Starting device simulation (${config.updateInterval}ms interval)...\n`));

  // Send data periodically
  setInterval(() => {
    const sensorData = generateSensorData();
    const payload = JSON.stringify(sensorData);

    client.publish(topic, payload, { qos: 1 }, (err) => {
      if (err) {
        console.error(chalk.red('❌ Publish failed:'), err.message);
      } else {
        messageCount++;
        displaySensorData(sensorData);
      }
    });
  }, config.updateInterval);

  // Send initial message immediately
  const initialData = generateSensorData();
  client.publish(topic, JSON.stringify(initialData), { qos: 1 });
  messageCount++;
  displaySensorData(initialData);
});

client.on('error', (err) => {
  console.error(chalk.red('❌ MQTT Error:'), err.message);
});

client.on('reconnect', () => {
  console.log(chalk.yellow('🔄 Reconnecting to MQTT broker...'));
});

client.on('close', () => {
  console.log(chalk.yellow('⚠️  Connection closed'));
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n🛑 Shutting down simulator...'));
  client.end(() => {
    console.log(chalk.green('✅ Disconnected'));
    console.log(chalk.cyan(`📈 Total messages sent: ${messageCount}`));
    process.exit(0);
  });
});

// Handle uncaught errors
process.on('uncaughtException', (err) => {
  console.error(chalk.red('💥 Uncaught Exception:'), err);
  process.exit(1);
});

console.log(chalk.blue('\n╔════════════════════════════════════════════════╗'));
console.log(chalk.blue('║     FactoryBox Device Simulator v1.0          ║'));
console.log(chalk.blue('╚════════════════════════════════════════════════╝\n'));
