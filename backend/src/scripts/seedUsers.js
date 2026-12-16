import bcrypt from 'bcrypt'
import { connectDB } from '../config/db.js'
import { User } from '../models/User.js'
import { NGO } from '../models/NGO.js'
import { Volunteer } from '../models/Volunteer.js'
import mongoose from 'mongoose'

// Development-only seed accounts. Override with SEED_USER_PASSWORD env var.
// Never use these credentials in production.
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD || 'DevOnly@12345'

const accounts = [
  {
    name: 'Rahul Sharma',
    email: 'donor@foodrescue.org',
    role: 'donor',
    phone: '+91 98765 43210',
    address: 'Indiranagar, Bengaluru',
  },
  {
    name: 'Hope Foundation',
    email: 'ngo@foodrescue.org',
    role: 'ngo',
    phone: '+91 90000 00001',
    address: 'Koramangala, Bengaluru',
  },
  {
    name: 'Aman Kulkarni',
    email: 'volunteer@foodrescue.org',
    role: 'volunteer',
    phone: '+91 90000 00002',
    address: 'HSR Layout, Bengaluru',
  },
  {
    name: 'System Admin',
    email: 'admin@foodrescue.org',
    role: 'admin',
    phone: '+91 90000 00003',
    address: 'Bengaluru',
  },
]

const run = async () => {
  await connectDB()
  if (mongoose.connection.readyState !== 1) {
    console.error('Cannot seed: database not connected')
    process.exit(1)
  }

  const hashed = await bcrypt.hash(SEED_PASSWORD, 12)

  for (const account of accounts) {
    const user = await User.findOneAndUpdate(
      { email: account.email },
      { ...account, password: hashed, isActive: true, isVerified: true },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    )
    console.log(`seeded ${account.role}: ${account.email}`)

    if (account.role === 'ngo') {
      await NGO.findOneAndUpdate(
        { userId: user._id },
        {
          userId: user._id,
          organizationName: account.name,
          registrationNumber: 'NGO/KA/2024/0001',
          address: account.address,
          serviceRadius: 10,
          foodRequirements: ['vegetarian', 'cooked food'],
          receivingCapacity: 120,
          verificationStatus: 'verified',
          availabilityStatus: 'available',
        },
        { upsert: true, returnDocument: 'after' },
      )
    }

    if (account.role === 'volunteer') {
      await Volunteer.findOneAndUpdate(
        { userId: user._id },
        { userId: user._id, vehicleType: 'bike', availabilityStatus: 'available' },
        { upsert: true, returnDocument: 'after' },
      )
    }
  }

  console.log(`Done. All accounts use password: ${SEED_PASSWORD} (development only)`)
  await mongoose.disconnect()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
