import { Request, Response, NextFunction } from 'express'
import { env } from '../config/env'
import { AuthRequest } from '../types'
import { sendSuccess } from '../utils/response'

export async function getMqttConfig(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!

    // Parse MQTT broker URL to get host and port
    const mqttUrl = new URL(env.MQTT_BROKER_URL)
    const mqttHost = mqttUrl.hostname
    const mqttPort = mqttUrl.port ? parseInt(mqttUrl.port) : 1883

    const mqttConfig = {
      broker: {
        host: mqttHost,
        port: mqttPort,
        protocol: 'mqtt',
      },
      auth: {
        username: env.MQTT_USERNAME || '',
        password: env.MQTT_PASSWORD ? '********' : '', // Don't expose actual password
        requiresAuth: !!(env.MQTT_USERNAME && env.MQTT_PASSWORD),
      },
      topics: {
        data: `${env.MQTT_TOPIC_PREFIX}/${userId}/{deviceId}/data`,
        status: `${env.MQTT_TOPIC_PREFIX}/${userId}/{deviceId}/status`,
        command: `${env.MQTT_TOPIC_PREFIX}/${userId}/{deviceId}/command`,
      },
      qos: {
        recommended: 1,
        options: [0, 1, 2],
      },
      examples: {
        publishData: {
          topic: `${env.MQTT_TOPIC_PREFIX}/${userId}/ESP32_001/data`,
          payload: {
            api_key: 'fbx_your_device_api_key_here',
            timestamp: new Date().toISOString(),
            sensors: [
              {
                type: 'temperature',
                value: 25.5,
                unit: '°C',
              },
              {
                type: 'humidity',
                value: 60.2,
                unit: '%',
              },
            ],
          },
        },
        publishStatus: {
          topic: `${env.MQTT_TOPIC_PREFIX}/${userId}/ESP32_001/status`,
          payload: {
            status: 'online',
            uptime: 3600,
            ip: '192.168.1.100',
          },
        },
      },
      arduinoCode: `
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// MQTT Broker settings
const char* mqtt_server = "${mqttHost}";
const int mqtt_port = ${mqttPort};
${env.MQTT_USERNAME ? `const char* mqtt_user = "${env.MQTT_USERNAME}";\nconst char* mqtt_pass = "YOUR_MQTT_PASSWORD";` : '// No authentication required'}

// Device settings
const char* api_key = "YOUR_DEVICE_API_KEY"; // Get from FactoryBox dashboard
const char* device_id = "YOUR_DEVICE_ID";
const char* topic = "${env.MQTT_TOPIC_PREFIX}/${userId}/YOUR_DEVICE_ID/data";

// DHT Sensor
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);
  dht.begin();
  
  // Connect to WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi connected");
  
  // Setup MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void callback(char* topic, byte* payload, unsigned int length) {
  // Handle incoming messages (commands)
  Serial.print("Message received on ");
  Serial.println(topic);
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientId = "ESP32_" + String(device_id);
    
    ${env.MQTT_USERNAME ? 'if (client.connect(clientId.c_str(), mqtt_user, mqtt_pass)) {' : 'if (client.connect(clientId.c_str())) {'}
      Serial.println("connected");
      // Subscribe to command topic
      String cmdTopic = "${env.MQTT_TOPIC_PREFIX}/${userId}/" + String(device_id) + "/command";
      client.subscribe(cmdTopic.c_str());
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void sendSensorData() {
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  
  if (isnan(temp) || isnan(hum)) {
    Serial.println("Failed to read from DHT sensor!");
    return;
  }
  
  // Create JSON payload
  StaticJsonDocument<512> doc;
  doc["api_key"] = api_key;
  doc["timestamp"] = millis(); // Use NTP for real timestamp
  
  JsonArray sensors = doc.createNestedArray("sensors");
  
  JsonObject tempSensor = sensors.createNestedObject();
  tempSensor["type"] = "temperature";
  tempSensor["value"] = temp;
  tempSensor["unit"] = "°C";
  
  JsonObject humSensor = sensors.createNestedObject();
  humSensor["type"] = "humidity";
  humSensor["value"] = hum;
  humSensor["unit"] = "%";
  
  // Serialize and publish
  char buffer[512];
  serializeJson(doc, buffer);
  
  if (client.publish(topic, buffer, true)) {
    Serial.println("Data published successfully");
  } else {
    Serial.println("Failed to publish data");
  }
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();
  
  // Send data every 10 seconds
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 10000) {
    sendSensorData();
    lastSend = millis();
  }
}
`.trim(),
    }

    sendSuccess(res, mqttConfig, 'MQTT configuration retrieved')
  } catch (error) {
    next(error)
  }
}

