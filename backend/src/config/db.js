import mongoose from 'mongoose'
import { env } from './env.js'

export const connectDB = async () => {
  if (!env.mongoUri) {
    console.warn('MONGO_URI not set — database features disabled')
    return null
  }
  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    })
    console.log(`MongoDB connected: ${conn.connection.host}`)
    return conn
  } catch (error) {
    console.error('MongoDB connection failed:', error.message)
    return null
  }
}

export const getDbStatus = () => ({
  state: mongoose.connection.readyState,
  states: { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' },
})
