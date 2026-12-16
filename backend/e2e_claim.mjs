const B = 'http://localhost:5000/api/v1'
const login = async (email) => {
  const r = await fetch(`${B}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'DevOnly@12345' }),
  })
  return (await r.json()).data.token
}
const api = (token, method, path, body) =>
  fetch(`${B}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => r.json())

const donor = await login('donor@foodrescue.org')
const ngo = await login('ngo@foodrescue.org')
const vol = await login('volunteer@foodrescue.org')

// 1. donation
const d = await api(donor, 'POST', '/donations', {
  foodName: 'Claim Test Bread', foodCategory: 'Bakery', quantity: 3, unit: 'boxes',
  foodType: 'vegetarian', preparationDate: '2026-12-16', preparationTime: '08:00',
  storageCondition: 'Room temperature', pickupAddress: '11.5688, 79.5544',
  mapsLink: 'https://maps.app.goo.gl/9neddyNGKU81zPk26', description: 'e2e claim test',
  location: { type: 'Point', coordinates: [79.5544, 11.5688] },
})
const donationId = d.data?._id ?? d.data?.donation?._id
console.log('donation:', donationId, d.data?.status ?? d.message)

// wait for auto-assessment to flip status to available
await new Promise((r) => setTimeout(r, 3000))

// 2. match + confirm
const sugg = await api(donor, 'GET', `/matching/donations/${donationId}/ngos`)
const top = sugg.data?.matches?.[0]
console.log('top match:', top?.ngo?.organizationName, top?.score)
const m = await api(donor, 'POST', `/matching/donations/${donationId}/match`, { ngoId: top.ngo._id })
const requestId = m.data?.request?._id ?? m.data?._id
console.log('match:', m.message ?? m.success)

// 3. NGO accepts
const resp = await api(ngo, 'POST', `/requests/${requestId}/respond`, { action: 'accept' })
console.log('ngo accept:', resp.success, resp.data?.donation?.status)

// 4. volunteer sees it in available
const avail = await api(vol, 'GET', '/pickups/available')
const item = (avail.data ?? []).find((x) => x._id === donationId)
console.log('available count:', avail.data?.length, '| found:', !!item, '| ngo:', item?.ngo?.organizationName, '| mapsLink:', item?.mapsLink)

// 5. claim
const claim = await api(vol, 'POST', '/pickups/claim', { donationId })
console.log('claim:', claim.success, claim.message)

// 6. appears in volunteer's tasks
const mine = await api(vol, 'GET', '/pickups/mine?limit=5')
const task = (mine.data ?? []).find((t) => t.donationId?._id === donationId || t.donationId === donationId)
console.log('in my tasks:', !!task, task?.assignmentStatus, '| pickup mapsLink:', task?.donationId?.mapsLink ?? '(populated)', '| ngo mapsLink:', task?.ngoId?.mapsLink)

// 7. double-claim should 409
const again = await api(vol, 'POST', '/pickups/claim', { donationId })
console.log('re-claim:', again.success, again.message)

// cleanup marker
console.log('DONATION_ID=' + donationId)
