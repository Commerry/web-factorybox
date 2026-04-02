# FactoryBox Device Simulator

จำลอง IoT devices (ESP32/ESP8266) ส่งข้อมูล sensor ผ่าน MQTT เข้าสู่ระบบ FactoryBox

---

## 🚀 Quick Start

### 1. ติดตั้ง dependencies

```bash
cd simulator
npm install
```

### 2. ตั้งค่า environment

```bash
cp .env.example .env
```

แก้ไขไฟล์ `.env`:

```env
# MQTT Broker
MQTT_BROKER=mqtt://localhost:1883

# Device Info (จาก Dashboard)
USER_ID=cmnd15ks600001432m8iy3iow
DEVICE_ID=cm12345678
API_KEY=fbx_d141c64cd494efaa0249f81203005c2becc9448fa9e04a0640b6f8fd2166664a

# Settings
UPDATE_INTERVAL=3000
SIMULATE_ERRORS=false
```

#### 📝 วิธีหา USER_ID, DEVICE_ID, API_KEY:

1. Login เข้า FactoryBox Dashboard
2. ไปที่ **Devices** → **Add Device**
3. สร้าง device ใหม่
4. คัดลอก:
   - **User ID**: จาก URL หรือ Profile
   - **Device ID**: จากหน้ารายละเอียดอุปกรณ์
   - **API Key**: แสดงตอนสร้าง device (เก็บไว้ดี!)

---

## 📊 Single Device Simulator

จำลอง 1 อุปกรณ์ที่ส่งค่า 6 sensors:

```bash
npm start
```

**Sensors ที่จำลอง:**
- 🌡️ Temperature (15-35°C)
- 💧 Humidity (30-90%)
- 🎚️ Pressure (980-1040 hPa)
- ⛰️ Altitude (calculated)
- 🌫️ Dew Point (calculated)
- 🔥 Heat Index (calculated)

**Output:**
```
✅ Connected to MQTT broker
🚀 Starting device simulation (3000ms interval)...

────────────────────────────────────────────────────────────
📊 Message #1
   Time: 14:25:33
   temperature  : 25.32 °C
   humidity     : 62.5 %
   pressure     : 1013.45 hPa
   altitude     : 108.2 m
   dewpoint     : 17.8 °C
   heatindex    : 26.1 °C
```

---

## 🏭 Multi-Device Simulator

จำลอง 4 อุปกรณ์พร้อมกันในโปรไฟล์ต่างกัน:

```bash
npm run start:multi
```

**Device Profiles:**

1. **Weather Station** 🌤️ (5s interval)
   - Temperature, Humidity, Pressure, Altitude, Light

2. **Smart Greenhouse** 🌱 (3s interval)
   - Temperature, Humidity, CO2, Soil Moisture, Light

3. **Air Quality Monitor** 🌫️ (4s interval)
   - Temperature, Humidity, PM2.5, PM10, CO2, TVOC

4. **Industrial Sensor** ⚙️ (2s interval)
   - Temperature, Pressure, Vibration, Noise, Current

**Output:**
```
✅ Connected to MQTT broker
🚀 Starting device simulations...

📡 Starting: Weather Station (5 sensors, 5000ms interval)
📡 Starting: Smart Greenhouse (5 sensors, 3000ms interval)
📡 Starting: Air Quality Monitor (6 sensors, 4000ms interval)
📡 Starting: Industrial Sensor (5 sensors, 2000ms interval)

📊 Live sensor data:

[14:30:12] Weather Station      #   1 │ temperature:24.5°C, humidity:65.2%, ...
[14:30:13] Smart Greenhouse     #   1 │ temperature:26.1°C, humidity:70.5%, ...
[14:30:14] Air Quality Monitor  #   1 │ temperature:23.8°C, pm25:12.3µg/m³, ...
[14:30:15] Industrial Sensor    #   1 │ temperature:28.5°C, vibration:0.52m/s², ...
```

---

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MQTT_BROKER` | MQTT broker URL | `mqtt://localhost:1883` |
| `USER_ID` | Your FactoryBox user ID | Required |
| `DEVICE_ID` | Device ID from dashboard | Required (single mode) |
| `API_KEY` | Device API key | Required (single mode) |
| `UPDATE_INTERVAL` | Milliseconds between updates | `3000` |
| `SIMULATE_ERRORS` | Simulate occasional errors | `false` |

### Sensor Value Ranges

