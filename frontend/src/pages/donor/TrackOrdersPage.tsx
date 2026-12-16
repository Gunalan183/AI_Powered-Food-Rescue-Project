import { useEffect, useState } from 'react'
import { Loader2, MapPin, Package, Truck } from 'lucide-react'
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

  const activeTask = tasks.find((t) =>
    ['assigned', 'accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'awaiting_proof'].includes(
      t.assignmentStatus,
    ),
  )
  const activeDonation = activeTask?.donationId

  return (
    <DashboardLayout items={donorNav} headerTitle="Track Orders" headerSubtitle="Follow your donation in real time">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Active Shipment" className={activeTask ? 'lg:col-span-1' : 'lg:col-span-3'}>
              {activeTask ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-light-green">
                      <Package className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-text">{activeDonation?.foodName ?? 'Pickup in progress'}</p>
                      <p className="text-xs text-text-secondary">
                        {activeDonation ? `${activeDonation.quantity} ${activeDonation.unit}` : ''}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={taskStatusLabel(activeTask.assignmentStatus)} />
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center gap-2 text-text-secondary">
                      <MapPin className="h-4 w-4" /> Pickup:{' '}
                      <span className="font-medium text-text">{activeTask.pickupAddress ?? '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-text-secondary">
                      <Truck className="h-4 w-4" /> Volunteer:{' '}
                      <span className="font-medium text-text">{activeTask.volunteerId?.name ?? 'Assigned'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-text-secondary">
                      <MapPin className="h-4 w-4" /> Deliver to:{' '}
                      <span className="font-medium text-text">
                        {activeTask.deliveryAddress ?? activeTask.ngoId?.organizationName ?? '—'}
                      </span>
                    </div>
                  </dl>
                  {activeTask.estimatedDistance != null && (
                    <p className="text-xs text-text-secondary">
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
                <p className="text-sm text-text-secondary">
                  No active pickup right now. Match your donation with an NGO first.
                </p>
              )}
            </Card>

            {activeTask && (
            <Card title="Google Maps Route" className="lg:col-span-2">
              <>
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
              </>
            </Card>
            )}
          </div>

          <Card title="All Donations" className="mt-4">
            <div className="space-y-3">
              {donations.map((d) => (
                <div
                  key={d._id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <Truck className="h-5 w-5 text-text-secondary" />
                    <div>
                      <p className="text-sm font-semibold text-text">
                        {d.foodName}{' '}
                        <span className="text-text-secondary">
                          · {d.quantity} {d.unit}
                        </span>
                      </p>
                      <p className="flex items-center gap-1 text-xs text-text-secondary">
                        <MapPin className="h-3 w-3" /> {d.pickupAddress}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-text-secondary">{formatDate(d.preparationDate)}</span>
                    <StatusBadge status={donationStatusLabel(d.status)} />
                  </div>
                </div>
              ))}
              {donations.length === 0 && (
                <p className="py-6 text-center text-sm text-text-secondary">No donations yet.</p>
              )}
            </div>
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
