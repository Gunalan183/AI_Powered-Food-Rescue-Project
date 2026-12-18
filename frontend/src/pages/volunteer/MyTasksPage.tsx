import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Bike, CheckCircle2, Loader2, MapPin, Navigation, Package, Share2, Truck, XCircle } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { pickupApi, type AvailableTask, type PickupTask } from '../../services/api'
import { GoogleMapsPanel } from '../../components/maps/GoogleMapsPanel'
import { coordsQuery, openGoogleMaps } from '../../utils/googleMaps'
import { emitLocationUpdate } from '../../services/socket'
import { taskStatusLabel, TASK_FLOW } from '../../utils/taskStatus'
import { volunteerNav } from '../../routes/nav'

const ACTIVE: string[] = TASK_FLOW.filter((s) => s !== 'completed')

// Volunteer-facing milestone actions. The backend accepts any forward jump in
// TASK_FLOW, so each button can skip intermediate granular statuses.
const MILESTONES: Record<string, { label: string; status: string }> = {
  accepted: { label: 'Pickup Completed', status: 'food_collected' },
  going_to_pickup: { label: 'Pickup Completed', status: 'food_collected' },
  arrived_at_pickup: { label: 'Pickup Completed', status: 'food_collected' },
  food_collected: { label: 'Reached NGO Location', status: 'awaiting_proof' },
  going_to_ngo: { label: 'Reached NGO Location', status: 'awaiting_proof' },
  delivered: { label: 'Delivery Complete', status: 'completed' },
}

