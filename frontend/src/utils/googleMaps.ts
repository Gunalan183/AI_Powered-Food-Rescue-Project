import { routingApi } from '../services/api'

/** Google Maps URL helpers — the project uses Google Maps links for all
 * location/navigation instead of embedded map tiles. */

/** Search/place URL for a query (address, place name, "lat,lng", or a
 * coordinates pair). */
export const googleMapsSearchUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`

/** "lng,lat" string from a GeoJSON Point-like location, or ''. */
export const coordsQuery = (loc?: { coordinates?: number[] } | null): string => {
  const c = loc?.coordinates
  return Array.isArray(c) && c.length === 2 && c.every((n) => typeof n === 'number')
    ? `${c[0]},${c[1]}`
    : ''
}

/**
 * Directions URL. `origin` is omitted so Google Maps starts from the
 * device's current location (opens the app on mobile).
 */
export const googleMapsDir = (destination: string, waypoints: string[] = []) => {
  const params = new URLSearchParams({ api: '1', destination, travelmode: 'driving' })
  if (waypoints.length) params.set('waypoints', waypoints.join('|'))
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

const isShortMapsLink = (q: string) => /maps\.app\.goo\.gl|goo\.gl\//i.test(q)

/**
 * Turn a stored query (mapsLink, address, coords) into something Google Maps
 * understands. Short goo.gl links are redirects — resolve them server-side
 * first (browser CORS blocks client-side resolution).
 */
export const resolveMapsQuery = async (query: string): Promise<string> => {
  const q = query.trim()
  if (!q || !isShortMapsLink(q)) return q
  try {
    const res = await routingApi.resolveMapsLink(q)
    return res.destination || q
  } catch {
    return q
  }
}

/** Open a location in Google Maps (search/place view). */
export const openGoogleMaps = async (query: string) => {
  const dest = await resolveMapsQuery(query)
  window.open(googleMapsSearchUrl(dest), '_blank', 'noopener')
}

/** Open turn-by-turn directions from the current location. */
export const openGoogleMapsDir = async (destination: string, waypoints: string[] = []) => {
  const [dest, ...wps] = await Promise.all([
    resolveMapsQuery(destination),
    ...waypoints.map(resolveMapsQuery),
  ])
  window.open(googleMapsDir(dest, wps), '_blank', 'noopener')
}
