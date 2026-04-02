# FactoryBox ESP32 Integration Protocol

## 📡 Overview

FactoryBox รองรับการส่งข้อมูลจาก ESP32 ผ่าน **2 วิธี**:
1. **MQTT Protocol** (แนะนำ) - Real-time, lightweight, สำหรับส่งข้อมูล sensor ต่อเนื่อง
2. **HTTP/REST API** - สำหรับส่งข้อมูลแบบ batch หรือจาก device ที่ไม่รองรับ MQTT

---

## 🔐 Authentication

### 1. รับ API Key
1. Login เข้าระบบที่ https://factorybox.io
2. ไปที่ **Devices** → **Add Device**
3. กรอกข้อมูล Device แล้วกด **Create**
4. ระบบจะแสดง **API Key** และ **MQTT Topic** → บันทึกไว้

**ตัวอย่าง API Key:**
```
fbx_abc123def456ghi789jkl012mno345
```

---

## 📨 Method 1: MQTT Protocol (Recommended)

### Connection Settings

```cpp
const char* mqtt_broker = "mqtt.factorybox.io";  // หรือ IP server ของคุณ
const int mqtt_port = 1883;
const char* mqtt_user = "";     // ไม่ต้องใส่ (anonymous)
const char* mqtt_password = ""; // ไม่ต้องใส่
```

### Topic Structure

```
factorybox/{userId}/{deviceId}/data    → ส่งข้อมูล sensor
factorybox/{userId}/{deviceId}/status  → ส่งสถานะ device
```

> **หมายเหตุ:** ไม่ต้องจำ userId/deviceId เพราะระบบจะให้ **Complete Topic** มาพร้อมกับ API Key

### Payload Format

#### 1. Sensor Data (Topic: `.../data`)

```json
{
  "api_key": "fbx_abc123def456ghi789jkl012mno345",
  "timestamp": "2026-03-31T10:30:00Z",
  "sensors": [
    {
      "type": "temperature",
      "value": 25.5,
      "unit": "°C"
    },
    {
      "type": "humidity",
      "value": 60.2,
      "unit": "%"
    },
    {
      "type": "smoke",
      "value": 120,
      "unit": "ppm"
    }
  ]
}
```

**Field Descriptions:**
- `api_key` (required): API Key ที่ได้จากระบบ
- `timestamp` (optional): เวลาที่วัดค่า (ISO 8601 format) - ถ้าไม่ส่งระบบจะใช้เวลาปัจจุบัน
- `sensors` (required): Array ของค่า sensor แต่ละตัว
  - `type` (required): ชนิดของ sensor (เช่น temperature, humidity, pressure, smoke, co2, motion)
  - `value` (required): ค่าที่วัดได้ (number)
  - `unit` (optional): หน่วย (เช่น °C, %, ppm, Pa)

#### 2. Device Status (Topic: `.../status`)

```json
{
  "api_key": "fbx_abc123def456ghi789jkl012mno345",
  "status": "ONLINE",
  "metadata": {
    "ip": "192.168.1.100",
    "rssi": -65,
    "uptime": 3600,
    "firmware": "1.0.2"
  }
}
```

**Status Values:**
- `ONLINE` - อุปกรณ์ทำงานปกติ
- `OFFLINE` - อุปกรณ์ออฟไลน์
- `ERROR` - มีข้อผิดพลาด
- `MAINTENANCE` - อยู่ระหว่างบำรุงรักษา

### ESP32 Example Code (Arduino)