export function MyTasksPage() {
  const [tasks, setTasks] = useState<PickupTask[]>([])
  const [available, setAvailable] = useState<AvailableTask[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [claimBusy, setClaimBusy] = useState<string | null>(null)
  const [proofOtp, setProofOtp] = useState<Record<string, string>>({})
  const [proofPhoto, setProofPhoto] = useState<Record<string, File | null>>({})
  const [proofOpen, setProofOpen] = useState<string | null>(null)
  const [sharingTask, setSharingTask] = useState<string | null>(null)
  const [shareError, setShareError] = useState('')
  const watchRef = useRef<number | null>(null)
  const lastEmitRef = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [mine, avail] = await Promise.all([
        pickupApi.listMine({ limit: 50 }),
        pickupApi.listAvailable().catch(() => [] as AvailableTask[]),
      ])
      setTasks(mine.tasks)
      setAvailable(avail)
    } catch {
      // leave empty
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    return () => {
      if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current)
    }
  }, [load])

  const toggleShareLocation = (taskId: string) => {
    if (watchRef.current != null) {
      navigator.geolocation.clearWatch(watchRef.current)
      watchRef.current = null
      setSharingTask(null)
      return
    }
    if (!navigator.geolocation) {
      setShareError('Geolocation is not supported by this browser')
      return
    }
    setShareError('')
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now()
        if (now - lastEmitRef.current < 5000) return // throttle to 1 update / 5s
        lastEmitRef.current = now
        emitLocationUpdate(taskId, pos.coords.latitude, pos.coords.longitude)
      },
      (err) => setShareError(err.message),
      { enableHighAccuracy: true, maximumAge: 5000 },
    )
    setSharingTask(taskId)
  }

  const act = async (id: string, status: string) => {
    setBusy(id)
    try {
      await pickupApi.updateStatus(id, status)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Update failed')
    } finally {
      setBusy(null)
    }
  }

  const verifyDelivery = async (id: string) => {
    setBusy(id)
    try {
      await pickupApi.verifyDelivery(id, {
        otp: proofOtp[id] || undefined,
        photo: proofPhoto[id] || null,
      })
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Verification failed')
    } finally {
      setBusy(null)
    }
  }

  const claim = async (donationId: string) => {
    setClaimBusy(donationId)
    try {
      await pickupApi.claim(donationId)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Could not claim this task')
    } finally {
      setClaimBusy(null)
    }
  }

  const active = tasks.filter((t) => ACTIVE.includes(t.assignmentStatus))
  const firstActiveId = active[0]?._id
  const proofTask = proofOpen ? tasks.find((t) => t._id === proofOpen) ?? null : null

  const renderTask = (t: PickupTask) => {
    const d = t.donationId
    const milestone = MILESTONES[t.assignmentStatus]
    const canReject = ['assigned', 'accepted'].includes(t.assignmentStatus)
    const isActiveCard = t._id === firstActiveId || ACTIVE.includes(t.assignmentStatus)
    return (
      <li
        key={t._id}
        className={`rounded-2xl border p-4 shadow-sm transition sm:p-5 ${
          t._id === firstActiveId
            ? 'border-primary/40 bg-green-50/60'
            : isActiveCard
              ? 'border-line bg-card'
              : 'border-line bg-background opacity-90'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${t._id === firstActiveId ? 'bg-primary' : 'bg-light-green'}`}>
              <Package className={`h-6 w-6 ${t._id === firstActiveId ? 'text-white' : 'text-primary'}`} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-extrabold text-text">
                  {d?.foodName ?? 'Pickup task'}{' '}
                  <span className="font-semibold text-text-secondary">
                    {d ? `· ${d.quantity} ${d.unit}` : ''}
                  </span>
                </p>
                {t._id === firstActiveId && (
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                    Up next
                  </span>
                )}
              </div>
              <div className="mt-1.5 space-y-1 text-sm text-text-secondary">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                  From: {t.pickupAddress ?? d?.pickupAddress ?? '—'}
                </p>
                <p className="flex items-center gap-1.5">
                  <Navigation className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                  To: {t.deliveryAddress ?? t.ngoId?.organizationName ?? '—'}
                </p>
              </div>
              <p className="mt-1.5 text-xs font-medium text-text-secondary">
                {t.estimatedDistance != null ? `~${t.estimatedDistance} km` : ''}
                {t.estimatedDistance != null && t.estimatedDuration != null ? ' · ' : ''}
                {t.estimatedDuration != null ? `~${t.estimatedDuration} min` : ''}
                {t.routeInfo?.source === 'osrm' && t.routeInfo.roadDistanceKm != null && (
                  <span className="text-text-secondary"> · road {t.routeInfo.roadDistanceKm} km</span>
                )}
              </p>
            </div>
          </div>
          <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
        </div>

        {/* Route visual */}
        <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-text-secondary">
          <span className="flex items-center gap-1 rounded-full bg-light-green px-2.5 py-1 text-primary">
            <MapPin className="h-3 w-3" /> Pickup
          </span>
          <ArrowRight className="h-4 w-4 text-primary/50" />
          <span className="flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-blue-600">
            <MapPin className="h-3 w-3" /> {t.ngoId?.organizationName ?? 'NGO'}
          </span>
        </div>

        {t._id === firstActiveId && (
          <div className="mt-3">
            <GoogleMapsPanel
              points={[
                {
                  label: `Pickup — ${t.donorId?.name ?? 'Donor'}`,
                  query: t.donationId?.mapsLink || coordsQuery(t.donationId?.location) || t.pickupAddress || t.donationId?.pickupAddress,
                },
                {
                  label: `Drop — ${t.ngoId?.organizationName ?? 'NGO'}`,
                  query: t.ngoId?.mapsLink || coordsQuery(t.ngoId?.location) || t.deliveryAddress || t.ngoId?.organizationName,
                },
                {
                  label: 'Your live location',
                  query: coordsQuery(t.volunteerLocation),
                  live: true,
                },
              ]}
              routeDestination={1}
              routeWaypoints={[0]}
            />
          </div>
        )}

        {/* Action footer — separated from content by a divider */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
          {['accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'awaiting_proof'].includes(t.assignmentStatus) && (
            <button
              onClick={() => toggleShareLocation(t._id)}
              className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                sharingTask === t._id
                  ? 'bg-red-100 text-red-600 hover:bg-red-50'
                  : 'border-2 border-primary text-primary hover:bg-light-green'
              }`}
            >
              <Share2 className="h-4 w-4" />
              {sharingTask === t._id ? 'Stop Sharing' : 'Share Live Location'}
            </button>
          )}
          {t.assignmentStatus === 'assigned' && (
            <>
              <button
                onClick={() => act(t._id, 'accepted')}
                disabled={busy === t._id}
                className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary disabled:opacity-60"
              >
                {busy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Accept
              </button>
              <button
                onClick={() => act(t._id, 'rejected')}
                disabled={busy === t._id}
                className="flex items-center gap-2 rounded-full border-2 border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                <XCircle className="h-4 w-4" /> Decline
              </button>
            </>
          )}
          {milestone && (
            <button
              onClick={() => act(t._id, milestone.status)}
              disabled={busy === t._id}
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary disabled:opacity-60"
            >
              {busy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
              {milestone.label}
            </button>
          )}
          {canReject && t.assignmentStatus === 'accepted' && (
            <button
              onClick={() => act(t._id, 'rejected')}
              disabled={busy === t._id}
              className="rounded-full border-2 border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              Decline
            </button>
          )}
          {t.assignmentStatus === 'awaiting_proof' && (
            <button
              onClick={() => setProofOpen(t._id)}
              className="flex items-center gap-2 rounded-full bg-amber-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-600"
            >
              <CheckCircle2 className="h-4 w-4" /> Verify Delivery
            </button>
          )}
        </div>
      </li>
    )
  }

  return (
    <DashboardLayout items={volunteerNav} headerTitle="My Tasks" headerSubtitle="Pickup and delivery assignments">
      {shareError && <p className="mb-3 rounded-xl bg-red-50 p-3 text-xs text-red-600">{shareError}</p>}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-4">
          {/* Hero strip */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-6 text-white shadow-xl shadow-primary/20">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/20 blur-3xl" />
            <div className="relative flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur">
                <Bike className="h-7 w-7 text-lime" />
              </div>
              <div>
                <p className="text-lg font-extrabold tracking-tight">
                  {active.length > 0 ? `${active.length} active task${active.length > 1 ? 's' : ''}` : 'No active tasks'}
                </p>
                <p className="text-sm text-white/70">
                  {active.length > 0 ? 'Work through the milestones below — proof of delivery closes each task.' : 'Claim an available pickup below to get started.'}
                </p>
              </div>
            </div>
          </div>

          <Card title={`Active Tasks (${active.length})`}>
            {active.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                  <CheckCircle2 className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">All clear</p>
                <p className="mt-1 text-xs text-text-secondary">No active tasks right now — claim one below.</p>
              </div>
            ) : (
              <ul className="space-y-4">{active.map(renderTask)}</ul>
            )}
          </Card>

          <Card title={`Available Tasks (${available.length})`}>
            {available.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100">
                  <Package className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">Nothing to claim</p>
                <p className="mt-1 text-xs text-text-secondary">
                  No unassigned pickups right now — accepted donations appear here for you to claim.
                </p>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {available.map((t) => {
                  const pickupQuery = t.mapsLink || coordsQuery(t.location) || t.pickupAddress
                  const dropQuery = t.ngo?.mapsLink || coordsQuery(t.ngo?.location) || t.ngo?.address || t.ngo?.organizationName
                  return (
                    <li key={t._id} className="flex flex-col rounded-2xl border border-line bg-card p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-light-green">
                          <Package className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-text">
                            {t.foodName}{' '}
                            <span className="font-semibold text-text-secondary">· {t.quantity} {t.unit}</span>
                          </p>
                          <div className="mt-1.5 space-y-1 text-xs text-text-secondary">
                            <p className="flex items-center gap-1.5">
                              <MapPin className="h-3 w-3 shrink-0 text-primary" /> {t.pickupAddress ?? '—'}
                            </p>
                            <p className="flex items-center gap-1.5">
                              <Navigation className="h-3 w-3 shrink-0 text-blue-500" /> To: {t.ngo?.organizationName ?? '—'}
                            </p>
                          </div>
                          <p className="mt-1.5 text-[11px] font-medium text-text-secondary">
                            {t.foodCategory ?? ''}
                            {t.urgencyLevel ? ` · ${t.urgencyLevel} urgency` : ''}
                            {t.freshnessScore != null ? ` · freshness ${t.freshnessScore}%` : ''}
                          </p>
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
                        disabled={claimBusy === t._id || active.length > 0}
                        title={active.length > 0 ? 'Finish your current task first' : undefined}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary disabled:opacity-50"
                      >
                        {claimBusy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                        {active.length > 0 ? 'Finish current task first' : 'Claim Task'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

        </div>
      )}

      {/* Delivery proof modal */}
      {proofTask && (
        <div
          className="fixed inset-0 z-50 flex animate-[fadeIn_.2s_ease-out] items-center justify-center bg-primary-dark/50 p-4 backdrop-blur-sm"
          onClick={() => setProofOpen(null)}
        >
          <div
            className="w-full max-w-md animate-[modalIn_.25s_ease-out] rounded-3xl border border-line bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100">
                  <CheckCircle2 className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-text">Confirm Delivery</h3>
                  <p className="text-xs font-medium text-text-secondary">
                    {proofTask.donationId?.foodName ?? 'Pickup task'}
                    {proofTask.donationId ? ` · ${proofTask.donationId.quantity} ${proofTask.donationId.unit}` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setProofOpen(null)}
                className="rounded-full p-1.5 text-text-secondary transition hover:bg-slate-100"
                aria-label="Close"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-amber-800">
              Ask the recipient (donor/NGO) for the 6-digit OTP, or upload a handover photo.
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-text-secondary">
                Delivery OTP
              </label>
              <input
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={proofOtp[proofTask._id] ?? ''}
                onChange={(e) => setProofOtp((s) => ({ ...s, [proofTask._id]: e.target.value.replace(/\D/g, '') }))}
                className="w-full rounded-xl border border-line bg-background px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.4em] text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-text-secondary">
                Or upload handover photo
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-background px-4 py-3.5 text-sm font-bold text-text-secondary transition hover:border-primary/50 hover:bg-light-green hover:text-primary">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setProofPhoto((s) => ({ ...s, [proofTask._id]: e.target.files?.[0] ?? null }))}
                />
                {proofPhoto[proofTask._id] ? (
                  <span className="flex items-center gap-2 text-primary">
                    <CheckCircle2 className="h-4 w-4" /> {proofPhoto[proofTask._id]!.name}
                  </span>
                ) : (
                  'Choose a photo'
                )}
              </label>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setProofOpen(null)}
                className="flex-1 rounded-full border-2 border-line px-5 py-2.5 text-sm font-bold text-text-secondary transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  verifyDelivery(proofTask._id)
                  setProofOpen(null)
                }}
                disabled={busy === proofTask._id || (!proofOtp[proofTask._id] && !proofPhoto[proofTask._id])}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/25 transition hover:bg-secondary disabled:opacity-50"
              >
                {busy === proofTask._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Confirm Delivery
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
