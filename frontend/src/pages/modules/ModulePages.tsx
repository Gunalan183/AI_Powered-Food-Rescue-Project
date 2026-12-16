import type { ReactNode } from 'react'
import { ExternalLink, Link2, MapPin, Navigation, Search } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import type { NavItem } from '../../components/layout/Sidebar'
import { ngoNav, volunteerNav } from '../../routes/nav'
import { NotificationCenter } from '../../components/notifications/NotificationCenter'
import { ngoApi, pickupApi, requestApi, routingApi, volunteerApi, type DonationRequestItem, type MyVolunteerProfile, type PickupTask } from '../../services/api'
import { taskStatusLabel } from '../../utils/taskStatus'
import { googleMapsDir } from '../../utils/googleMaps'
import { useEffect, useMemo, useState } from 'react'

interface Column {
  key: string
  label: string
}

interface ModulePageProps {
  items: NavItem[]
  title: string
  subtitle: string
  columns: Column[]
  rows: Record<string, ReactNode>[]
  searchable?: boolean
  actions?: (row: Record<string, ReactNode>) => ReactNode
}

export function ModulePage({ items, title, subtitle, columns, rows, searchable, actions }: ModulePageProps) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    if (!searchable || !query) return rows
    const q = query.toLowerCase()
    return rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)))
  }, [rows, query, searchable])

  return (
    <DashboardLayout items={items} headerTitle={title} headerSubtitle={subtitle}>
      <Card>
        {searchable && (
          <div className="relative mb-4 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary"
            />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                {columns.map((c) => (
                  <th key={c.key} className="pb-3 pr-4 font-semibold">{c.label}</th>
                ))}
                {actions && <th className="pb-3 font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr key={i} className="border-b border-slate-50 last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className="py-3 pr-4 text-text-secondary">{r[c.key]}</td>
                  ))}
                  {actions && <td className="py-3">{actions(r)}</td>}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={columns.length + (actions ? 1 : 0)} className="py-8 text-center text-sm text-text-secondary">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardLayout>
  )
}

/* ---------- NGO modules ---------- */

export function NgoReceivedPage() {
  const [requests, setRequests] = useState<DonationRequestItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    requestApi
      .listMine({ status: 'accepted', limit: 100 })
      .then((res) => setRequests(res.requests))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout items={ngoNav} headerTitle="Received Donations" headerSubtitle="Food donations accepted by your organization">
      <Card>
        {loading ? (
          <p className="py-8 text-center text-sm text-text-secondary">Loading…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="py-2 pr-4">Food</th>
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Donor</th>
                  <th className="py-2 pr-4">Pickup</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Accepted</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => {
                  const d = r.donationId
                  return (
                    <tr key={r._id} className="border-b border-slate-50 last:border-0">
                      <td className="py-3 pr-4 font-medium text-text">{d?.foodName ?? '—'}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d ? `${d.quantity} ${d.unit}` : '—'}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d?.foodCategory ?? '—'}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d?.donorId?.name ?? '—'}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d?.pickupAddress ?? '—'}</td>
                      <td className="py-3 pr-4"><StatusBadge status={d?.status ?? r.status} /></td>
                      <td className="py-3 text-text-secondary">{r.respondedAt ? new Date(r.respondedAt).toLocaleDateString() : '—'}</td>
                    </tr>
                  )
                })}
                {requests.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-sm text-text-secondary">No accepted donations yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </DashboardLayout>
  )
}

export function NgoPickupPage() {
  return (
    <ModulePage
      items={ngoNav}
      title="Request Pickup"
      subtitle="Request a volunteer to collect accepted donations"
      columns={[
        { key: 'id', label: 'Pickup ID' },
        { key: 'food', label: 'Food' },
        { key: 'from', label: 'Pickup From' },
        { key: 'status', label: 'Status' },
        { key: 'eta', label: 'ETA' },
      ]}
      rows={[
        { id: 'PK-201', food: 'Cooked Rice · 8 kg', from: 'Green Hotel, Indiranagar', status: <StatusBadge status="En Route" />, eta: '4:45 PM' },
        { id: 'PK-202', food: 'Fresh Vegetables · 12 kg', from: 'Green Hotel, Indiranagar', status: <StatusBadge status="Assigned" />, eta: '6:00 PM' },
        { id: 'PK-198', food: 'Fruits Basket · 5 kg', from: 'Hotel Punjab, MG Road', status: <StatusBadge status="Completed" />, eta: 'Yesterday' },
      ]}
      actions={() => (
        <button className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-secondary">Request Volunteer</button>
      )}
    />
  )
}

