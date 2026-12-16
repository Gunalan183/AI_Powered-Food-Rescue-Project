import { useEffect, useState } from 'react'
import { CalendarClock, CheckCircle2, Loader2, MapPin, Navigation, Package, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatCard } from '../../components/common/StatCard'
import { StatusBadge } from '../../components/common/StatusBadge'
import { GoogleMapsPanel } from '../../components/maps/GoogleMapsPanel'
import { coordsQuery, openGoogleMaps } from '../../utils/googleMaps'
import { pickupApi, type AvailableTask, type PickupTask } from '../../services/api'
import { taskStatusLabel } from '../../utils/taskStatus'
import { volunteerNav } from '../../routes/nav'

const ACTIVE_STATUSES = ['assigned', 'accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'awaiting_proof']

export function VolunteerDashboardPage() {
  const [tasks, setTasks] = useState<PickupTask[]>([])
  const [available, setAvailable] = useState<AvailableTask[]>([])
  const [loading, setLoading] = useState(true)
  const [claimBusy, setClaimBusy] = useState<string | null>(null)

  const load = () => {
    Promise.all([
      pickupApi.listMine({ limit: 50 }).catch(() => ({ tasks: [] as PickupTask[] })),
      pickupApi.listAvailable().catch(() => [] as AvailableTask[]),
    ])
      .then(([mine, avail]) => {
        setTasks(mine.tasks)
        setAvailable(avail)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const claim = async (donationId: string) => {
    setClaimBusy(donationId)
    try {
      await pickupApi.claim(donationId)
      load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Could not claim this task')
    } finally {
      setClaimBusy(null)
    }
  }

  const activeTasks = tasks.filter((t) => ACTIVE_STATUSES.includes(t.assignmentStatus))
  const nextTask = activeTasks[0]
  const completedCount = tasks.filter((t) => t.assignmentStatus === 'completed').length
  const totalKm = tasks.reduce((sum, t) => sum + (t.routeInfo?.roadDistanceKm ?? t.estimatedDistance ?? 0), 0)

  const d = nextTask?.donationId
  const ngo = nextTask?.ngoId

  return (
    <DashboardLayout items={volunteerNav} headerTitle="Volunteer Dashboard" headerSubtitle="Your pickups at a glance">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard icon={Package} value={String(activeTasks.length)} label="Active Tasks" theme="green" />
            <StatCard icon={CheckCircle2} value={String(completedCount)} label="Completed" theme="blue" />
            <StatCard icon={Navigation} value={`${Math.round(totalKm * 10) / 10} km`} label="Total Distance" theme="purple" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card title="Your Next Task">
              {nextTask ? (
                <div className="flex items-start gap-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-gradient-to-br from-green-100 to-green-50">
                    <Package className="h-9 w-9 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-text">
                      {d?.foodName ?? 'Pickup'} {d ? `· ${d.quantity} ${d.unit}` : ''}
                    </p>
                    <StatusBadge status={taskStatusLabel(nextTask.assignmentStatus)} />
                    <div className="mt-2 space-y-1.5 text-sm text-text-secondary">
                      <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> Pickup: {nextTask.pickupAddress ?? d?.pickupAddress ?? '—'}</p>
                      <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-blue-500" /> Deliver to: {nextTask.deliveryAddress ?? ngo?.organizationName ?? '—'}</p>
                      {nextTask.estimatedDuration != null && (
                        <p className="flex items-center gap-2"><Timer className="h-4 w-4 text-orange-500" /> Estimated Time: {nextTask.estimatedDuration} min</p>
                      )}
                    </div>
                    <Link
                      to="/volunteer/tasks"
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-secondary"
                    >
                      <Navigation className="h-3.5 w-3.5" /> View Task
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-text-secondary">
                  No active tasks right now. New assignments appear here automatically.
                </p>
              )}
            </Card>

            <Card title="Navigate — Google Maps">
              {nextTask ? (
                <GoogleMapsPanel
                  points={[
                    {
                      label: `Pickup — ${nextTask.donorId?.name ?? 'Donor'}`,
                      query: d?.mapsLink || coordsQuery(d?.location) || nextTask.pickupAddress || d?.pickupAddress,
                    },
                    {
                      label: `Drop — ${ngo?.organizationName ?? 'NGO'}`,
                      query: ngo?.mapsLink || coordsQuery(ngo?.location) || nextTask.deliveryAddress || ngo?.organizationName,
                    },
                    {
                      label: 'Your live location',
                      query: coordsQuery(nextTask.volunteerLocation),
                      live: true,
                    },
                  ]}
                  routeDestination={1}
                  routeWaypoints={[0]}
                />
              ) : (
                <p className="py-10 text-center text-sm text-text-secondary">
                  Route links appear here once you have an active task.
                </p>
              )}
            </Card>
          </div>

          <Card title={`Available Tasks — Take One (${available.length})`} className="mt-4">
            {available.length === 0 ? (
              <p className="text-sm text-text-secondary">
                No unassigned pickups right now — accepted donations appear here for you to take.
              </p>
            ) : (
              <ul className="space-y-3">
                {available.map((t) => {
                  const pickupQuery = t.mapsLink || coordsQuery(t.location) || t.pickupAddress
                  const dropQuery = t.ngo?.mapsLink || coordsQuery(t.ngo?.location) || t.ngo?.address || t.ngo?.organizationName
                  return (
                    <li key={t._id} className="flex flex-col gap-2 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text">
                          {t.foodName}{' '}
                          <span className="font-normal text-text-secondary">· {t.quantity} {t.unit}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          From: {t.pickupAddress ?? '—'} → To: {t.ngo?.organizationName ?? '—'}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {pickupQuery && (
                            <button
                              onClick={() => openGoogleMaps(pickupQuery)}
                              className="rounded-full border border-primary px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-light-green"
                            >
                              Pickup on Maps
                            </button>
                          )}
                          {dropQuery && (
                            <button
                              onClick={() => openGoogleMaps(dropQuery)}
                              className="rounded-full border border-blue-300 px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50"
                            >
                              Drop on Maps
                            </button>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => claim(t._id)}
                        disabled={claimBusy === t._id || activeTasks.length > 0}
                        title={activeTasks.length > 0 ? 'Finish your current task first' : undefined}
                        className="flex shrink-0 items-center gap-1 self-start rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-50"
                      >
                        {claimBusy === t._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Navigation className="h-3.5 w-3.5" />}
                        Take Task
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card title="Recent Tasks" className="mt-4">
            <ul className="space-y-3">
              {tasks.slice(0, 6).map((t) => (
                <li key={t._id} className="flex items-center gap-4 rounded-xl border border-slate-100 p-4">
                  <div className="flex h-12 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-light-green">
                    <CalendarClock className="h-4 w-4 text-primary" />
                    <span className="text-xs font-bold text-primary">{t.assignmentStatus.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-text">{t.donationId?.foodName ?? 'Pickup task'}</p>
                    <p className="text-xs text-text-secondary">
                      {t.pickupAddress ?? '—'} → {t.deliveryAddress ?? t.ngoId?.organizationName ?? '—'}
                    </p>
                  </div>
                  <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
                </li>
              ))}
              {tasks.length === 0 && !loading && (
                <p className="py-6 text-center text-sm text-text-secondary">No tasks yet.</p>
              )}
            </ul>
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
