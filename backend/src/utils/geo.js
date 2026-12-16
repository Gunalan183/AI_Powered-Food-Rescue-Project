const toRad = (deg) => (deg * Math.PI) / 180

/** Great-circle distance in kilometres. */
export const haversineKm = (lon1, lat1, lon2, lat2) => {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const coordsOf = (location) => {
  const c = location?.coordinates
  if (Array.isArray(c) && c.length === 2 && c.every((n) => typeof n === 'number')) {
    return { lng: c[0], lat: c[1] }
  }
  return null
}