```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// MQTT settings
const char* mqtt_broker = "YOUR_SERVER_IP";
const int mqtt_port = 1883;
const char* api_key = "fbx_abc123def456ghi789jkl012mno345";
const char* mqtt_topic = "factorybox/user123/device456/data";

// Sensor setup
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);
  
  // Connect WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
  
  // Setup MQTT
  client.setServer(mqtt_broker, mqtt_port);
  
  // Start sensor
  dht.begin();
}

void reconnectMQTT() {
  while (!client.connected()) {
    Serial.println("Connecting to MQTT...");
    String clientId = "ESP32_" + String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str())) {
      Serial.println("MQTT connected");
    } else {
      delay(5000);
    }
  }
}

void sendSensorData() {
  // Read sensors
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  
  if (isnan(temp) || isnan(hum)) {
    Serial.println("Failed to read sensor!");
    return;
  }
  
  // Create JSON
  StaticJsonDocument<512> doc;
  doc["api_key"] = api_key;
  
  JsonArray sensors = doc.createNestedArray("sensors");
  
  JsonObject temp_sensor = sensors.createNestedObject();
  temp_sensor["type"] = "temperature";
  temp_sensor["value"] = temp;
  temp_sensor["unit"] = "°C";
  
  JsonObject hum_sensor = sensors.createNestedObject();
  hum_sensor["type"] = "humidity";
  hum_sensor["value"] = hum;
  hum_sensor["unit"] = "%";
  
  // Serialize to string
  char buffer[512];
  serializeJson(doc, buffer);
  
  // Publish
  if (client.publish(mqtt_topic, buffer)) {
    Serial.println("Data sent: " + String(buffer));
  } else {
    Serial.println("Failed to send data");
  }
}

void loop() {
  if (!client.connected()) {
    reconnectMQTT();
  }
  client.loop();
  
  // Send data every 10 seconds
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 10000) {
    sendSensorData();
    lastSend = millis();
  }
}
```

### Library Requirements
```
PubSubClient by Nick O'Leary
ArduinoJson by Benoit Blanchon
DHT sensor library by Adafruit
```

---

## 🌐 Method 2: HTTP/REST API

### Base URL
```
https://factorybox.io/api
```

### Endpoint: POST /api/devices/data

**Headers:**
```
Content-Type: application/json
Authorization: Bearer {API_KEY}
```

**Request Body:**
```json
{
  "timestamp": "2026-03-31T10:30:00Z",
  "sensors": [
    {
      "type": "temperature",
      "value": 25.5,
      "unit": "°C"
    },
    {
      "type": "humidity",
      "value": 60.2,
      "unit": "%"
    }
  ]
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "message": "Data received",
  "data": {
    "deviceId": "device123",
    "recordsCreated": 2,
    "timestamp": "2026-03-31T10:30:00Z"
  }
}
```

**Response (Error - 401):**
```json
{
  "success": false,
  "error": "Invalid API key",
  "code": "UNAUTHORIZED"
}
```

### ESP32 Example Code (HTTP)

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* serverUrl = "http://YOUR_SERVER_IP:3000/api/devices/data";
const char* api_key = "fbx_abc123def456ghi789jkl012mno345";

#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
  dht.begin();
}

void sendDataHTTP() {
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  
  if (isnan(temp) || isnan(hum)) return;
  
  HTTPClient http;
  http.begin(serverUrl);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " + String(api_key));
  
  StaticJsonDocument<512> doc;
  JsonArray sensors = doc.createNestedArray("sensors");
  
  JsonObject temp_sensor = sensors.createNestedObject();
  temp_sensor["type"] = "temperature";
  temp_sensor["value"] = temp;
  temp_sensor["unit"] = "°C";
  
  JsonObject hum_sensor = sensors.createNestedObject();
  hum_sensor["type"] = "humidity";
  hum_sensor["value"] = hum;
  hum_sensor["unit"] = "%";
  
  String payload;
  serializeJson(doc, payload);
  
  int httpCode = http.POST(payload);
  
  if (httpCode == 200) {
    Serial.println("Data sent successfully");
    Serial.println(http.getString());
  } else {
    Serial.println("Error: " + String(httpCode));
  }
  
  http.end();
}

