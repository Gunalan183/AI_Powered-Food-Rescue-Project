import { useCallback, useEffect, useState } from 'react'
import { Loader2, Truck, UserCheck } from 'lucide-react'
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

  return (
    <DashboardLayout items={ngoNav} headerTitle="Request Pickup" headerSubtitle="Assign volunteers to accepted donations">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-4">
          <Card title="Accepted Donations Awaiting Pickup">
            {accepted.length === 0 ? (
              <p className="text-sm text-text-secondary">
                No accepted donations need a pickup right now.
              </p>
            ) : (
              <ul className="space-y-3">
                {accepted.map((d) => (
                  <li key={d.donationId} className="rounded-xl border border-slate-100 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-text">
                          {d.foodName} <span className="font-normal text-text-secondary">· {d.quantity} {d.unit}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {d.foodCategory}
                          {d.pickupAddress ? ` · Pickup: ${d.pickupAddress}` : ''}
                          {d.preparationDate ? ` · Prepared ${formatDate(d.preparationDate)}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => findVolunteers(d.donationId)}
                        disabled={suggesting === d.donationId}
                        className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
                      >
                        {suggesting === d.donationId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />}
                        Find Volunteers
                      </button>
                    </div>
                    {suggestions[d.donationId] && (
                      <ul className="mt-3 space-y-2">
                        {suggestions[d.donationId].length === 0 && (
                          <li className="text-xs text-text-secondary">No available volunteers found.</li>
                        )}
                        {suggestions[d.donationId].map((m) => (
                          <li key={m.volunteer._id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-text">
                                {m.volunteer.name ?? `${m.volunteer.vehicleType} volunteer`}
                              </p>
                              <p className="text-xs text-text-secondary">
                                {m.volunteer.vehicleType} · {m.volunteer.availabilityStatus}
                                {m.volunteer.phone ? ` · ${m.volunteer.phone}` : ''}
                                {m.volunteer.email ? ` · ${m.volunteer.email}` : ''}
                              </p>
                              <p className="text-xs text-text-secondary">
                                {m.distanceKm != null ? `${m.distanceKm} km away (straight-line) · ` : ''}
                                {Object.entries(m.breakdown)
                                  .map(([k, f]) => `${k} ${Math.round(f.score * 100)}`)
                                  .join(' · ')}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                                {m.score}%
                              </span>
                              <button
                                onClick={() => assign(d.donationId, m.volunteer.userId)}
                                disabled={assigning === d.donationId}
                                className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
                              >
                                {assigning === d.donationId ? '...' : 'Assign'}
                              </button>
                            </div>
                          </li>
                        ))}
                        <li>
                          <button
                            onClick={() => assign(d.donationId)}
                            disabled={assigning === d.donationId}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Or auto-assign best match
                          </button>
                        </li>
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Active Pickup Tasks">
            {tasks.filter((t) => !['completed', 'cancelled', 'rejected'].includes(t.assignmentStatus)).length === 0 ? (
              <p className="text-sm text-text-secondary">No active pickup tasks.</p>
            ) : (
              <ul className="space-y-3">
                {tasks
                  .filter((t) => !['completed', 'cancelled', 'rejected'].includes(t.assignmentStatus))
                  .map((t) => (
                    <li key={t._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text">
                          {t.donationId?.foodName ?? 'Pickup'}{' '}
                          <span className="font-normal text-text-secondary">
                            {t.donationId ? `· ${t.donationId.quantity} ${t.donationId.unit}` : ''}
                          </span>
                        </p>
                        <p className="text-xs text-text-secondary">
                          {t.volunteerId?.name ?? 'Unassigned'} · {t.pickupAddress ?? ''}
                        </p>
                        {t.assignmentStatus === 'awaiting_proof' && t.deliveryProof?.otp && (
                          <p className="mt-1 text-xs font-semibold text-amber-700">
                            Delivery OTP: <span className="font-mono tracking-widest">{t.deliveryProof.otp}</span> — share with the volunteer
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Truck className="h-4 w-4 text-text-secondary" />
                        <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </DashboardLayout>
  )
}
