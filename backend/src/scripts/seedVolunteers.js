import bcrypt from 'bcrypt'
import { connectDB } from '../config/db.js'
import { User } from '../models/User.js'
import { Volunteer } from '../models/Volunteer.js'
import mongoose from 'mongoose'

// Extra development volunteer accounts so pickup suggestions show a realistic
// shortlist. Override with SEED_USER_PASSWORD env var.
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD || 'DevOnly@12345'

const volunteers = [
  {
    name: 'Priya Nair',
    email: 'volunteer2@foodrescue.org',
    phone: '+91 90000 00004',
    address: 'Jayanagar, Bengaluru',
    vehicleType: 'bike',
    // ~2 km from typical donation pickup coords (79.67, 11.33)
    coordinates: [79.6900, 11.3400],
  },
  {
    name: 'Ravi Kumar',
    email: 'volunteer3@foodrescue.org',
    phone: '+91 90000 00005',
    address: 'Malleshwaram, Bengaluru',
    vehicleType: 'van',
    coordinates: [79.6600, 11.3200],
  },
  {
    name: 'Meena Iyer',
    email: 'volunteer4@foodrescue.org',
    phone: '+91 90000 00006',
    address: 'Basavanagudi, Bengaluru',
    vehicleType: 'bicycle',
    coordinates: [79.6800, 11.3100],
  },
]

const run = async () => {
  await connectDB()
  if (mongoose.connection.readyState !== 1) {
    console.error('Cannot seed: database not connected')
    process.exit(1)
  }

  const hashed = await bcrypt.hash(SEED_PASSWORD, 12)

  for (const v of volunteers) {
    const user = await User.findOneAndUpdate(
      { email: v.email },
      {
        name: v.name,
        email: v.email,
        phone: v.phone,
        address: v.address,
        role: 'volunteer',
        password: hashed,
        isActive: true,
        isVerified: true,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    )
    await Volunteer.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        vehicleType: v.vehicleType,
        availabilityStatus: 'available',
        currentLocation: { type: 'Point', coordinates: v.coordinates },
      },
      { upsert: true, returnDocument: 'after' },
    )
    console.log(`seeded volunteer: ${v.email} (${v.vehicleType})`)
  }

  console.log(`Done. All accounts use password: ${SEED_PASSWORD} (development only)`)
  await mongoose.disconnect()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
