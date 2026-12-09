// Customer map location helpers.
// A location is { latitude, longitude, location_url }: coordinates when known, otherwise a shared map link.

const inRange = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180

/**
 * Read a location from pasted text: plain "18.5204, 73.8567", or a Google Maps link that carries
 * coordinates (…/@18.52,73.85,17z, ?q=18.52,73.85, query=…, ll=…, !3d18.52!4d73.85).
 * Returns { latitude, longitude }, or { location_url } for a link without coordinates (e.g. a
 * maps.app.goo.gl short link), or null when nothing usable was found.
 */
export function parseLocation(text) {
  const s = (text ?? '').trim()
  if (!s) return null
  const num = '(-?\\d{1,3}(?:\\.\\d+)?)'
  const patterns = [
    new RegExp(`^${num}\\s*,\\s*${num}$`),               // "18.52, 73.85"
    new RegExp(`!3d${num}!4d${num}`),                       // place data in long links
    new RegExp(`@${num},${num}`),                           // /@lat,lng,zoom
    new RegExp(`[?&](?:q|query|ll|destination|daddr)=${num}(?:,|%2C)\\s*${num}`, 'i'),
  ]
  for (const re of patterns) {
    const m = s.match(re)
    if (m) {
      const lat = parseFloat(m[1]), lng = parseFloat(m[2])
      if (inRange(lat, lng)) return { latitude: +lat.toFixed(7), longitude: +lng.toFixed(7) }
    }
  }
  if (/^https?:\/\//i.test(s)) return { location_url: s.slice(0, 500) }
  return null
}

export const hasLocation = (c) => (c?.latitude != null && c?.longitude != null) || !!c?.location_url

/** Link that shows the place on Google Maps */
export function mapsUrl(c) {
  if (c?.latitude != null && c?.longitude != null) return `https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`
  return c?.location_url || null
}

/** Link that opens turn-by-turn directions from wherever the employee is */
export function directionsUrl(c) {
  if (c?.latitude != null && c?.longitude != null) return `https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`
  return c?.location_url || null
}

export const formatCoords = (c) => `${Number(c.latitude).toFixed(5)}, ${Number(c.longitude).toFixed(5)}`
