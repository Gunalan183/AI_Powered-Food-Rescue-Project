import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js'

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')
const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
}

// Returns { url, provider } — Cloudinary when configured, otherwise a local
// /uploads URL served statically by the Express app (development fallback).
export const saveImage = async (file) => {
  if (!file) return null

  if (isCloudinaryConfigured) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'food-rescue/donations', resource_type: 'image' },
        (err, res) => (err ? reject(err) : resolve(res)),
      )
      stream.end(file.buffer)
    })
    return { url: result.secure_url, provider: 'cloudinary' }
  }

  await mkdir(UPLOAD_DIR, { recursive: true })
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${EXT_BY_MIME[file.mimetype] ?? '.jpg'}`
  const { writeFile } = await import('node:fs/promises')
  await writeFile(path.join(UPLOAD_DIR, filename), file.buffer)
  return { url: `/uploads/${filename}`, provider: 'local' }
}
