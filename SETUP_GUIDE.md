# Setup Instructions After Port and Permission Changes

## Changes Made

### 1. Port Configuration
- **Backend**: Changed from 3000 → **2210**
- **Frontend**: Changed from 5173 → **2211**
- Updated files:
  - backend/.env
  - frontend/vite.config.ts
  - README.md

### 2. User Permissions
- ✅ **INTEGRATION menu removed** from regular users
- ✅ **Self-registration disabled** - only admins can create users
- ✅ **Login page updated** - shows "Contact administrator" instead of registration link

### 3. Demo User Devices
- ✅ **2 demo devices** created in seed script for demo user
- ✅ **Demo simulator** created to send real-time sensor data

## Step-by-Step Setup

### Step 1: Reset Database and Create Demo Devices

```powershell
cd backend
npm run db:push
npm run seed
```

**Important**: Copy the `Demo user ID` from the seed output. You'll need it for Step 3.

Example output:
```
✅ Demo user created: demo@factorybox.io
   Demo user ID: cmnabcd1234567890xyz   ← COPY THIS
✅ Created 2 demo devices for demo user
```

### Step 2: Start Backend on Port 2210

```powershell
# In backend folder
npm run dev
```

Backend should start at: **http://localhost:2210**

### Step 3: Start Frontend on Port 2211

```powershell
# In frontend folder (new terminal)
npm run dev
```

Frontend should start at: **http://localhost:2211**

### Step 4: Update Demo Simulator with Demo User ID

Edit `simulator/demo-simulator.js`:

Find these lines (around line 7-8):
```javascript
topic: 'factorybox/DEMO_USER_ID/demo_device_temp_001',
```

Replace `DEMO_USER_ID` with the actual demo user ID from Step 1:
```javascript
topic: 'factorybox/cmnabcd1234567890xyz/demo_device_temp_001',
```

Do this for BOTH devices in the file.

### Step 5: Start Demo Simulator

```powershell
# In simulator folder (new terminal)
node demo-simulator.js
```

You should see:
```
✅ Connected to MQTT broker
📡 Demo Device Simulator Started
🔧 Device: Temperature Monitor 1
   ID: demo_device_temp_001
   Sensors: 3
```

### Step 6: Test the Application

1. Open browser: **http://localhost:2211**

2. **Login as Admin** (to verify admin features):
   - Email: `admin@factorybox.io`
   - Password: `Admin1234!`
   - Should see: ADMIN menu, USER menu, API Management

3. **Logout and Login as Demo User**:
   - Email: `demo@factorybox.io`
   - Password: `Demo1234!`
   - Should see: **Only 4 menu items** (Dashboard, Devices, History, Settings)
   - Should see: **2 devices** with live sensor data
   - Should see: **No registration link** on login page

## Verification Checklist

- [ ] Backend running on port **2210**
- [ ] Frontend running on port **2211**
- [ ] Demo user sees **no INTEGRATION menu**
- [ ] Login page has **no registration link**
- [ ] Demo user dashboard shows **2 devices**
- [ ] Device cards show **live sensor values** (updating every 3 seconds)
- [ ] Can click device to see **detailed charts**
- [ ] Admin user sees **full menu** with admin features

## Troubleshooting

### No devices showing for demo user
- Make sure you ran `npm run seed` to create demo devices
- Check that demo-simulator.js has the correct demo user ID
- Verify demo simulator is running (check terminal output)

### Port already in use
```powershell
# Windows - Find and kill process on port
netstat -ano | findstr :2210
taskkill /PID <PID> /F
```

### MQTT connection issues
- Make sure Docker/MQTT broker is running on port 1883
- Check backend MQTT_BROKER in .env: `mqtt://localhost:1883`

## User Credentials

| User | Email | Password | Role | Devices |
|------|-------|----------|------|---------|
| Admin | admin@factorybox.io | Admin1234! | ADMIN | All admin devices |
| Demo User | demo@factorybox.io | Demo1234! | USER | 2 demo devices |

## Demo Devices

**Demo User's Devices:**
1. **Temperature Monitor 1**
   - Location: Zone A - Production Line 1
   - Sensors: Temperature, Humidity, Pressure

2. **Environmental Sensor**
   - Location: Zone B - Storage
   - Sensors: Temperature, Humidity, CO2, Light

## What's Different Now

### Before
- Frontend port: 5173
- Backend port: 3000
- Users could self-register
- Users saw INTEGRATION menu (API Keys, MQTT Settings)
- Demo user had no devices

### After
- Frontend port: **2211** ✅
- Backend port: **2210** ✅
- **Admin-only user creation** ✅
- **Role-based menu** (users see 4 items only) ✅
- **Demo user has 2 devices** with live data ✅

## Next Steps

If you need more demo devices or want to customize the simulation:
1. Edit `backend/prisma/seed.ts` to add more devices
2. Run `npm run seed` again
3. Update `simulator/demo-simulator.js` to simulate new devices
4. Restart demo simulator
