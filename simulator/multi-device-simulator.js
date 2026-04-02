#!/usr/bin/env node

/**
 * FactoryBox Multi-Device Simulator
 * Simulates multiple IoT devices with different sensor configurations
 */

const mqtt = require('mqtt');
const chalk = require('chalk');
require('dotenv').config();

// Configuration
const MQTT_BROKER = process.env.MQTT_BROKER || 'mqtt://localhost:1883';
const USER_ID = process.env.USER_ID || '';

if (!USER_ID) {
  console.error(chalk.red('❌ USER_ID not set in .env file'));
  process.exit(1);
}

// Device profiles with different sensor types
const deviceProfiles = [
  {
    name: 'Weather Station',
    deviceId: 'sim-weather-001',
    apiKey: 'fbx_simulation_weather_key',
    sensors: ['temperature', 'humidity', 'pressure', 'altitude', 'light'],
    interval: 5000,
    color: chalk.cyan,
  },
  {
    name: 'Smart Greenhouse',
    deviceId: 'sim-greenhouse-001',
    apiKey: 'fbx_simulation_greenhouse_key',
    sensors: ['temperature', 'humidity', 'co2', 'soilmoisture', 'light'],
    interval: 3000,
    color: chalk.green,
  },
  {
    name: 'Air Quality Monitor',
    deviceId: 'sim-airquality-001',
    apiKey: 'fbx_simulation_airquality_key',
    sensors: ['temperature', 'humidity', 'pm25', 'pm10', 'co2', 'tvoc'],
    interval: 4000,
    color: chalk.yellow,
  },
  {
    name: 'Industrial Sensor',
    deviceId: 'sim-industrial-001',
    apiKey: 'fbx_simulation_industrial_key',
    sensors: ['temperature', 'pressure', 'vibration', 'noise', 'current'],
    interval: 2000,
    color: chalk.magenta,
  },
];

// Sensor value generators
const sensorGenerators = {
  temperature: () => ({
    value: parseFloat((15 + Math.random() * 20).toFixed(2)),
    unit: '°C'
  }),
  humidity: () => ({
    value: parseFloat((30 + Math.random() * 60).toFixed(1)),
    unit: '%'
  }),
  pressure: () => ({
    value: parseFloat((980 + Math.random() * 60).toFixed(2)),
    unit: 'hPa'
  }),
  altitude: () => ({
    value: parseFloat((50 + Math.random() * 200).toFixed(1)),
    unit: 'm'
  }),
  light: () => ({
    value: parseFloat((100 + Math.random() * 900).toFixed(0)),
    unit: 'lux'
  }),
  co2: () => ({
    value: parseFloat((400 + Math.random() * 600).toFixed(0)),
    unit: 'ppm'
  }),
  soilmoisture: () => ({
    value: parseFloat((20 + Math.random() * 60).toFixed(1)),
    unit: '%'
  }),
  pm25: () => ({
    value: parseFloat((5 + Math.random() * 50).toFixed(1)),
    unit: 'µg/m³'
  }),
  pm10: () => ({
    value: parseFloat((10 + Math.random() * 80).toFixed(1)),
    unit: 'µg/m³'
  }),
  tvoc: () => ({
    value: parseFloat((50 + Math.random() * 500).toFixed(0)),
    unit: 'ppb'
  }),
  vibration: () => ({
    value: parseFloat((0.1 + Math.random() * 2).toFixed(2)),
    unit: 'm/s²'
  }),
  noise: () => ({
    value: parseFloat((40 + Math.random() * 40).toFixed(1)),
    unit: 'dB'
  }),
  current: () => ({
    value: parseFloat((0.5 + Math.random() * 4.5).toFixed(2)),
    unit: 'A'
  }),
};

// Connect to MQTT
console.log(chalk.blue('\n╔════════════════════════════════════════════════╗'));
console.log(chalk.blue('║   FactoryBox Multi-Device Simulator v1.0      ║'));
console.log(chalk.blue('╚════════════════════════════════════════════════╝\n'));

console.log(chalk.blue('🔌 Connecting to MQTT broker...'));
console.log(chalk.gray(`   Broker: ${MQTT_BROKER}\n`));

const client = mqtt.connect(MQTT_BROKER, {
  clientId: `factorybox-multi-simulator-${Date.now()}`,
  clean: true,
  reconnectPeriod: 1000,
});

// Device simulation state
const deviceStates = new Map();

function generateSensorData(profile) {
  const sensors = profile.sensors.map(sensorType => {
    const generator = sensorGenerators[sensorType];
    if (!generator) {
      return { type: sensorType, value: 0, unit: '?' };
    }
    const { value, unit } = generator();
    return { type: sensorType, value, unit };
  });

  return {
    api_key: profile.apiKey,
    sensors
  };
}

function startDeviceSimulation(profile) {
  const topic = `factorybox/${USER_ID}/${profile.deviceId}/data`;
  let messageCount = 0;

  deviceStates.set(profile.deviceId, { messageCount: 0, lastUpdate: Date.now() });

  // Send data periodically
  const intervalId = setInterval(() => {
    const data = generateSensorData(profile);
    const payload = JSON.stringify(data);

    client.publish(topic, payload, { qos: 1 }, (err) => {
      if (!err) {
        messageCount++;
        const state = deviceStates.get(profile.deviceId);
        state.messageCount = messageCount;
        state.lastUpdate = Date.now();

        // Display compact status
        const timestamp = new Date().toLocaleTimeString();
        const sensorSummary = data.sensors.map(s => 
          `${s.type}:${s.value}${s.unit}`
        ).join(', ');
        
        console.log(
          profile.color(`[${timestamp}] ${profile.name.padEnd(20)} #${messageCount.toString().padStart(4)} │ ${sensorSummary}`)
        );
      }
    });
  }, profile.interval);

  // Send initial message
  const initialData = generateSensorData(profile);
  client.publish(topic, JSON.stringify(initialData), { qos: 1 });
  
  return intervalId;
}

// MQTT event handlers
const intervals = [];

client.on('connect', () => {
  console.log(chalk.green('✅ Connected to MQTT broker\n'));
  console.log(chalk.yellow('🚀 Starting device simulations...\n'));
  console.log(chalk.gray('─'.repeat(120)));
  
  deviceProfiles.forEach((profile, index) => {
    setTimeout(() => {
      console.log(profile.color(`📡 Starting: ${profile.name} (${profile.sensors.length} sensors, ${profile.interval}ms interval)`));
      const intervalId = startDeviceSimulation(profile);
      intervals.push(intervalId);
    }, index * 500); // Stagger startup
  });

  console.log(chalk.gray('─'.repeat(120)));
  console.log(chalk.cyan('\n📊 Live sensor data:\n'));
});

client.on('error', (err) => {
  console.error(chalk.red('❌ MQTT Error:'), err.message);
});

client.on('reconnect', () => {
  console.log(chalk.yellow('🔄 Reconnecting...'));
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n🛑 Shutting down all simulators...'));
  
  intervals.forEach(id => clearInterval(id));
  
  client.end(() => {
    console.log(chalk.green('✅ Disconnected'));
    console.log(chalk.cyan('\n📈 Summary:'));
    deviceStates.forEach((state, deviceId) => {
      const profile = deviceProfiles.find(p => p.deviceId === deviceId);
      console.log(profile.color(`   ${profile.name.padEnd(20)} : ${state.messageCount} messages`));
    });
    console.log('');
    process.exit(0);
  });
});

console.log(chalk.gray('\n💡 Press Ctrl+C to stop all simulators\n'));