void loop() {
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 10000) {
    sendDataHTTP();
    lastSend = millis();
  }
}
```

---

## 📊 Supported Sensor Types

| Type | Description | Recommended Unit |
|------|-------------|------------------|
| `temperature` | อุณหภูมิ | °C, °F, K |
| `humidity` | ความชื้น | % |
| `pressure` | ความดันอากาศ | Pa, hPa, mmHg |
| `smoke` | ควัน/ฝุ่น | ppm, µg/m³ |
| `co2` | คาร์บอนไดออกไซด์ | ppm |
| `pm25` | ฝุ่น PM2.5 | µg/m³ |
| `pm10` | ฝุ่น PM10 | µg/m³ |
| `motion` | การเคลื่อนไหว | boolean (0/1) |
| `light` | แสง | lux, % |
| `sound` | เสียง | dB |
| `voltage` | แรงดันไฟฟ้า | V |
| `current` | กระแสไฟฟ้า | A, mA |
| `power` | กำลังไฟฟ้า | W, kW |
| `distance` | ระยะทาง | cm, m |
| `water_level` | ระดับน้ำ | cm, % |
| `soil_moisture` | ความชื้นดิน | % |
| `gas` | แก๊ส (ทั่วไป) | ppm |
| `flame` | เปลวไฟ | boolean (0/1) |

**หมายเหตุ:** คุณสามารถใช้ type อื่นๆ ได้ตามต้องการ ระบบจะจัดเก็บทุก type ที่ส่งมา

---

## ⚡ Best Practices

### 1. Frequency (ความถี่ในการส่งข้อมูล)
- **Normal monitoring**: ส่งทุก 10-30 วินาที
- **Critical monitoring**: ส่งทุก 1-5 วินาที
- **Low power mode**: ส่งทุก 1-5 นาที

### 2. Error Handling
```cpp
// MQTT reconnect with exponential backoff
int reconnectDelay = 1000;
void reconnectMQTT() {
  while (!client.connected()) {
    if (client.connect(clientId)) {
      reconnectDelay = 1000; // Reset delay
      break;
    } else {
      delay(reconnectDelay);
      reconnectDelay = min(reconnectDelay * 2, 60000); // Max 60s
    }
  }
}
```

### 3. Buffering (สำหรับ offline mode)
```cpp
#define MAX_BUFFER 50
String dataBuffer[MAX_BUFFER];
int bufferIndex = 0;

void bufferData(String jsonData) {
  if (bufferIndex < MAX_BUFFER) {
    dataBuffer[bufferIndex++] = jsonData;
  }
}

void flushBuffer() {
  for (int i = 0; i < bufferIndex; i++) {
    client.publish(mqtt_topic, dataBuffer[i].c_str());
    delay(100);
  }
  bufferIndex = 0;
}
```

### 4. QoS Levels (MQTT)
- **QoS 0** (At most once) - เร็วที่สุด, อาจสูญหาย - แนะนำสำหรับข้อมูลที่ส่งบ่อยมาก
- **QoS 1** (At least once) - รับประกันว่าส่งถึง, อาจซ้ำ - แนะนำทั่วไป
- **QoS 2** (Exactly once) - รับประกันไม่ซ้ำ, ช้าที่สุด - สำหรับข้อมูลสำคัญ

```cpp
// ตั้งค่า QoS
client.publish(mqtt_topic, buffer, 1); // QoS = 1
```

---

## 🔍 Testing & Debugging

### Test MQTT Connection (Mosquitto CLI)

```bash
# Subscribe to topic
mosquitto_sub -h mqtt.factorybox.io -t "factorybox/+/+/data" -v

# Publish test data
mosquitto_pub -h mqtt.factorybox.io -t "factorybox/user123/device456/data" -m '{"api_key":"fbx_test123","sensors":[{"type":"temperature","value":25.5,"unit":"°C"}]}'
```

### Test HTTP API (cURL)

```bash
curl -X POST http://localhost:3000/api/devices/data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer fbx_abc123def456ghi789jkl012mno345" \
  -d '{
    "sensors": [
      {"type": "temperature", "value": 25.5, "unit": "°C"},
      {"type": "humidity", "value": 60.2, "unit": "%"}
    ]
  }'
```

### Monitor Serial Output

```cpp
// เพิ่ม debug logs
Serial.println("WiFi RSSI: " + String(WiFi.RSSI()));
Serial.println("Free heap: " + String(ESP.getFreeHeap()));
Serial.println("Uptime: " + String(millis() / 1000) + "s");
```

---

## 🚨 Error Codes

| Code | Description | Solution |
|------|-------------|----------|
| `INVALID_API_KEY` | API Key ไม่ถูกต้อง | ตรวจสอบ API Key ใน dashboard |
| `DEVICE_NOT_FOUND` | ไม่พบ device | ตรวจสอบว่าสร้าง device แล้ว |
| `DEVICE_LIMIT_EXCEEDED` | เกินจำนวน device ที่อนุญาต | อัพเกรด license plan |
| `INVALID_PAYLOAD` | Format ข้อมูลไม่ถูกต้อง | ตรวจสอบ JSON format |
| `RATE_LIMIT` | ส่งข้อมูลเร็วเกินไป | ลดความถี่ในการส่ง |

---

## 📞 Support

- **Documentation**: https://docs.factorybox.io
- **Email**: support@factorybox.io
- **Discord**: https://discord.gg/factorybox

---

**Last Updated**: March 31, 2026  
**Version**: 1.0.0
