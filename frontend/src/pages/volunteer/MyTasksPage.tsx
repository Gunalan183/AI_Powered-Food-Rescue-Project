import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2, MapPin, Truck, XCircle } from 'lucide-react'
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
  const done = tasks.filter((t) => !ACTIVE.includes(t.assignmentStatus))
  const firstActiveId = active[0]?._id

  const renderTask = (t: PickupTask) => {
    const d = t.donationId
    const milestone = MILESTONES[t.assignmentStatus]
    const canReject = ['assigned', 'accepted'].includes(t.assignmentStatus)
    return (
      <li key={t._id} className="rounded-xl border border-slate-100 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text">
              {d?.foodName ?? 'Pickup task'}{' '}
              <span className="font-normal text-text-secondary">
                {d ? `· ${d.quantity} ${d.unit}` : ''}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">
              From: {t.pickupAddress ?? d?.pickupAddress ?? '—'}
            </p>
            <p className="text-xs text-text-secondary">
              To: {t.deliveryAddress ?? t.ngoId?.organizationName ?? '—'}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {t.estimatedDistance != null ? `~${t.estimatedDistance} km (straight-line) · ` : ''}
              {t.estimatedDuration != null ? `~${t.estimatedDuration} min` : ''}
            </p>
          </div>
          <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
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
            {t.routeInfo?.source === 'osrm' && t.routeInfo.roadDistanceKm != null && (
              <p className="mt-1.5 text-xs text-text-secondary">
                Road route: {t.routeInfo.roadDistanceKm} km · ~{t.routeInfo.durationMin} min
                {t.routeInfo.straightLineKm != null && ` · straight-line ${t.routeInfo.straightLineKm} km`}
              </p>
            )}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {['accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'awaiting_proof'].includes(t.assignmentStatus) && (
            <button
              onClick={() => toggleShareLocation(t._id)}
              className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${
                sharingTask === t._id
                  ? 'bg-red-100 text-red-600 hover:bg-red-50'
                  : 'border border-primary text-primary hover:bg-light-green'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              {sharingTask === t._id ? 'Stop Sharing' : 'Share Live Location'}
            </button>
          )}
          {t.assignmentStatus === 'assigned' && (
            <>
              <button
                onClick={() => act(t._id, 'accepted')}
                disabled={busy === t._id}
                className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
              >
                {busy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Accept
              </button>
              <button
                onClick={() => act(t._id, 'rejected')}
                disabled={busy === t._id}
                className="flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" /> Decline
              </button>
            </>
          )}
          {milestone && (
            <button
              onClick={() => act(t._id, milestone.status)}
              disabled={busy === t._id}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
            >
              {busy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-3.5 w-3.5" />}
              {milestone.label}
            </button>
          )}
          {t.assignmentStatus === 'awaiting_proof' && (
            <div className="mt-3 w-full rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-bold text-amber-800">Delivery Proof Required</p>
              <p className="mt-0.5 text-[11px] text-amber-700">
                Ask the recipient (donor/NGO) for the 6-digit OTP, or upload a handover photo.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={proofOtp[t._id] ?? ''}
                  onChange={(e) => setProofOtp((s) => ({ ...s, [t._id]: e.target.value.replace(/\D/g, '') }))}
                  className="w-32 rounded-lg border border-slate-200 bg-card px-3 py-1.5 text-sm outline-none focus:border-primary"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProofPhoto((s) => ({ ...s, [t._id]: e.target.files?.[0] ?? null }))}
                  className="max-w-40 text-xs text-text-secondary file:mr-2 file:rounded-full file:border-0 file:bg-light-green file:px-3 file:py-1 file:text-xs file:font-semibold file:text-primary"
                />
                <button
                  onClick={() => verifyDelivery(t._id)}
                  disabled={busy === t._id || (!proofOtp[t._id] && !proofPhoto[t._id])}
                  className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
                >
                  {busy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  Confirm Delivery
                </button>
              </div>
            </div>
          )}
          {canReject && t.assignmentStatus === 'accepted' && (
            <button
              onClick={() => act(t._id, 'rejected')}
              disabled={busy === t._id}
              className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              Decline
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
          <Card title={`Active Tasks (${active.length})`}>
            {active.length === 0 ? (
              <p className="text-sm text-text-secondary">No active tasks right now.</p>
            ) : (
              <ul className="space-y-3">{active.map(renderTask)}</ul>
            )}
          </Card>
          <Card title={`Available Tasks (${available.length})`}>
            {available.length === 0 ? (
              <p className="text-sm text-text-secondary">
                No unassigned pickups right now — accepted donations appear here for you to claim.
              </p>
            ) : (
              <ul className="space-y-3">
                {available.map((t) => {
                  const pickupQuery = t.mapsLink || coordsQuery(t.location) || t.pickupAddress
                  const dropQuery = t.ngo?.mapsLink || coordsQuery(t.ngo?.location) || t.ngo?.address || t.ngo?.organizationName
                  return (
                    <li key={t._id} className="rounded-xl border border-slate-100 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text">
                            {t.foodName}{' '}
                            <span className="font-normal text-text-secondary">· {t.quantity} {t.unit}</span>
                          </p>
                          <p className="mt-0.5 text-xs text-text-secondary">
                            From: {t.pickupAddress ?? '—'}
                          </p>
                          <p className="text-xs text-text-secondary">
                            To: {t.ngo?.organizationName ?? '—'}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {t.foodCategory ?? ''}
                            {t.urgencyLevel ? ` · ${t.urgencyLevel} urgency` : ''}
                            {t.freshnessScore != null ? ` · freshness ${t.freshnessScore}%` : ''}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {pickupQuery && (
                              <button
                                onClick={() => openGoogleMaps(pickupQuery)}
                                className="rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-light-green"
                              >
                                Pickup on Maps
                              </button>
                            )}
                            {dropQuery && (
                              <button
                                onClick={() => openGoogleMaps(dropQuery)}
                                className="rounded-full border border-blue-300 px-4 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                              >
                                Drop on Maps
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => claim(t._id)}
                          disabled={claimBusy === t._id || active.length > 0}
                          title={active.length > 0 ? 'Finish your current task first' : undefined}
                          className="flex shrink-0 items-center gap-1 self-start rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-50"
                        >
                          {claimBusy === t._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-3.5 w-3.5" />}
                          Claim Task
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
          {done.length > 0 && (
            <Card title="Completed">
              <ul className="space-y-3">{done.map(renderTask)}</ul>
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}