| Sensor | Range | Unit | Notes |
|--------|-------|------|-------|
| Temperature | 15-35 | °C | Smooth random walk |
| Humidity | 30-90 | % | Relative humidity |
| Pressure | 980-1040 | hPa | Sea-level adjusted |
| CO2 | 400-1000 | ppm | Indoor air quality |
| PM2.5 | 5-55 | µg/m³ | Particulate matter |
| Light | 100-1000 | lux | Ambient light |
| Vibration | 0.1-2.0 | m/s² | Acceleration |

---

## 🧪 Testing Scenarios

### Scenario 1: Normal Operation
```bash
# Default settings
UPDATE_INTERVAL=3000
SIMULATE_ERRORS=false
npm start
```

### Scenario 2: High Frequency
```bash
# Faster updates (1 second)
UPDATE_INTERVAL=1000
npm start
```

### Scenario 3: With Random Errors
```bash
# Enable 5% error rate
SIMULATE_ERRORS=true
npm start
```

### Scenario 4: Stress Test
```bash
# Multiple devices at high speed
npm run start:multi
```

---

## 📡 MQTT Message Format

The simulator publishes JSON payloads to:

**Topic**: `factorybox/{userId}/{deviceId}/data`

**Payload**:
```json
{
  "api_key": "fbx_your_api_key_here",
  "sensors": [
    { "type": "temperature", "value": 25.5, "unit": "°C" },
    { "type": "humidity", "value": 60.2, "unit": "%" },
    { "type": "pressure", "value": 1013.25, "unit": "hPa" }
  ]
}
```

**Error Payload** (when SIMULATE_ERRORS=true):
```json
{
  "api_key": "fbx_your_api_key_here",
  "sensors": [
    { "type": "temperature", "value": null, "unit": "°C" },
    { "type": "error", "value": 1, "unit": "count" }
  ],
  "error": "Sensor read timeout"
}
```

---

## 🐛 Troubleshooting

### Cannot connect to MQTT broker

```bash
# ตรวจสอบว่า Docker containers รันอยู่
docker ps

# ถ้ายังไม่มี ให้ start
cd ..
docker compose up -d
```

### Device not showing in dashboard

1. ตรวจสอบ `USER_ID` ตรงกับ account ที่ login
2. ตรวจสอบ `DEVICE_ID` สร้างใน dashboard แล้ว
3. ตรวจสอบ `API_KEY` ถูกต้อง (ตรงกับ device)
4. ดู backend logs: มี error หรือไม่

### No data updating

1. ตรวจสอบ MQTT topic ถูกต้อง
2. ตรวจสอบ backend service รันอยู่
3. ตรวจสอบ WebSocket connection ใน browser console
4. Refresh dashboard page

---

## 🎯 Use Cases

### Development
```bash
# ใช้ single device เพื่อทดสอบ UI
npm start
```

### Testing
```bash
# ใช้ multi-device เพื่อทดสอบ performance
npm run start:multi
```

### Demo
```bash
# เปิดพร้อม dashboard เพื่อ present
npm run start:multi &
cd ../frontend && npm run dev
```

---

## 🔧 Customization

### Add Custom Sensor Type

แก้ไข `simulator.js`:

```javascript
function generateSensorData() {
  return {
    api_key: config.apiKey,
    sensors: [
      // ... existing sensors ...
      { 
        type: 'custom_sensor', 
        value: yourCustomValue, 
        unit: 'unit' 
      },
    ]
  };
}
```

### Add New Device Profile

แก้ไข `multi-device-simulator.js`:

```javascript
const deviceProfiles = [
  // ... existing profiles ...
  {
    name: 'Your Custom Device',
    deviceId: 'sim-custom-001',
    apiKey: 'fbx_simulation_custom_key',
    sensors: ['sensor1', 'sensor2'],
    interval: 3000,
    color: chalk.blue,
  },
];
```

---

## 📚 Learn More

- [FactoryBox Documentation](../README.md)
- [MQTT Protocol](https://mqtt.org/)
- [ESP32 Integration Guide](../docs/esp32-integration.md)

---

## 🤝 Support

หากพบปัญหา:
1. ตรวจสอบ logs ใน console
2. ตรวจสอบ MQTT broker logs: `docker logs factorybox-mosquitto`
3. ตรวจสอบ backend logs
4. เปิด issue ใน repository

---

**Happy simulating! 🚀**
