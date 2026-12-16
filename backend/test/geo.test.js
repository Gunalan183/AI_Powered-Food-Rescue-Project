import { test } from 'node:test'
import assert from 'node:assert/strict'
import { haversineKm, coordsOf } from '../src/utils/geo.js'

test('haversineKm: identical points → 0', () => {
  assert.equal(haversineKm(77.2, 28.6, 77.2, 28.6), 0)
})

test('haversineKm: known distance (Delhi→Mumbai ≈ 1150 km)', () => {
  const km = haversineKm(77.209, 28.614, 72.878, 19.076)
  assert.ok(km > 1100 && km < 1200, `got ${km}`)
})

test('haversineKm: symmetric', () => {
  const a = haversineKm(77.2, 28.6, 80.2, 13.1)
  const b = haversineKm(80.2, 13.1, 77.2, 28.6)
  assert.ok(Math.abs(a - b) < 0.001)
})

test('coordsOf: valid GeoJSON Point', () => {
  assert.deepEqual(coordsOf({ type: 'Point', coordinates: [77.2, 28.6] }), { lng: 77.2, lat: 28.6 })
})

test('coordsOf: rejects malformed input', () => {
  assert.equal(coordsOf(null), null)
  assert.equal(coordsOf({}), null)
  assert.equal(coordsOf({ coordinates: [77.2] }), null)
  assert.equal(coordsOf({ coordinates: ['a', 'b'] }), null)
  assert.equal(coordsOf({ coordinates: [77.2, 28.6, 5] }), null)
})