export async function getHttpApiConfig(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = (req as AuthRequest).user!
    const apiBaseUrl = env.isProduction ? env.FRONTEND_URL.replace('5173', '3000') : `http://localhost:${env.PORT}`

    const apiConfig = {
      endpoint: `${apiBaseUrl}/api/devices/data`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      payload: {
        api_key: 'YOUR_DEVICE_API_KEY', // From device dashboard
        timestamp: new Date().toISOString(),
        sensors: [
          {
            type: 'temperature',
            value: 25.5,
            unit: '°C',
          },
        ],
      },
      curlExample: `curl -X POST ${apiBaseUrl}/api/devices/data \\
  -H "Content-Type: application/json" \\
  -d '{
    "api_key": "fbx_your_device_api_key",
    "timestamp": "${new Date().toISOString()}",
    "sensors": [
      {"type": "temperature", "value": 25.5, "unit": "°C"},
      {"type": "humidity", "value": 60.2, "unit": "%"}
    ]
  }'`,
      arduinoCode: `
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* serverUrl = "${apiBaseUrl}/api/devices/data";
const char* api_key = "YOUR_DEVICE_API_KEY";

#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

void setup() {
  Serial.begin(115200);
  dht.begin();
  
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi connected");
}

void sendSensorData() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");
    
    float temp = dht.readTemperature();
    float hum = dht.readHumidity();
    
    if (isnan(temp) || isnan(hum)) {
      Serial.println("Failed to read sensor!");
      return;
    }
    
    StaticJsonDocument<512> doc;
    doc["api_key"] = api_key;
    doc["timestamp"] = millis();
    
    JsonArray sensors = doc.createNestedArray("sensors");
    
    JsonObject tempSensor = sensors.createNestedObject();
    tempSensor["type"] = "temperature";
    tempSensor["value"] = temp;
    tempSensor["unit"] = "°C";
    
    JsonObject humSensor = sensors.createNestedObject();
    humSensor["type"] = "humidity";
    humSensor["value"] = hum;
    humSensor["unit"] = "%";
    
    String payload;
    serializeJson(doc, payload);
    
    int httpCode = http.POST(payload);
    
    if (httpCode > 0) {
      Serial.printf("HTTP Response: %d\\n", httpCode);
      String response = http.getString();
      Serial.println(response);
    } else {
      Serial.printf("HTTP Error: %s\\n", http.errorToString(httpCode).c_str());
    }
    
    http.end();
  }
}

void loop() {
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 10000) {
    sendSensorData();
    lastSend = millis();
  }
}
`.trim(),
    }

    sendSuccess(res, apiConfig, 'HTTP API configuration retrieved')
  } catch (error) {
    next(error)
  }
}

export async function getSensorTypes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sensorTypes = [
      { type: 'temperature', unit: '°C', description: 'Temperature sensor (DHT, DS18B20, etc.)' },
      { type: 'humidity', unit: '%', description: 'Humidity sensor (DHT, BME280, etc.)' },
      { type: 'pressure', unit: 'hPa', description: 'Atmospheric pressure (BMP, BME280)' },
      { type: 'light', unit: 'lux', description: 'Light intensity (BH1750, LDR)' },
      { type: 'motion', unit: 'boolean', description: 'Motion detection (PIR sensor)' },
      { type: 'distance', unit: 'cm', description: 'Distance measurement (HC-SR04, VL53L0X)' },
      { type: 'sound', unit: 'dB', description: 'Sound level (sound sensor module)' },
      { type: 'gas', unit: 'ppm', description: 'Gas concentration (MQ series)' },
      { type: 'co2', unit: 'ppm', description: 'CO2 level (MH-Z19, CCS811)' },
      { type: 'pm25', unit: 'µg/m³', description: 'PM2.5 particles (PMS5003, SDS011)' },
      { type: 'pm10', unit: 'µg/m³', description: 'PM10 particles (PMS5003, SDS011)' },
      { type: 'voltage', unit: 'V', description: 'Voltage measurement' },
      { type: 'current', unit: 'A', description: 'Current measurement (INA219, ACS712)' },
      { type: 'power', unit: 'W', description: 'Power consumption (INA219, PZEM)' },
      { type: 'water_level', unit: 'cm', description: 'Water level sensor' },
      { type: 'soil_moisture', unit: '%', description: 'Soil moisture sensor' },
      { type: 'flame', unit: 'boolean', description: 'Flame detection sensor' },
      { type: 'smoke', unit: 'ppm', description: 'Smoke detection (MQ-2)' },
    ]

    sendSuccess(res, sensorTypes, 'Supported sensor types')
  } catch (error) {
    next(error)
  }
}
