import { useCallback, useEffect, useState } from 'react'
import { Bike, CheckCircle2, Clock, Gift, Loader2, MapPin, Sparkles, Truck, UserCheck, Users } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { pickupApi, requestApi, type DonationRequestItem, type PickupTask, type VolunteerMatch } from '../../services/api'
import { formatDate } from '../../utils/donationStatus'
import { taskStatusLabel } from '../../utils/taskStatus'
import { ngoNav } from '../../routes/nav'

interface AcceptedDonation {
  donationId: string
  foodName: string
  quantity: number
  unit: string
  foodCategory: string
  pickupAddress?: string
  preparationDate?: string
}

const INACTIVE = ['completed', 'cancelled', 'rejected']

export function RequestPickupPage() {
  const [accepted, setAccepted] = useState<AcceptedDonation[]>([])
  const [tasks, setTasks] = useState<PickupTask[]>([])
  const [loading, setLoading] = useState(true)
  const [suggestions, setSuggestions] = useState<Record<string, VolunteerMatch[]>>({})
  const [suggesting, setSuggesting] = useState<string | null>(null)
  const [assigning, setAssigning] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [reqRes, taskRes] = await Promise.all([
        requestApi.listMine({ status: 'accepted', limit: 50 }),
        pickupApi.listMine({ limit: 50 }),
      ])
      setTasks(taskRes.tasks)
      const tasked = new Set(taskRes.tasks.map((t) => t.donationId?._id?.toString()))
      setAccepted(
        (reqRes.requests as DonationRequestItem[])
          .filter((r) => r.donationId && !tasked.has(r.donationId._id.toString()))
          .map((r) => ({
            donationId: r.donationId!._id,
            foodName: r.donationId!.foodName,
            quantity: r.donationId!.quantity,
            unit: r.donationId!.unit,
            foodCategory: r.donationId!.foodCategory,
            pickupAddress: r.donationId!.pickupAddress,
            preparationDate: r.donationId!.preparationDate,
          })),
      )
    } catch {
      // leave empty
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const findVolunteers = async (donationId: string) => {
    setSuggesting(donationId)
    try {
      const res = await pickupApi.suggest(donationId)
      setSuggestions((s) => ({ ...s, [donationId]: res.matches }))
    } catch {
      alert('Could not load volunteer suggestions')
    } finally {
      setSuggesting(null)
    }
  }

  const assign = async (donationId: string, volunteerUserId?: string) => {
    setAssigning(donationId)
    try {
      await pickupApi.assign(donationId, volunteerUserId)
      setSuggestions((s) => ({ ...s, [donationId]: [] }))
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Assignment failed')
    } finally {
      setAssigning(null)
    }
  }

  const activeTasks = tasks.filter((t) => !INACTIVE.includes(t.assignmentStatus))
  const completedCount = tasks.filter((t) => t.assignmentStatus === 'completed').length
  const awaitingProof = tasks.filter((t) => t.assignmentStatus === 'awaiting_proof').length

  const summary = [
    { icon: Gift, value: String(accepted.length), label: 'Awaiting Pickup', tint: 'bg-orange-100 text-orange-600' },
    { icon: Truck, value: String(activeTasks.length), label: 'Active Tasks', tint: 'bg-blue-100 text-blue-600' },
    { icon: Clock, value: String(awaitingProof), label: 'Awaiting Proof', tint: 'bg-purple-100 text-purple-600' },
    { icon: CheckCircle2, value: String(completedCount), label: 'Completed', tint: 'bg-green-100 text-primary' },
  ]

  return (
    <DashboardLayout items={ngoNav} headerTitle="Request Pickup" headerSubtitle="Assign volunteers to accepted donations">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Hero banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
                <Bike className="h-3.5 w-3.5" /> Pickup Coordination
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">Move donations from donor to door</h2>
              <p className="mt-1.5 max-w-lg text-sm text-white/70">
                Find the best volunteer for each accepted donation — matched by distance, vehicle, and availability.
              </p>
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

          {/* Accepted donations awaiting pickup */}
          <Card
            title="Accepted Donations Awaiting Pickup"
            className="mt-4"
            action={
              <span className="flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                <Sparkles className="h-3.5 w-3.5" /> Needs a volunteer
              </span>
            }
          >
            {accepted.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100">
                  <CheckCircle2 className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">All pickups assigned</p>
                <p className="mt-1 text-xs text-text-secondary">Accepted donations will appear here when they need a volunteer.</p>
              </div>
            ) : (
              <ul className="space-y-4">
                {accepted.map((d) => (
                  <li key={d.donationId} className="rounded-2xl border border-line bg-card p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-light-green">
                          <Gift className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-text">
                            {d.foodName} <span className="font-normal text-text-secondary">· {d.quantity} {d.unit}</span>
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-text-secondary">
                            <span>{d.foodCategory}</span>
                            {d.pickupAddress && (
                              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{d.pickupAddress}</span>
                            )}
                            {d.preparationDate && <span>· Prepared {formatDate(d.preparationDate)}</span>}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => findVolunteers(d.donationId)}
                        disabled={suggesting === d.donationId}
                        className="flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary disabled:opacity-60"
                      >
                        {suggesting === d.donationId ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
                        {suggesting === d.donationId ? 'Finding…' : 'Find Volunteers'}
                      </button>
                    </div>

                    {/* Volunteer suggestions */}
                    {suggestions[d.donationId] && (
                      <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 p-3.5">
                        <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-secondary">
                          <Users className="h-3.5 w-3.5" /> Suggested Volunteers
                        </p>
                        {suggestions[d.donationId].length === 0 ? (
                          <p className="py-4 text-center text-xs text-text-secondary">No available volunteers found right now.</p>
                        ) : (
                          <ul className="space-y-2.5">
                            {suggestions[d.donationId].map((m, idx) => (
                              <li key={m.volunteer._id} className="flex flex-col gap-3 rounded-xl border border-green-200/60 bg-card p-3.5 shadow-sm transition hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="relative shrink-0">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary font-bold text-white">
                                      {(m.volunteer.name ?? 'V').charAt(0).toUpperCase()}
                                    </div>
                                    {idx === 0 && (
                                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-lime text-[10px] font-extrabold text-primary-dark ring-2 ring-card">
                                        1
                                      </span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="truncate text-sm font-bold text-text">
                                        {m.volunteer.name ?? `${m.volunteer.vehicleType} volunteer`}
                                      </p>
                                      <span className="inline-flex items-center gap-1 rounded-full bg-light-green px-2 py-0.5 text-[10px] font-bold capitalize text-primary">
                                        <Bike className="h-3 w-3" /> {m.volunteer.vehicleType}
                                      </span>
                                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-primary">
                                        {m.volunteer.availabilityStatus}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-text-secondary">
                                      {m.distanceKm != null ? `${m.distanceKm} km away` : 'Location unknown'}
                                      {m.volunteer.phone ? ` · ${m.volunteer.phone}` : ''}
                                      {m.volunteer.email ? ` · ${m.volunteer.email}` : ''}
                                    </p>
                                    <div className="mt-1.5 flex flex-wrap gap-1">
                                      {Object.entries(m.breakdown).map(([k, f]) => (
                                        <span key={k} className="rounded-md bg-background px-1.5 py-0.5 text-[10px] font-semibold text-text-secondary">
                                          {k} {Math.round(f.score * 100)}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                  <div className="text-right">
                                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-green-100">
                                      <div className="h-full rounded-full bg-primary" style={{ width: `${m.score}%` }} />
                                    </div>
                                    <p className="mt-1 text-xs font-extrabold text-primary">{m.score}% match</p>
                                  </div>
                                  <button
                                    onClick={() => assign(d.donationId, m.volunteer.userId)}
                                    disabled={assigning === d.donationId}
                                    className="rounded-full bg-primary-dark px-4 py-2 text-xs font-bold text-white transition hover:bg-primary disabled:opacity-60"
                                  >
                                    {assigning === d.donationId ? 'Assigning…' : 'Assign'}
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                        <button
                          onClick={() => assign(d.donationId)}
                          disabled={assigning === d.donationId}
                          className="mt-3 text-xs font-bold text-primary hover:underline disabled:opacity-60"
                        >
                          Or auto-assign best match
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Active pickup tasks */}
          <Card title="Active Pickup Tasks" className="mt-4">
            {activeTasks.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light-green">
                  <Truck className="h-6 w-6 text-primary" />
                </div>
                <p className="mt-3 text-sm font-semibold text-text">No active tasks</p>
                <p className="text-xs text-text-secondary">Assigned pickups will appear here.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {activeTasks.map((t) => (
                  <li key={t._id} className="flex flex-col gap-3 rounded-2xl border border-line bg-background p-4 transition hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-light-green">
                        <Truck className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-text">
                          {t.donationId?.foodName ?? 'Pickup'}{' '}
                          <span className="font-normal text-text-secondary">
                            {t.donationId ? `· ${t.donationId.quantity} ${t.donationId.unit}` : ''}
                          </span>
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                          <MapPin className="h-3 w-3" /> {t.pickupAddress ?? ''}
                        </p>
                        <p className="text-xs text-text-secondary">Volunteer: {t.volunteerId?.name ?? 'Unassigned'}</p>
                        {t.assignmentStatus === 'awaiting_proof' && t.deliveryProof?.otp && (
                          <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5">
                            <span className="text-[11px] font-bold text-amber-800">Delivery OTP:</span>
                            <span className="font-mono text-sm font-extrabold tracking-widest text-text">{t.deliveryProof.otp}</span>
                            <span className="text-[10px] text-amber-700">share with volunteer</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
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
