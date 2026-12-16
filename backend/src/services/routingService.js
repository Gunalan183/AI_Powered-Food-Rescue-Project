import { env } from '../config/env.js'
import { haversineKm } from '../utils/geo.js'
import { extractPlaceFromUrl, isGoogleMapsUrl } from '../utils/mapsLink.js'

const TIMEOUT_MS = 8000
const LINK_TIMEOUT_MS = 6000

const fetchJson = async (url) => {
  const ctrl = AbortSignal.timeout(TIMEOUT_MS)
  const res = await fetch(url, { signal: ctrl })
  if (!res.ok) throw new Error(`OSRM ${res.status}`)
  return res.json()
}

const coordStr = (c) => `${c[0]},${c[1]}` // GeoJSON [lng, lat]

/**
 * Road route between two [lng, lat] points via OSRM.
 * Falls back to straight-line Haversine when OSRM is unavailable — the
 * response always flags which mode produced the numbers.
 */
export const getRoute = async (from, to) => {
  const straightLineKm = haversineKm(from[0], from[1], to[0], to[1])
  try {
    const data = await fetchJson(
      `${env.osrmBaseUrl}/route/v1/driving/${coordStr(from)};${coordStr(to)}?overview=full&geometries=geojson`,
    )
    const r = data?.routes?.[0]
    if (!r) throw new Error('OSRM returned no route')
    return {
      source: 'osrm',
      roadDistanceKm: Math.round((r.distance / 1000) * 100) / 100,
      durationMin: Math.round(r.duration / 60),
      coordinates: r.geometry?.coordinates ?? [],
      straightLineKm: Math.round(straightLineKm * 100) / 100,
    }
  } catch {
    return {
      source: 'fallback',
      roadDistanceKm: null,
      durationMin: null,
      coordinates: [],
      straightLineKm: Math.round(straightLineKm * 100) / 100,
    }
  }
}

/**
 * Resolve a Google Maps share link (e.g. https://maps.app.goo.gl/xxx) to a
 * destination string Google Maps directions understands. Follows redirects
 * server-side to bypass browser CORS restrictions.
 */
export const resolveMapsLink = async (input) => {
  const raw = String(input ?? '').trim()
  if (!raw) throw new Error('empty input')

  // Already parseable (full URL with coords/place, coords, or plain text)?
  const direct = extractPlaceFromUrl(raw)
  const looksLikeUrl = /^https?:\/\//i.test(raw)
  if (!looksLikeUrl || !isGoogleMapsUrl(raw) || /!3d-?\d/.test(raw) || raw.includes('?q=')) {
    return { destination: direct, resolvedUrl: null, source: 'direct' }
  }

  const ctrl = AbortSignal.timeout(LINK_TIMEOUT_MS)
  const res = await fetch(raw, { redirect: 'follow', signal: ctrl, headers: { 'User-Agent': 'FoodRescueBot/1.0' } })
  const resolvedUrl = res.url || raw
  const destination = extractPlaceFromUrl(resolvedUrl)
  if (!destination) throw new Error('Could not extract a location from this link')
  return { destination, resolvedUrl, source: 'resolved' }
}

/**
 * Multi-stop route via OSRM trip (optimizes stop order where suitable).
 * Stops are [lng, lat] pairs; first stop is treated as the start.
 */
export const getTrip = async (stops) => {
  if (!Array.isArray(stops) || stops.length < 2) {
    throw new Error('trip requires at least 2 stops')
  }
  const straightLineKm = stops
    .slice(0, -1)
    .reduce((sum, c, i) => sum + haversineKm(c[0], c[1], stops[i + 1][0], stops[i + 1][1]), 0)
  try {
    const data = await fetchJson(
      `${env.osrmBaseUrl}/trip/v1/driving/${stops.map(coordStr).join(';')}?overview=full&geometries=geojson`,
    )
    const t = data?.trips?.[0]
    if (!t) throw new Error('OSRM returned no trip')
    const waypointOrder = (t.waypoints ?? []).map((w) => w.waypoint_index)
    return {
      source: 'osrm',
      roadDistanceKm: Math.round((t.distance / 1000) * 100) / 100,
      durationMin: Math.round(t.duration / 60),
      coordinates: t.geometry?.coordinates ?? [],
      waypointOrder,
      straightLineKm: Math.round(straightLineKm * 100) / 100,
    }
  } catch {
    return {
      source: 'fallback',
      roadDistanceKm: null,
      durationMin: null,
      coordinates: [],
      waypointOrder: stops.map((_, i) => i),
      straightLineKm: Math.round(straightLineKm * 100) / 100,
    }
  }
}
