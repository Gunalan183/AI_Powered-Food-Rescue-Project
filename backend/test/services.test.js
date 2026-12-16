import { test, before } from 'node:test'
import assert from 'node:assert/strict'

// Point OSRM at a dead port before importing env-dependent modules.
process.env.OSRM_BASE_URL = 'http://127.0.0.1:9'
process.env.AI_SERVICE_URL = 'http://127.0.0.1:9'

let getRoute, getTrip, runForecast, ApiError

before(async () => {
  ;({ getRoute, getTrip } = await import('../src/services/routingService.js'))
  ;({ runForecast } = await import('../src/services/forecastService.js'))
  ;({ ApiError } = await import('../src/utils/ApiError.js'))
})

test('getRoute: OSRM unreachable → honest fallback with straight-line distance', async () => {
  const route = await getRoute([77.2, 28.6], [77.3, 28.7])
  assert.equal(route.source, 'fallback')
  assert.equal(route.roadDistanceKm, null)
  assert.equal(route.durationMin, null)
  assert.deepEqual(route.coordinates, [])
  assert.ok(route.straightLineKm > 10 && route.straightLineKm < 20)
})

test('getTrip: requires at least 2 stops', async () => {
  await assert.rejects(() => getTrip([[77.2, 28.6]]), /at least 2 stops/)
  await assert.rejects(() => getTrip('nope'), /at least 2 stops/)
})

test('getTrip: OSRM unreachable → fallback preserves waypoint order', async () => {
  const trip = await getTrip([[77.2, 28.6], [77.3, 28.7], [77.4, 28.8]])
  assert.equal(trip.source, 'fallback')
  assert.equal(trip.roadDistanceKm, null)
  assert.deepEqual(trip.waypointOrder, [0, 1, 2])
  assert.ok(trip.straightLineKm > 20)
})

test('runForecast: AI service unreachable → ApiError 502', async () => {
  await assert.rejects(
    () => runForecast('demand', [{ date: '2026-01-01', category: 'all', quantity: 1 }]),
    (err) => err instanceof ApiError && err.statusCode === 502,
  )
})
