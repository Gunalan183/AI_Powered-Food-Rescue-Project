import { useCallback, useEffect, useState } from 'react'
import { Boxes, Building2, CheckCircle2, Clock, Eye, Gift, Loader2, RefreshCw, X } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatCard } from '../../components/common/StatCard'
import { StatusBadge } from '../../components/common/StatusBadge'
import { AssessmentResult } from '../../components/common/AssessmentResult'
import { matchingApi, donationApi, type Donation, type FoodAssessment, type NgoMatch } from '../../services/api'
import {
  CANCELLABLE_STATUSES,
  DONATION_STATUS_OPTIONS,
  donationStatusLabel,
  formatDate,
} from '../../utils/donationStatus'
import { openGoogleMaps } from '../../utils/googleMaps'
import { donorNav } from '../../routes/nav'

const ACTIVE_STATUSES = ['pending_assessment', 'available', 'matched', 'accepted', 'volunteer_assigned', 'pickup_in_progress', 'picked_up']
const DONE_STATUSES = ['delivered', 'completed']

export function MyDonationsPage() {
  const [donations, setDonations] = useState<Donation[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState<Donation | null>(null)
  const [assessment, setAssessment] = useState<FoodAssessment | null>(null)
  const [assessing, setAssessing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [matches, setMatches] = useState<NgoMatch[] | null>(null)
  const [matchesLoading, setMatchesLoading] = useState(false)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await donationApi.listMine({
        q: query || undefined,
        status: status || undefined,
        limit: 50,
      })
      setDonations(res.donations)
      setTotal(res.pagination.total)
    } catch {
      setError('Could not load donations. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }, [query, status])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  useEffect(() => {
    setAssessment(null)
    setMatches(null)
    if (!selected?._id) return
    donationApi.getAssessment(selected._id).then(setAssessment).catch(() => setAssessment(null))
  }, [selected?._id])

  const loadMatches = async (donationId: string) => {
    setMatchesLoading(true)
    try {
      const res = await matchingApi.suggestNGOs(donationId)
      setMatches(res.matches)
    } catch {
      alert('Could not load NGO matches')
    } finally {
      setMatchesLoading(false)
    }
  }

  const findNGOs = async () => {
    if (!selected) return
    await loadMatches(selected._id)
  }

  const findNGOsFor = (d: Donation) => {
    setSelected(d)
    setMatches(null)
    void loadMatches(d._id)
  }

  const confirmMatch = async (ngoId: string) => {
    if (!selected) return
    setConfirmingId(ngoId)
    try {
      const res = await matchingApi.confirmMatch(selected._id, ngoId)
      setSelected(res.donation)
      setMatches(null)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Match failed')
    } finally {
      setConfirmingId(null)
    }
  }

  const reassess = async () => {
    if (!selected) return
    setAssessing(true)
    try {
      const res = await donationApi.assess(selected._id)
      setSelected(res.donation)
      setAssessment(res.assessment)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Assessment failed')
    } finally {
      setAssessing(false)
    }
  }

  const stats = {
    total: donations.length,
    active: donations.filter((d) => ACTIVE_STATUSES.includes(d.status)).length,
    completed: donations.filter((d) => DONE_STATUSES.includes(d.status)).length,
    rescuedKg: donations
      .filter((d) => DONE_STATUSES.includes(d.status))
      .reduce((sum, d) => sum + (d.unit === 'kg' ? d.quantity : 0), 0),
  }

  const cancel = async (id: string) => {
    setCancelling(true)
    try {
      await donationApi.cancel(id)
      setSelected(null)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Cancel failed')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <DashboardLayout items={donorNav} headerTitle="My Donations" headerSubtitle="Manage your food donations">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Gift} value={String(total)} label="Total Donations" theme="green" />
        <StatCard icon={Clock} value={String(stats.active)} label="Active" theme="blue" />
        <StatCard icon={CheckCircle2} value={String(stats.completed)} label="Completed" theme="purple" />
        <StatCard icon={Boxes} value={`${stats.rescuedKg} kg`} label="Food Rescued" theme="orange" />
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search donations..."
            className="w-full rounded-xl border border-slate-200 py-2.5 px-4 text-sm outline-none focus:border-primary sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setStatus('')}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === '' ? 'bg-primary text-white' : 'bg-slate-100 text-text-secondary hover:bg-slate-200'}`}
            >
              All
            </button>
            {DONATION_STATUS_OPTIONS.map((s) => (
              <button
                key={s.value}
                onClick={() => setStatus(s.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === s.value ? 'bg-primary text-white' : 'bg-slate-100 text-text-secondary hover:bg-slate-200'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : error ? (
          <p className="py-10 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="pb-3 pr-4 font-semibold">Donation</th>
                  <th className="pb-3 pr-4 font-semibold">Category</th>
                  <th className="pb-3 pr-4 font-semibold">Quantity</th>
                  <th className="pb-3 pr-4 font-semibold">Prepared</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-text">{d.foodName}</p>
                      <p className="text-xs text-text-secondary">{d._id.slice(-6).toUpperCase()}</p>
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">{d.foodCategory}</td>
                    <td className="py-3 pr-4 font-medium text-text">{d.quantity} {d.unit}</td>
                    <td className="py-3 pr-4 text-text-secondary">{formatDate(d.preparationDate)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={donationStatusLabel(d.status)} /></td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        {d.status === 'available' && (
                          <button
                            onClick={() => findNGOsFor(d)}
                            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-secondary"
                          >
                            <Building2 className="h-3.5 w-3.5" /> Find NGO
                          </button>
                        )}
                        <button
                          onClick={() => setSelected(d)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-light-green"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {donations.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-text-secondary">
                      No donations found.{' '}
                      <a href="/add-donation" className="font-semibold text-primary">Add your first donation</a>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSelected(null)}>
          <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ${matches ? 'max-w-2xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-text">{selected.foodName}</h3>
                <p className="text-xs text-text-secondary">{selected._id}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg p-1 text-text-secondary hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {selected.image && (
              <img src={selected.image} alt={selected.foodName} className="mt-4 max-h-48 w-full rounded-xl object-cover" />
            )}

            {/* Status + meta badges */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={donationStatusLabel(selected.status)} />
              {selected.urgencyLevel && (
                <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                  {selected.urgencyLevel} urgency
                </span>
              )}
              {selected.safeHandlingStatus && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-text-secondary">
                  Handling: {selected.safeHandlingStatus}
                </span>
              )}
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-text-secondary">
                Listed {formatDate(selected.createdAt)}
              </span>
            </div>

            {/* Details grid — every field visible */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 p-4 sm:grid-cols-3">
              {[
                ['Category', selected.foodCategory],
                ['Quantity', `${selected.quantity} ${selected.unit}`],
                ['Food type', selected.foodType === 'vegetarian' ? 'Vegetarian' : 'Non-Vegetarian'],
                ['Prepared', `${formatDate(selected.preparationDate)} at ${selected.preparationTime}`],
                ['Storage', selected.storageCondition],
                ['Freshness', selected.freshnessScore != null ? `${selected.freshnessScore}%` : 'Pending AI assessment'],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">{k}</p>
                  <p className="mt-0.5 text-sm font-semibold text-text">{v}</p>
                </div>
              ))}
            </div>

            {/* Pickup location card */}
            <div className="mt-3 rounded-xl border border-slate-100 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Pickup Location</p>
              <p className="mt-1 text-sm font-semibold text-text">{selected.pickupAddress || '—'}</p>
              {selected.mapsLink && (
                <button
                  onClick={() => openGoogleMaps(selected.mapsLink!)}
                  className="mt-2 rounded-full border border-primary px-3 py-1 text-[11px] font-semibold text-primary hover:bg-light-green"
                >
                  Open in Google Maps
                </button>
              )}
            </div>

            {selected.description && (
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-text-secondary">{selected.description}</p>
            )}
            <div className="mt-4 rounded-xl border border-slate-100 p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                AI Food Assessment
              </p>
              {assessment ? (
                <AssessmentResult assessment={assessment} />
              ) : (
                <p className="text-xs text-text-secondary">No assessment recorded yet.</p>
              )}
            </div>
            {selected.status === 'available' && (
              <div className="mt-4 rounded-xl border border-primary/20 bg-light-green/50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-text">Smart NGO Matching</p>
                    <p className="text-xs text-text-secondary">
                      Ranked by distance, capacity, requirements, availability and freshness.
                    </p>
                  </div>
                  {!matches && (
                    <button
                      onClick={findNGOs}
                      disabled={matchesLoading}
                      className="shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
                    >
                      {matchesLoading ? 'Finding...' : 'Find NGOs'}
                    </button>
                  )}
                </div>
                {matches && (
                  <ul className="mt-3 space-y-2">
                    {matches.length === 0 && (
                      <li className="text-xs text-text-secondary">No eligible NGOs found right now.</li>
                    )}
                    {matches.map((m) => (
                      <li key={m.ngo._id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 shadow-sm">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-text">{m.ngo.organizationName}</p>
                          <p className="text-xs text-text-secondary">
                            {m.distanceKm != null ? `${m.distanceKm} km away` : 'Distance unknown'}
                            {m.ngo.serviceRadius ? ` · serves ${m.ngo.serviceRadius} km` : ''}
                            {m.ngo.receivingCapacity ? ` · cap ${m.ngo.receivingCapacity}` : ''}
                          </p>
                          <div className="mt-1.5 flex gap-1">
                            {Object.entries(m.breakdown).map(([k, f]) => (
                              <span
                                key={k}
                                title={`${k}: ${(f.score * 100).toFixed(0)}%`}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-text-secondary"
                              >
                                {k.slice(0, 4)} {Math.round(f.score * 100)}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                            {m.matchScore}%
                          </span>
                          <button
                            onClick={() => confirmMatch(m.ngo._id)}
                            disabled={confirmingId === m.ngo._id}
                            className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
                          >
                            {confirmingId === m.ngo._id ? '...' : 'Match'}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <div className="mt-5 flex gap-3">
              {selected.image && ['pending_assessment', 'available'].includes(selected.status) && (
                <button
                  onClick={reassess}
                  disabled={assessing}
                  className="flex items-center justify-center gap-2 rounded-full border border-primary px-4 py-2.5 text-sm font-semibold text-primary hover:bg-light-green disabled:opacity-60"
                >
                  {assessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  {assessing ? 'Assessing...' : 'Run AI Assessment'}
                </button>
              )}
              {CANCELLABLE_STATUSES.includes(selected.status) && (
                <button
                  onClick={() => cancel(selected._id)}
                  disabled={cancelling}
                  className="flex-1 rounded-full border border-red-200 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Donation'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
