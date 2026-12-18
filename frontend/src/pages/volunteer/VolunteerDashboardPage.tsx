import { useEffect, useState } from 'react'
import { Bike, CalendarClock, CheckCircle2, Clock, Loader2, MapPin, Navigation, Package, Sparkles, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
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
  const awaitingProof = tasks.filter((t) => t.assignmentStatus === 'awaiting_proof').length

  const d = nextTask?.donationId
  const ngo = nextTask?.ngoId

  const summary = [
    { icon: Package, value: String(activeTasks.length), label: 'Active Tasks', tint: 'bg-orange-100 text-orange-600' },
    { icon: CheckCircle2, value: String(completedCount), label: 'Completed', tint: 'bg-green-100 text-primary' },
    { icon: Navigation, value: `${Math.round(totalKm * 10) / 10} km`, label: 'Total Distance', tint: 'bg-blue-100 text-blue-600' },
    { icon: Clock, value: String(awaitingProof), label: 'Awaiting Proof', tint: 'bg-purple-100 text-purple-600' },
  ]

  return (
    <DashboardLayout items={volunteerNav} headerTitle="Volunteer Dashboard" headerSubtitle="Your pickups at a glance">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Hero banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
                  <Bike className="h-3.5 w-3.5" /> On the Road
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">
                  {activeTasks.length > 0 ? 'Keep the rescue moving' : 'Ready for your next pickup'}
                </h2>
                <p className="mt-1.5 max-w-lg text-sm text-white/70">
                  {activeTasks.length > 0
                    ? 'Track your active delivery and complete the OTP handover to close the loop.'
                    : 'Claim an available donation below and start delivering food to those who need it.'}
                </p>
              </div>
              <Link
                to="/volunteer/tasks"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-lime px-5 py-2.5 text-sm font-extrabold text-primary-dark shadow-lg transition hover:brightness-105 sm:self-auto"
              >
                <Navigation className="h-4 w-4" /> My Tasks
              </Link>
            </div>
          </div>

          {/* Summary strip */}
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {summary.map((s) => (
              <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 shadow-sm">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.tint}`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-text">{s.value}</p>
                  <p className="text-xs font-semibold text-text-secondary">{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {/* Next task */}
            <Card
              title="Your Next Task"
              action={nextTask && <StatusBadge status={taskStatusLabel(nextTask.assignmentStatus)} />}
            >
              {nextTask ? (
                <div className="flex items-start gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-light-green to-green-50 ring-1 ring-green-100">
                    <Package className="h-9 w-9 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-extrabold text-text">
                      {d?.foodName ?? 'Pickup'} {d ? `· ${d.quantity} ${d.unit}` : ''}
                    </p>
                    <div className="mt-3 space-y-2 text-[15px] font-medium text-text-secondary">
                      <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" /> Pickup: {nextTask.pickupAddress ?? d?.pickupAddress ?? '—'}</p>
                      <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-500" /> Deliver to: {nextTask.deliveryAddress ?? ngo?.organizationName ?? '—'}</p>
                      {nextTask.estimatedDuration != null && (
                        <p className="flex items-center gap-2"><Timer className="h-4.5 w-4.5 text-orange-500" /> Estimated Time: {nextTask.estimatedDuration} min</p>
                      )}
                    </div>
                    <Link
                      to="/volunteer/tasks"
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-secondary"
                    >
                      <Navigation className="h-4 w-4" /> View Task
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                    <Package className="h-7 w-7 text-primary" />
                  </div>
                  <p className="mt-4 text-sm font-bold text-text">No active tasks</p>
                  <p className="mt-1 max-w-xs text-xs text-text-secondary">
                    New assignments appear here automatically — or claim one from the available list below.
                  </p>
                </div>
              )}
            </Card>

            {/* Maps */}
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
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100">
                    <Navigation className="h-7 w-7 text-blue-600" />
                  </div>
                  <p className="mt-4 text-sm font-bold text-text">No route yet</p>
                  <p className="mt-1 text-xs text-text-secondary">Route links appear here once you have an active task.</p>
                </div>
              )}
            </Card>
          </div>

          {/* Available tasks */}
          <Card
            title={`Available Tasks — Take One (${available.length})`}
            className="mt-4"
            action={available.length > 0 && activeTasks.length === 0 && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" /> First come, first served
              </span>
            )}
          >
            {available.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100">
                  <CheckCircle2 className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">All caught up</p>
                <p className="mt-1 text-xs text-text-secondary">New unassigned pickups will appear here.</p>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {available.map((t) => {
                  const pickupQuery = t.mapsLink || coordsQuery(t.location) || t.pickupAddress
                  const dropQuery = t.ngo?.mapsLink || coordsQuery(t.ngo?.location) || t.ngo?.address || t.ngo?.organizationName
                  return (
                    <li key={t._id} className="flex flex-col rounded-2xl border border-line bg-background p-4 transition hover:border-primary/30 hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-light-green">
                            <Package className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-text">
                              {t.foodName}{' '}
                              <span className="font-normal text-text-secondary">· {t.quantity} {t.unit}</span>
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                              <MapPin className="h-3 w-3" /> {t.pickupAddress ?? '—'}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                              <Navigation className="h-3 w-3 text-blue-500" /> To: {t.ngo?.organizationName ?? '—'}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {pickupQuery && (
                          <button
                            onClick={() => openGoogleMaps(pickupQuery)}
                            className="rounded-full border border-primary px-3 py-1.5 text-[11px] font-bold text-primary transition hover:bg-light-green"
                          >
                            Pickup on Maps
                          </button>
                        )}
                        {dropQuery && (
                          <button
                            onClick={() => openGoogleMaps(dropQuery)}
                            className="rounded-full border border-blue-300 px-3 py-1.5 text-[11px] font-bold text-blue-600 transition hover:bg-blue-50"
                          >
                            Drop on Maps
                          </button>
                        )}
                      </div>
                      <button
                        onClick={() => claim(t._id)}
                        disabled={claimBusy === t._id || activeTasks.length > 0}
                        title={activeTasks.length > 0 ? 'Finish your current task first' : undefined}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary disabled:opacity-50"
                      >
                        {claimBusy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                        {activeTasks.length > 0 ? 'Finish current task first' : 'Take Task'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {/* Recent tasks */}
          <Card title="Recent Tasks" className="mt-4">
            <ul className="space-y-3">
              {tasks.slice(0, 6).map((t) => (
                <li key={t._id} className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md">
                  <div className="flex h-12 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-light-green">
                    <CalendarClock className="h-4 w-4 text-primary" />
                    <span className="mt-0.5 text-[10px] font-bold capitalize text-primary">{t.assignmentStatus.replace(/_/g, ' ')}</span>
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
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light-green">
                    <CalendarClock className="h-6 w-6 text-primary" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-text">No tasks yet</p>
                  <p className="text-xs text-text-secondary">Your pickup history will show up here.</p>
                </div>
              )}
            </ul>
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