export function NgoProfilePage() {
  const [profile, setProfile] = useState<{ ngo: import('../../services/api').NgoProfile; user: import('../../services/api').AuthUser } | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    ngoApi
      .getMe()
      .then(setProfile)
      .catch(() => setError('Could not load your NGO profile.'))
      .finally(() => setLoading(false))
  }, [])

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaved(false)
    const fd = new FormData(e.currentTarget)
    try {
      const ngo = await ngoApi.updateMe({
        organizationName: String(fd.get('organizationName') || ''),
        registrationNumber: String(fd.get('registrationNumber') || ''),
        address: String(fd.get('address') || ''),
        mapsLink: String(fd.get('mapsLink') || ''),
        serviceRadius: Number(fd.get('serviceRadius') || 0),
        receivingCapacity: Number(fd.get('receivingCapacity') || 0),
      })
      setProfile((p) => (p ? { ...p, ngo } : p))
      setSaved(true)
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const ngo = profile?.ngo
  const initials = (ngo?.organizationName ?? 'NG').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <DashboardLayout items={ngoNav} headerTitle="My Profile" headerSubtitle="Organization details">
      <Card className="mx-auto max-w-2xl">
        {loading ? (
          <p className="py-8 text-center text-sm text-text-secondary">Loading profile…</p>
        ) : error && !ngo ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : ngo ? (
          <form onSubmit={save} className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-xl font-bold text-blue-600">{initials}</div>
              <div>
                <h3 className="text-lg font-bold text-text">{ngo.organizationName}</h3>
                <p className="text-sm text-text-secondary">
                  {ngo.registrationNumber ? `Reg. No. ${ngo.registrationNumber} · ` : ''}
                  {ngo.verificationStatus === 'verified' ? 'Verified' : ngo.verificationStatus === 'rejected' ? 'Rejected' : 'Pending Verification'}
                </p>
              </div>
            </div>

            {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-600">{error}</p>}
            {saved && <p className="rounded-xl bg-green-50 p-3 text-xs text-green-700">Profile saved.</p>}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Organization Name</label>
                <input name="organizationName" defaultValue={ngo.organizationName} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Registration Number</label>
                <input name="registrationNumber" defaultValue={ngo.registrationNumber ?? ''} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Address</label>
                <input name="address" defaultValue={ngo.address ?? ''} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Service Radius (km)</label>
                <input name="serviceRadius" type="number" min="0" defaultValue={ngo.serviceRadius ?? 10} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Receiving Capacity (kg/day)</label>
                <input name="receivingCapacity" type="number" min="0" defaultValue={ngo.receivingCapacity ?? 0} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Google Maps Link — your warehouse / drop location
              </label>
              <input
                name="mapsLink"
                type="url"
                defaultValue={ngo.mapsLink ?? ''}
                placeholder="Paste a Google Maps link to your location"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
              <p className="mt-1.5 text-xs text-text-secondary">
                Volunteers navigate here after collecting food from the donor.
              </p>
            </div>

            <button
              disabled={saving}
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </form>
        ) : null}
      </Card>
    </DashboardLayout>
  )
}

/* ---------- Volunteer modules ---------- */

