# FactoryBox — IoT Device Monitoring Platform

A production-ready web platform for monitoring ESP32/ESP8266 devices in real-time. Central MQTT server, multi-user access, live WebSocket updates, and a clean dark/light themed dashboard.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vue 3 + Vite + TypeScript + Pinia + Vue Router |
| Styling | Tailwind CSS + CSS custom properties (dark/light + 5 accent colors) |
| Charts | Vue3-ApexCharts |
| Icons | Lucide Vue Next (monochrome SVG) |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL via Prisma ORM |
| MQTT | Mosquitto broker + mqtt.js |
| Real-time | Socket.io |
| Auth | JWT (access 15 min) + refresh token (30 days, httpOnly cookie) |
| Email | Nodemailer (SMTP) |

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop) (for PostgreSQL + Mosquitto)
- [Node.js](https://nodejs.org) v18+
- [pnpm](https://pnpm.io) or npm

---

## Quick Start

### 1. Clone & configure environment

```bash
cp .env.example .env
```

Edit `.env`:
- Set `DATABASE_URL` (already wired to Docker Compose default)
- Set `JWT_SECRET` and `JWT_REFRESH_SECRET` to random 64-char strings
- Configure `SMTP_*` variables for email

### 2. Start infrastructure (PostgreSQL + Mosquitto)

```bash
docker compose up -d
```

### 3. Backend setup

```bash
cd backend
npm install

# Run database migrations
npm run prisma:migrate

# Seed initial admin user (admin@factorybox.io / Admin1234!)
npm run prisma:seed

# Start development server
npm run dev
```

Backend runs at **http://localhost:2210**

### 4. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:2211**

---

## Project Structure

```
.
├── docker-compose.yml          # PostgreSQL + Mosquitto services
├── docker/
│   └── mosquitto/config/       # MQTT broker config
├── .env.example
├── simulator/                  # Device simulator for testing
│   ├── simulator.js            # Single device simulator
│   ├── multi-device-simulator.js  # Multiple devices
│   └── README.md               # Simulator documentation
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── seed.ts             # Admin user seed
│   └── src/
│       ├── config/             # Env + DB config
│       ├── controllers/        # Route handlers
│       ├── middleware/         # Auth, error, validation
│       ├── routes/             # Express routers
│       ├── services/           # MQTT, WebSocket, Email
│       ├── types/              # TypeScript types
│       ├── utils/              # JWT, crypto, response helpers
│       ├── validators/         # Zod schemas
│       ├── app.ts              # Express app setup
│       └── server.ts           # Bootstrap entry point
└── frontend/
    └── src/
        ├── api/                # Axios API clients
        ├── components/
        │   ├── charts/         # LineChart, GaugeChart
        │   ├── common/         # Button, Input, Card, Modal, Table …
        │   └── dashboard/      # DeviceCard, SensorValue, StatsCard
        ├── composables/        # useWebSocket, useToast
        ├── layouts/            # AuthLayout, DashboardLayout
        ├── pages/
        │   ├── auth/           # Login, Register, VerifyEmail …
        │   ├── dashboard/      # DashboardPage
        │   ├── devices/        # DevicesPage, AddDevicePage, DeviceDetailPage
        │   ├── history/        # HistoryPage
        │   ├── settings/       # SettingsPage
        │   └── admin/          # Dashboard, Users, Devices, Licenses
        ├── router/             # Vue Router with auth guards
        ├── stores/             # Pinia: auth, device, theme, notification
        └── types/              # TypeScript interfaces
```

---

## Device Simulator (for Testing)

FactoryBox includes a complete device simulator for testing without physical hardware.

### Quick start simulator

```bash
cd simulator
npm install
cp .env.example .env
# Edit .env with your USER_ID, DEVICE_ID, API_KEY from dashboard
npm start
```

**Two simulation modes:**
- `npm start` — Single device with 6 sensors (temperature, humidity, pressure, altitude, dewpoint, heatindex)
- `npm run start:multi` — 4 devices with different profiles (Weather Station, Greenhouse, Air Quality, Industrial)

See [simulator/README.md](simulator/README.md) for full documentation.

---

## ESP32 Integration

### 1. Register a device

Login to the dashboard → **Devices** → **Add Device**. After creation, copy:
- **API Key** (`fbx_...`)
- **MQTT Topic** (`factorybox/{userId}/{deviceId}/data`)

### 2. Firmware payload (JSON over MQTT)

Publish this JSON to your MQTT topic:

```json
{
  "api_key": "fbx_your_api_key_here",
  "sensors": [
    { "type": "temperature", "value": 25.5, "unit": "°C" },
    { "type": "humidity",    "value": 60.2, "unit": "%" },
    { "type": "smoke",       "value": 120,  "unit": "ppm" }
  ]
}
```

### 3. MQTT broker connection

Default (local Docker):
- Host: `localhost`
- Port: `1883`
- No authentication required in dev

For production set `MQTT_BROKER_URL` in `.env` and configure the broker accordingly.

---

## Default Credentials (after seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@factorybox.io` | `Admin1234!` |
| Demo user | `demo@factorybox.io` | `Demo1234!` |

---

## License Plans

| Plan | Device Limit | History |
|------|-------------|---------|
| Free | 5 | 7 days |
| Standard | 20 | 30 days |
| Professional | 100 | 90 days |
| Enterprise | Unlimited | 365 days |

Admins can modify user plans from **Admin → Licenses**.

---

## Production Build

```bash
# Backend
cd backend && npm run build

# Frontend
cd frontend && npm run build
# Output: frontend/dist/
```

Serve `frontend/dist/` with nginx or any static file server. Configure a reverse proxy to forward `/api` to the backend process.
