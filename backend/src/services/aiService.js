import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const AI_SERVICE_URL = env.aiServiceUrl
const REQUEST_TIMEOUT_MS = 15000

/**
 * Call the FastAPI AI service to assess a food image.
 * Accepts either a public image URL or raw image bytes (multipart).
 */
export const assessFoodImage = async ({ imageUrl = null, imageBuffer = null, filename = 'food.jpg' }) => {
  let response
  try {
    if (imageBuffer) {
      const form = new FormData()
      form.append('file', new Blob([imageBuffer]), filename)
      response = await fetch(`${AI_SERVICE_URL}/predict/food-condition`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
    } else if (imageUrl) {
      response = await fetch(`${AI_SERVICE_URL}/predict/food-condition/url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: imageUrl }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
    } else {
      throw new ApiError(400, 'imageUrl or imageBuffer is required')
    }
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError(502, `AI service unreachable: ${err.message}`)
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new ApiError(502, `AI service error (${response.status}): ${detail.slice(0, 200)}`)
  }
  return response.json()
}

export const aiHealth = async () => {
  try {
    const res = await fetch(`${AI_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(5000),
    })
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}