export function VolunteerTasksPage() {
  return (
    <ModulePage
      items={volunteerNav}
      title="My Tasks"
      subtitle="Pickup and delivery assignments"
      columns={[
        { key: 'id', label: 'Task ID' },
        { key: 'type', label: 'Type' },
        { key: 'food', label: 'Food' },
        { key: 'route', label: 'Route' },
        { key: 'status', label: 'Status' },
      ]}
      rows={[
        { id: 'T-301', type: 'Pickup', food: 'Fresh Vegetables · 12 kg', route: 'Green Hotel → Hope Foundation', status: <StatusBadge status="Going to Pickup" /> },
        { id: 'T-298', type: 'Delivery', food: 'Cooked Rice · 8 kg', route: 'Green Hotel → Community Kitchen', status: <StatusBadge status="Delivered" /> },
        { id: 'T-295', type: 'Pickup', food: 'Fruits Basket · 5 kg', route: 'Hotel Punjab → Green Plate', status: <StatusBadge status="Completed" /> },
      ]}
      actions={() => (
        <button className="rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-light-green">Update Status</button>
      )}
      searchable
    />
  )
}

/**
 * Extract a destination Google Maps understands from a pasted link or text:
 * coordinates (!3d/!4d, ?q=, ?ll=, @lat,lng) or a free-text place query.
 */
const extractPlace = (input: string): string => {
  const s = input.trim()
  if (!s) return ''
  const dd = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)
  if (dd) return `${dd[1]},${dd[2]}`
  try {
    const u = new URL(s)
    const q = u.searchParams.get('q') ?? u.searchParams.get('query') ?? u.searchParams.get('ll') ?? u.searchParams.get('destination')
    if (q) return q
    const at = u.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
    if (at) return `${at[1]},${at[2]}`
    const place = u.pathname.match(/\/maps\/place\/([^/@]+)/)
    if (place) return decodeURIComponent(place[1]).replace(/\+/g, ' ')
  } catch {
    // not a URL — fall through
  }
  if (/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(s)) return s
  return s
}

/** Resolve a pasted link to a usable destination — short maps.app.goo.gl
 * links need a server-side redirect follow (browser CORS blocks it). */
const resolveDestination = async (input: string): Promise<string> => {
  const direct = extractPlace(input)
  const looksLikeShortLink = /maps\.app\.goo\.gl|goo\.gl\//i.test(input)
  if (!looksLikeShortLink) return direct
  const res = await routingApi.resolveMapsLink(input)
  return res.destination || direct
}

