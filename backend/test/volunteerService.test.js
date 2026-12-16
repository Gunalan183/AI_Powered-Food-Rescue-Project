import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimateTrip } from '../src/services/volunteerService.js'

const donation = {
  location: { type: 'Point', coordinates: [77.209, 28.614] },
}

test('estimateTrip: computes distance and duration for bike volunteer', () => {
  const volunteer = {
    vehicleType: 'bike',
    currentLocation: { type: 'Point', coordinates: [77.21, 28.615] },
  }
  const est = estimateTrip(donation, volunteer)
  assert.ok(est.estimatedDistance != null && est.estimatedDistance > 0)
  assert.ok(est.estimatedDistance < 1, `expected short distance, got ${est.estimatedDistance}`)
  assert.ok(est.estimatedDuration > 0)
  assert.equal(est.vehicleSpeedKmh, 22) // bike speed from VEHICLE_SPEED_KMH
})

test('estimateTrip: van is faster than bike → shorter duration for same distance', () => {
  const loc = { type: 'Point', coordinates: [77.3, 28.7] }
  const bike = estimateTrip(donation, { vehicleType: 'bike', currentLocation: loc })
  const van = estimateTrip(donation, { vehicleType: 'van', currentLocation: loc })
  assert.equal(bike.estimatedDistance, van.estimatedDistance)
  assert.ok(van.estimatedDuration < bike.estimatedDuration)
})

test('estimateTrip: missing coordinates → undefined fields, no crash', () => {
  const est = estimateTrip({ location: null }, { vehicleType: 'car', currentLocation: null })
  assert.equal(est.estimatedDistance, undefined)
  assert.equal(est.estimatedDuration, undefined)
})

test('estimateTrip: unknown vehicle type falls back to default speed', () => {
  const est = estimateTrip(donation, {
    vehicleType: 'hoverboard',
    currentLocation: { type: 'Point', coordinates: [77.209, 28.614] },
  })
  assert.equal(est.vehicleSpeedKmh, 20) // default ?? 20 in estimateTrip
})
