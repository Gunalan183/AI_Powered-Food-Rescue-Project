import { connectDB } from '../config/db.js'
import { FoodDonation } from '../models/FoodDonation.js'
import { DonationRequest } from '../models/DonationRequest.js'
import { User } from '../models/User.js'
import { NGO } from '../models/NGO.js'
import mongoose from 'mongoose'

// Development-only: seeds ~90 days of realistic donation history so the
// demand/surplus forecasting engine has enough records to train a real
// RandomForest model instead of the moving-average baseline.
// Tagged docs (description marker) are replaced on each run — safe to re-run.

const HISTORY_DAYS = 90
const MARKER = '[seed] historical donation for analytics'

const CATEGORIES = [
  { category: 'Cooked Food', names: ['Cooked Rice', 'Vegetable Biryyani', 'Dal & Rice', 'Pulao', 'Cooked Pasta', 'Sambar Rice'], veg: 'vegetarian' },
  { category: 'Vegetables', names: ['Surplus Vegetables', 'Tomatoes', 'Onions & Potatoes', 'Leafy Greens', 'Carrots & Beans'], veg: 'vegetarian' },
  { category: 'Fruits', names: ['Apple Crates', 'Banana Bunches', 'Seasonal Fruits', 'Citrus Crates'], veg: 'vegetarian' },
  { category: 'Bakery', names: ['Bread Loaves', 'Cakes & Pastries', 'Biscuits Carton', 'Bakery Assortment'], veg: 'vegetarian' },
  { category: 'Dairy', names: ['Milk Packets', 'Curd Tubs', 'Paneer Blocks', 'Butter & Cheese'], veg: 'vegetarian' },
  { category: 'Grains', names: ['Rice Bags', 'Wheat Flour', 'Lentils', 'Breakfast Cereals'], veg: 'vegetarian' },
  { category: 'Others', names: ['Packed Snacks', 'Beverage Crates', 'Cooking Oil', 'Mixed Groceries'], veg: 'vegetarian' },
]
const NON_VEG = { category: 'Cooked Food', names: ['Chicken Biryani', 'Mutton Curry', 'Egg Fried Rice', 'Fish Curry'], veg: 'non_vegetarian' }

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pick = (arr) => arr[rand(0, arr.length - 1)]
const pad = (n) => String(n).padStart(2, '0')

const run = async () => {
  await connectDB()
  if (mongoose.connection.readyState !== 1) {
    console.error('Cannot seed: database not connected')
    process.exit(1)
  }

  const donors = await User.find({ role: 'donor', isActive: true }).select('_id').lean()
  const ngos = await NGO.find({ verificationStatus: 'verified' }).select('_id').lean()
  if (!donors.length || !ngos.length) {
    console.error('Need at least one donor and one verified NGO — run seedUsers.js first')
    process.exit(1)
  }

  // Replace previously seeded history (idempotent re-runs).
  const old = await FoodDonation.find({ description: MARKER }).select('_id').lean()
  if (old.length) {
    const oldIds = old.map((d) => d._id)
    await DonationRequest.deleteMany({ donationId: { $in: oldIds } })
    await FoodDonation.deleteMany({ _id: { $in: oldIds } })
    console.log(`removed ${old.length} previously seeded donations`)
  }

  const donationDocs = []
  const requestDocs = []
  const now = Date.now()

  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo--) {
    // Weekday bias + occasional empty days for a realistic pattern.
    const dow = new Date(now - daysAgo * 86400000).getDay()
    const baseChance = dow === 0 || dow === 6 ? 0.45 : 0.8
    const count = Math.random() < baseChance ? rand(1, 3) : (Math.random() < 0.3 ? 1 : 0)

    for (let i = 0; i < count; i++) {
      const nonVeg = Math.random() < 0.2
      const cat = nonVeg ? NON_VEG : pick(CATEGORIES)
      const donationDay = new Date(now - daysAgo * 86400000)
      donationDay.setHours(rand(7, 20), rand(0, 59), 0, 0)

      const quantity = rand(2, 25)
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        donorId: pick(donors)._id,
        foodName: pick(cat.names),
        foodCategory: cat.category,
        quantity,
        unit: 'kg',
        foodType: cat.veg,
        preparationDate: donationDay,
        preparationTime: `${pad(rand(6, 11))}:${pick(['00', '15', '30', '45'])} ${rand(6, 11) < 12 ? 'AM' : 'PM'}`,
        storageCondition: pick(['Refrigerated', 'Dry storage', 'Cool box', 'Ambient temperature']),
        pickupAddress: pick(['Indiranagar, Bengaluru', 'Koramangala, Bengaluru', 'HSR Layout, Bengaluru', 'Jayanagar, Bengaluru', 'Whitefield, Bengaluru']),
        description: MARKER,
        freshnessScore: rand(45, 95),
        urgencyLevel: pick(['low', 'medium', 'high']),
        safeHandlingStatus: 'verified',
        status: 'completed',
        createdAt: donationDay,
        updatedAt: donationDay,
      }
      donationDocs.push(doc)

      // ~75% of donations get accepted by a verified NGO (drives demand series).
      if (Math.random() < 0.75) {
        const responded = new Date(donationDay.getTime() + rand(1, 20) * 3600000)
        requestDocs.push({
          _id: new mongoose.Types.ObjectId(),
          donationId: doc._id,
          ngoId: pick(ngos)._id,
          status: 'accepted',
          message: 'Accepted — pickup scheduled',
          initiatedBy: 'ngo',
          respondedAt: responded,
          createdAt: donationDay,
          updatedAt: responded,
        })
      }
    }
  }

  // Native inserts bypass mongoose timestamps so createdAt stays in the past.
  await FoodDonation.collection.insertMany(donationDocs)
  await DonationRequest.collection.insertMany(requestDocs)

  const span = await FoodDonation.aggregate([
    { $match: { description: MARKER } },
    { $group: { _id: null, min: { $min: '$createdAt' }, max: { $max: '$createdAt' }, n: { $sum: 1 } } },
  ])
  console.log(`seeded ${donationDocs.length} donations + ${requestDocs.length} accepted requests`)
  console.log(`history span: ${span[0]?.min?.toISOString?.().slice(0, 10)} → ${span[0]?.max?.toISOString?.().slice(0, 10)}`)
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
