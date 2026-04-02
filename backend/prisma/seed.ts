import { PrismaClient, Role, LicensePlan } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin1234!', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@factorybox.io' },
    update: {},
    create: {
      email: 'admin@factorybox.io',
      password: adminPassword,
      name: 'System Admin',
      role: Role.ADMIN,
      isVerified: true,
      license: {
        create: {
          plan: LicensePlan.ENTERPRISE,
          deviceLimit: 9999,
          historyDays: 365,
        },
      },
    },
  })

  // Create demo user
  const demoPassword = await bcrypt.hash('Demo1234!', 12)
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@factorybox.io' },
    update: {},
    create: {
      email: 'demo@factorybox.io',
      password: demoPassword,
      name: 'Demo User',
      role: Role.USER,
      isVerified: true,
      license: {
        create: {
          plan: LicensePlan.STANDARD,
          deviceLimit: 5,
          historyDays: 30,
        },
      },
    },
  })

  // Create demo devices for demo user
  const demoDevices = await Promise.all([
    prisma.device.create({
      data: {
        userId: demoUser.id,
        name: 'Temperature Monitor 1',
        deviceId: 'demo_device_temp_001',
        type: 'temperature',
        description: 'Demo temperature monitoring device',
        location: 'Zone A - Production Line 1',
        apiKey: 'demo_api_key_001',
        mqttTopic: `factorybox/${demoUser.id}/demo_device_temp_001`,
        isActive: true,
      },
    }),
    prisma.device.create({
      data: {
        userId: demoUser.id,
        name: 'Environmental Sensor',
        deviceId: 'demo_device_env_002',
        type: 'environmental',
        description: 'Multi-sensor environmental monitoring',
        location: 'Zone B - Storage',
        apiKey: 'demo_api_key_002',
        mqttTopic: `factorybox/${demoUser.id}/demo_device_env_002`,
        isActive: true,
      },
    }),
  ])

  console.log('✅ Admin user created:', admin.email)
  console.log('✅ Demo user created:', demoUser.email)
  console.log('   Demo user ID:', demoUser.id)
  console.log(`✅ Created ${demoDevices.length} demo devices for demo user`)
  console.log('\n📝 To update demo simulator with correct user ID:')
  console.log(`   1. Edit simulator/demo-simulator.js`)
  console.log(`   2. Replace 'DEMO_USER_ID' with: ${demoUser.id}`)
  console.log('   3. Run: node simulator/demo-simulator.js\n')
  console.log('✅ Seeding complete!')
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