export function VolunteerRoutesPage() {
  const [tasks, setTasks] = useState<PickupTask[]>([])
  const [loading, setLoading] = useState(true)
  const [pickupLink, setPickupLink] = useState('')
  const [dropLink, setDropLink] = useState('')
  const [resolving, setResolving] = useState(false)
  const [resolveError, setResolveError] = useState('')

  useEffect(() => {
    pickupApi
      .listMine({ limit: 20 })
      .then((res) => setTasks(res.tasks))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const active = useMemo(
    () => tasks.filter((t) => !['completed', 'cancelled', 'rejected'].includes(t.assignmentStatus)),
    [tasks],
  )
  const current = active[0]
  const d = current?.donationId
  const pickupMapsLink = current?.donationId?.mapsLink ?? ''
  const dropMapsLink = current?.ngoId?.mapsLink ?? ''

  // Auto-fill navigation links saved by the donor (on the donation) and the
  // NGO (on their profile) whenever the active task changes.
  useEffect(() => {
    setPickupLink(pickupMapsLink)
    setDropLink(dropMapsLink)
  }, [current?._id, pickupMapsLink, dropMapsLink])

  const pickupPlace = extractPlace(pickupLink)
  const dropPlace = extractPlace(dropLink)
  const canFullRoute = pickupPlace && dropPlace
  const canPickupOnly = pickupPlace
  const canDropOnly = dropPlace

  const openMaps = async (which: 'full' | 'pickup' | 'drop') => {
    setResolving(true)
    setResolveError('')
    try {
      const pickupDest = pickupLink.trim() ? await resolveDestination(pickupLink) : ''
      const dropDest = dropLink.trim() ? await resolveDestination(dropLink) : ''
      if (which === 'pickup' && pickupDest) {
        window.open(googleMapsDir(pickupDest), '_blank', 'noopener')
      } else if (which === 'drop' && dropDest) {
        window.open(googleMapsDir(dropDest), '_blank', 'noopener')
      } else if (which === 'full' && pickupDest && dropDest) {
        window.open(googleMapsDir(dropDest, [pickupDest]), '_blank', 'noopener')
      }
    } catch {
      setResolveError('Could not resolve that Google Maps link — try pasting the full maps.google.com link instead.')
    } finally {
      setResolving(false)
    }
  }

  return (
    <DashboardLayout items={volunteerNav} headerTitle="My Routes" headerSubtitle="Navigate with Google Maps">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Current Task" className="lg:col-span-1">
          {loading ? (
            <p className="text-sm text-text-secondary">Loading tasks…</p>
          ) : current ? (
            <div className="space-y-3 text-sm">
              <p className="font-semibold text-text">{d?.foodName ?? 'Pickup task'}</p>
              <StatusBadge status={taskStatusLabel(current.assignmentStatus)} />
              <dl className="space-y-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    <MapPin className="h-3.5 w-3.5" /> Pickup (Donor)
                  </dt>
                  <dd className="mt-0.5 text-text">{current.pickupAddress ?? d?.pickupAddress ?? '—'}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    <MapPin className="h-3.5 w-3.5" /> Drop (NGO)
                  </dt>
                  <dd className="mt-0.5 text-text">
                    {current.deliveryAddress ?? current.ngoId?.organizationName ?? '—'}
                  </dd>
                </div>
                {current.estimatedDistance != null && (
                  <div className="flex justify-between border-t border-slate-50 pt-2">
                    <dt className="text-text-secondary">Est. distance</dt>
                    <dd className="font-semibold text-text">{current.estimatedDistance} km</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-50 pt-2 text-xs">
                  <dt className="text-text-secondary">Maps links</dt>
                  <dd className={pickupMapsLink && dropMapsLink ? 'font-semibold text-green-600' : 'text-amber-600'}>
                    {pickupMapsLink && dropMapsLink ? 'Both saved' : pickupMapsLink || dropMapsLink ? 'Partial' : 'None — paste manually'}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="text-sm text-text-secondary">No active task right now.</p>
          )}
        </Card>

        <Card title="Navigate via Google Maps" className="lg:col-span-2">
          <p className="mb-4 text-xs text-text-secondary">
            Paste a Google Maps link (or coordinates / place name) for each stop. The route starts
            from <span className="font-semibold text-text">your current location</span> — on phones
            the link opens directly in the Google Maps app.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                <MapPin className="h-3.5 w-3.5 text-green-600" /> 1 · Pickup location (Donor)
              </span>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                <input
                  value={pickupLink}
                  onChange={(e) => setPickupLink(e.target.value)}
                  placeholder="Paste Google Maps link…"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                />
              </div>
              {current?.pickupAddress && (
                <p className="mt-1 truncate text-[11px] text-slate-400">Task pickup: {current.pickupAddress}</p>
              )}
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                <MapPin className="h-3.5 w-3.5 text-purple-600" /> 2 · Drop location (NGO)
              </span>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                <input
                  value={dropLink}
                  onChange={(e) => setDropLink(e.target.value)}
                  placeholder="Paste Google Maps link…"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                />
              </div>
              {(current?.deliveryAddress ?? current?.ngoId?.organizationName) && (
                <p className="mt-1 truncate text-[11px] text-slate-400">
                  Task drop: {current.deliveryAddress ?? current.ngoId?.organizationName}
                </p>
              )}
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => openMaps('full')}
              disabled={!canFullRoute || resolving}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Navigation className="h-4 w-4" />
              {resolving ? 'Resolving link…' : 'Current → Pickup → NGO'}
            </button>
            <button
              onClick={() => openMaps('pickup')}
              disabled={!canPickupOnly || resolving}
              className="flex items-center gap-2 rounded-full border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-light-green disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ExternalLink className="h-4 w-4" />
              Go to Pickup
            </button>
            <button
              onClick={() => openMaps('drop')}
              disabled={!canDropOnly || resolving}
              className="flex items-center gap-2 rounded-full border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-light-green disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ExternalLink className="h-4 w-4" />
              Go to NGO
            </button>
          </div>
          {resolveError && <p className="mt-3 text-xs text-red-600">{resolveError}</p>}
          {!canFullRoute && (pickupLink || dropLink) && (
            <p className="mt-3 text-xs text-amber-600">
              Fill in both links to unlock the full pickup → delivery route.
            </p>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}

const VEHICLE_TYPES = [
  { value: 'bike', label: 'Bike' },
  { value: 'bicycle', label: 'Bicycle' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' },
  { value: 'on-foot', label: 'On foot' },
]

const AVAILABILITY = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'offline', label: 'Offline' },
]

const vehicleLabel = (v?: string) => VEHICLE_TYPES.find((t) => t.value === v)?.label ?? '—'
const availabilityLabel = (a?: string) => AVAILABILITY.find((t) => t.value === a)?.label ?? '—'

export function VolunteerProfilePage() {
  const [profile, setProfile] = useState<MyVolunteerProfile | null>(null)
  const [editing, setEditing] = useState(false)
  const [vehicleType, setVehicleType] = useState('')
  const [availabilityStatus, setAvailabilityStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    volunteerApi
      .getMe()
      .then((data) => {
        setProfile(data)
        setVehicleType(data.volunteer.vehicleType ?? '')
        setAvailabilityStatus(data.volunteer.availabilityStatus ?? 'available')
      })
      .catch(() => setError('Could not load your volunteer profile.'))
  }, [])

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const volunteer = await volunteerApi.updateMe({ vehicleType, availabilityStatus })
      setProfile((p) => (p ? { ...p, volunteer } : p))
      setEditing(false)
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const volunteer = profile?.volunteer
  const user = profile?.user
  const initials = (user?.name ?? '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <DashboardLayout items={volunteerNav} headerTitle="Profile" headerSubtitle="Your volunteer profile">
      <Card className="mx-auto max-w-2xl">
        {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
        {!profile && !error && <p className="text-sm text-text-secondary">Loading profile…</p>}
        {profile && volunteer && (
          <>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-xl font-bold text-purple-600">{initials}</div>
              <div>
                <h3 className="text-lg font-bold text-text">{user?.name ?? 'Volunteer'}</h3>
                <p className="text-sm text-text-secondary">
                  Volunteer{user?.phone ? ` · ${user.phone}` : ''}
                  {user?.email ? ` · ${user.email}` : ''}
                </p>
              </div>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Vehicle Type</dt>
                <dd className="mt-1 text-sm font-medium text-text">{vehicleLabel(volunteer.vehicleType)}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Availability</dt>
                <dd className="mt-1 text-sm font-medium text-text">{availabilityLabel(volunteer.availabilityStatus)}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Tasks Completed</dt>
                <dd className="mt-1 text-sm font-medium text-text">{volunteer.completedTasks?.length ?? 0}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Member Since</dt>
                <dd className="mt-1 text-sm font-medium text-text">
                  {volunteer.createdAt ? new Date(volunteer.createdAt).toLocaleDateString() : '—'}
                </dd>
              </div>
            </dl>

            {editing ? (
              <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 p-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Vehicle Type</label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {VEHICLE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Availability</label>
                  <select
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {AVAILABILITY.map((a) => (
                      <option key={a.value} value={a.value}>{a.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={save}
                    disabled={saving}
                    className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
                  >
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="rounded-full border border-slate-200 px-6 py-2.5 text-sm font-semibold text-text-secondary hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="mt-6 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-secondary"
              >
                Edit Profile
              </button>
            )}
          </>
        )}
      </Card>
    </DashboardLayout>
  )
}

/* ---------- Shared notifications for roles ---------- */

export function RoleNotificationsPage({ items, subtitle = 'Your notifications' }: { items: NavItem[]; subtitle?: string }) {
  return <NotificationCenter items={items} subtitle={subtitle} />
}

