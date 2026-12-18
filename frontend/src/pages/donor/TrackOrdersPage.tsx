import { useEffect, useState } from 'react'
import { Loader2, MapPin, Navigation, Package, PackageCheck, Radar, Truck } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { GoogleMapsPanel } from '../../components/maps/GoogleMapsPanel'
import { coordsQuery } from '../../utils/googleMaps'
import { donationApi, pickupApi, type Donation, type PickupTask } from '../../services/api'
import { connectSocket, onTaskLocation } from '../../services/socket'
import { useAuth } from '../../context/AuthContext'
import { donationStatusLabel, formatDate } from '../../utils/donationStatus'
import { taskStatusLabel } from '../../utils/taskStatus'
import { donorNav } from '../../routes/nav'

const ACTIVE_TASK_STATUSES = ['assigned', 'accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'awaiting_proof']

export function TrackOrdersPage() {
  const { token } = useAuth()
  const [tasks, setTasks] = useState<PickupTask[]>([])
  const [donations, setDonations] = useState<Donation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      pickupApi.listMine({ limit: 50 }).catch(() => ({ tasks: [] as PickupTask[] })),
      donationApi.listMine({ limit: 50 }).catch(() => ({ donations: [] as Donation[] })),
    ])
      .then(([t, d]) => {
        setTasks(t.tasks)
        setDonations(d.donations)
      })
      .finally(() => setLoading(false))
  }, [])

  // Live volunteer location updates over Socket.IO.
  useEffect(() => {
    if (!token) return
    connectSocket(token)
    return onTaskLocation((p) => {
      setTasks((prev) =>
        prev.map((t) =>
          t._id === p.taskId
            ? { ...t, volunteerLocation: { type: 'Point', coordinates: [p.lng, p.lat] } }
            : t,
        ),
      )
    })
  }, [token])

  const activeTasks = tasks.filter((t) => ACTIVE_TASK_STATUSES.includes(t.assignmentStatus))
  const activeTask = activeTasks[0]
  const activeDonation = activeTask?.donationId
  const deliveredCount = donations.filter((d) => ['delivered', 'completed'].includes(d.status)).length

  return (
    <DashboardLayout items={donorNav} headerTitle="Track Orders" headerSubtitle="Follow your donation in real time">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Hero banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
                  <Radar className="h-3.5 w-3.5 animate-pulse" /> Live Tracking
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">Every donation, tracked end-to-end</h2>
                <p className="mt-1.5 max-w-md text-sm text-white/70">
                  Watch pickups move from donor to NGO in real time — powered by live volunteer locations.
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-3xl font-extrabold text-lime">{activeTasks.length}</p>
                  <p className="text-xs font-semibold text-white/70">Active shipments</p>
                </div>
                <div className="h-10 w-px bg-white/15" />
                <div className="text-center">
                  <p className="text-3xl font-extrabold text-lime">{deliveredCount}</p>
                  <p className="text-xs font-semibold text-white/70">Delivered</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {/* Active shipment */}
            <Card title="Active Shipment" className={activeTask ? 'lg:col-span-1' : 'lg:col-span-3'}>
              {activeTask ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {activeDonation?.image ? (
                      <img src={activeDonation.image} alt={activeDonation.foodName} className="h-14 w-14 rounded-xl object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-light-green">
                        <Package className="h-7 w-7 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-bold text-text">{activeDonation?.foodName ?? 'Pickup in progress'}</p>
                      <p className="text-xs text-text-secondary">
                        {activeDonation ? `${activeDonation.quantity} ${activeDonation.unit}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-background px-3.5 py-2.5">
                    <span className="text-xs font-bold uppercase tracking-wide text-text-secondary">Status</span>
                    <StatusBadge status={taskStatusLabel(activeTask.assignmentStatus)} />
                  </div>

                  <dl className="space-y-3 text-sm">
                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide">Pickup</p>
                        <p className="font-semibold text-text">{activeTask.pickupAddress ?? '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide">Volunteer</p>
                        <p className="font-semibold text-text">{activeTask.volunteerId?.name ?? 'Assigned'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide">Deliver to</p>
                        <p className="font-semibold text-text">
                          {activeTask.deliveryAddress ?? activeTask.ngoId?.organizationName ?? '—'}
                        </p>
                      </div>
                    </div>
                  </dl>

                  {activeTask.estimatedDistance != null && (
                    <p className="rounded-lg bg-light-green px-3 py-2 text-xs font-semibold text-primary">
                      Est. {activeTask.estimatedDistance} km straight-line · ~{activeTask.estimatedDuration} min
                    </p>
                  )}

                  {activeTask.assignmentStatus === 'awaiting_proof' && activeTask.deliveryProof?.otp && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs font-bold text-amber-800">Delivery OTP</p>
                      <p className="mt-1 font-mono text-2xl font-extrabold tracking-[0.3em] text-text">
                        {activeTask.deliveryProof.otp}
                      </p>
                      <p className="mt-1 text-[11px] text-amber-700">
                        Share this code with the volunteer to confirm the handover.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                    <PackageCheck className="h-7 w-7 text-primary" />
                  </div>
                  <p className="mt-4 text-sm font-bold text-text">No active shipment</p>
                  <p className="mt-1 max-w-xs text-xs text-text-secondary">
                    Match your donation with an NGO to start live tracking.
                  </p>
                </div>
              )}
            </Card>

            {/* Map */}
            {activeTask && (
              <Card title="Google Maps Route" className="lg:col-span-2">
                <GoogleMapsPanel
                  points={[
                    {
                      label: `Pickup — ${activeTask.donorId?.name ?? 'Donor'}`,
                      query:
                        activeDonation?.mapsLink ||
                        coordsQuery(activeDonation?.location) ||
                        activeTask.pickupAddress,
                    },
                    {
                      label: `Deliver — ${activeTask.ngoId?.organizationName ?? 'NGO'}`,
                      query:
                        activeTask.ngoId?.mapsLink ||
                        coordsQuery(activeTask.ngoId?.location) ||
                        activeTask.deliveryAddress,
                    },
                    {
                      label: 'Volunteer (live)',
                      query: coordsQuery(activeTask.volunteerLocation),
                      live: true,
                    },
                  ]}
                  routeDestination={1}
                  routeWaypoints={[0]}
                />
                {activeTask.routeInfo && (
                  <p className="mt-2 text-xs text-text-secondary">
                    {activeTask.routeInfo.source === 'osrm'
                      ? `Road route: ${activeTask.routeInfo.roadDistanceKm} km · ~${activeTask.routeInfo.durationMin} min`
                      : `Routing service unavailable — straight-line distance only (${activeTask.routeInfo.straightLineKm} km)`}
                    {activeTask.routeInfo.roadDistanceKm != null && activeTask.routeInfo.straightLineKm != null && (
                      <span> · straight-line {activeTask.routeInfo.straightLineKm} km</span>
                    )}
                  </p>
                )}
              </Card>
            )}
          </div>

          {/* All donations */}
          <Card title="All Donations" className="mt-4">
            {donations.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                  <Truck className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">No donations yet</p>
                <p className="mt-1 text-xs text-text-secondary">Your donation shipments will appear here.</p>
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {donations.map((d) => (
                  <li key={d._id} className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:border-primary/40 hover:shadow-md">
                    {d.image ? (
                      <img src={d.image} alt={d.foodName} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-light-green">
                        <Package className="h-6 w-6 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-text">{d.foodName}</p>
                      <p className="truncate text-xs text-text-secondary">
                        {d.quantity} {d.unit} · {d.foodCategory}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-text-secondary">
                        <MapPin className="h-3 w-3" /> {d.pickupAddress || '—'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusBadge status={donationStatusLabel(d.status)} />
                      <span className="text-[10px] text-slate-400">{formatDate(d.preparationDate)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
