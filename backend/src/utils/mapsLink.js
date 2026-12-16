/**
 * Extract a destination Google Maps understands from a URL or free text.
 * Handles full maps URLs, short share links (resolved URL only — the caller
 * must follow redirects first), coordinates and place queries.
 */
export const extractPlaceFromUrl = (input) => {
  const s = String(input ?? '').trim()
  if (!s) return ''

  // !3d<lat>!4d<lng> anywhere in the URL (most reliable)
  const dd = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)
  if (dd) return `${dd[1]},${dd[2]}`

  try {
    const u = new URL(s)
    const q =
      u.searchParams.get('q') ??
      u.searchParams.get('query') ??
      u.searchParams.get('ll') ??
      u.searchParams.get('destination')
    if (q) return q
    const at = u.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
    if (at) return `${at[1]},${at[2]}`
    // /maps/place/<name>/... fallback — use the place slug as a query
    const place = u.pathname.match(/\/maps\/place\/([^/@]+)/)
    if (place) return decodeURIComponent(place[1]).replace(/\+/g, ' ')
  } catch {
    // not a URL
  }

  if (/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(s)) return s
  return s
}

export const isGoogleMapsUrl = (input) => {
  try {
    const u = new URL(String(input ?? '').trim())
    const host = u.hostname.toLowerCase()
    return (
      host === 'maps.app.goo.gl' ||
      host.endsWith('.google.com') ||
      host === 'goo.gl' ||
      host.endsWith('.google.com.au') ||
      host.includes('google.')
    )
  } catch {
    return false
  }
}
