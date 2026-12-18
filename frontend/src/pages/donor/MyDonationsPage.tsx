import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, Building2, CheckCircle2, Clock, Eye, Gift, Loader2, RefreshCw, X } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { AssessmentResult } from '../../components/common/AssessmentResult'
import { matchingApi, donationApi, requestApi, type Donation, type DonationRequestItem, type FoodAssessment, type NgoMatch } from '../../services/api'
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
  const [donationRequests, setDonationRequests] = useState<DonationRequestItem[]>([])
  const [respondingReq, setRespondingReq] = useState<string | null>(null)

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
    setDonationRequests([])
    if (!selected?._id) return
    donationApi.getAssessment(selected._id).then(setAssessment).catch(() => setAssessment(null))
    requestApi
      .listMine({ limit: 50 })
      .then((res) => setDonationRequests(res.requests.filter((r) => r.donationId?._id === selected._id)))
      .catch(() => setDonationRequests([]))
  }, [selected?._id])

  const respondToRequest = async (id: string, action: 'accept' | 'reject') => {
    setRespondingReq(id)
    try {
      const res = await requestApi.respond(id, action)
      setSelected(res.donation)
      setDonationRequests((prev) => prev.map((r) => (r._id === id ? { ...r, status: action === 'accept' ? 'accepted' : 'rejected', respondedAt: new Date().toISOString() } : r)))
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Action failed')
    } finally {
      setRespondingReq(null)
    }
  }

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

  const heroStats = [
    { icon: Gift, value: String(total), label: 'Total Donations', sub: 'all time' },
    { icon: Clock, value: String(stats.active), label: 'Active', sub: 'in progress' },
    { icon: CheckCircle2, value: String(stats.completed), label: 'Completed', sub: 'delivered' },
    { icon: Boxes, value: `${stats.rescuedKg} kg`, label: 'Food Rescued', sub: 'completed donations' },
  ]

  return (
    <DashboardLayout items={donorNav} headerTitle="My Donations" headerSubtitle="Manage your food donations">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" /> Your Donations
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">Every meal you rescue matters</h2>
            <p className="mt-1.5 max-w-md text-sm text-white/70">
              Track donations from AI assessment to doorstep delivery — and match surplus with nearby NGOs.
            </p>
          </div>
          <Link
            to="/add-donation"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-lime px-6 py-3 text-sm font-extrabold text-primary-dark shadow-lg shadow-black/20 transition hover:brightness-105"
          >
            <Gift className="h-4 w-4" /> Add Donation
          </Link>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {heroStats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm transition hover:bg-white/15">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                    <s.icon className="h-4.5 w-4.5 text-lime" />
                  </div>
                  <p className="text-2xl font-extrabold tracking-tight">{s.value}</p>
                </div>
                <p className="mt-2 text-xs font-bold uppercase tracking-wide text-white/80">{s.label}</p>
                <p className="mt-0.5 text-[11px] text-white/55">{s.sub}</p>
              </div>
            ))}
          </div>
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search donations..."
              className="w-full rounded-full border border-green-200 bg-light-green py-2.5 pl-10 pr-4 text-sm text-primary outline-none transition placeholder:text-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <Gift className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setStatus('')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${status === '' ? 'bg-primary text-white shadow-sm' : 'border border-green-200 bg-light-green text-primary hover:bg-green-100'}`}
            >
              All
            </button>
            {DONATION_STATUS_OPTIONS.map((s) => (
              <button
                key={s.value}
                onClick={() => setStatus(s.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${status === s.value ? 'bg-primary text-white shadow-sm' : 'border border-green-200 bg-light-green text-primary hover:bg-green-100'}`}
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
        ) : donations.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-light-green">
              <Gift className="h-8 w-8 text-primary" />
            </div>
            <p className="mt-4 text-base font-bold text-text">No donations found</p>
            <p className="mt-1 text-sm text-text-secondary">
              {query || status ? 'Try a different filter or search term.' : 'Share your first surplus meal with the community.'}
            </p>
            {!query && !status && (
              <a
                href="/add-donation"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/25 transition hover:bg-secondary"
              >
                <Gift className="h-4 w-4" /> Add Donation
              </a>
            )}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {donations.map((d) => (
              <li key={d._id} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                {/* Image / placeholder header */}
                {d.image ? (
                  <div className="relative h-36 w-full overflow-hidden">
                    <img src={d.image} alt={d.foodName} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
                    <span className="absolute bottom-2.5 left-3 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                      {d._id.slice(-6).toUpperCase()}
                    </span>
                  </div>
                ) : (
                  <div className="flex h-28 w-full items-center justify-center bg-gradient-to-br from-light-green to-beige">
                    <Gift className="h-10 w-10 text-primary/60" />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-text">{d.foodName}</p>
                      <p className="text-xs text-text-secondary">{d.foodCategory}</p>
                    </div>
                    <StatusBadge status={donationStatusLabel(d.status)} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-background px-2.5 py-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Quantity</p>
                      <p className="font-bold text-text">{d.quantity} {d.unit}</p>
                    </div>
                    <div className="rounded-lg bg-background px-2.5 py-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Prepared</p>
                      <p className="font-bold text-text">{formatDate(d.preparationDate)}</p>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    {d.status === 'available' && (
                      <button
                        onClick={() => findNGOsFor(d)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-secondary"
                      >
                        <Building2 className="h-3.5 w-3.5" /> Find NGO
                      </button>
                    )}
                    <button
                      onClick={() => setSelected(d)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-line-dark px-3 py-2 text-xs font-bold text-primary transition hover:bg-light-green ${d.status === 'available' ? '' : 'flex-1'}`}
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSelected(null)}>
          <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-card p-6 shadow-xl ${matches ? 'max-w-2xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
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
                      <li key={m.ngo._id} className="flex items-center justify-between gap-3 rounded-xl bg-card p-3 shadow-sm">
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
            {donationRequests.length > 0 && (
              <div className="mt-4 rounded-xl border border-primary/20 bg-light-green/50 p-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                  NGO Requests
                </p>
                <ul className="space-y-2">
                  {donationRequests.map((r) => (
                    <li key={r._id} className="flex items-center justify-between gap-3 rounded-xl bg-card p-3 shadow-sm">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text">
                          {r.ngoId?.organizationName ?? 'NGO'}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {r.initiatedBy === 'ngo' ? 'Requested this donation' : 'Your match request'}
                          {r.message ? ` — "${r.message}"` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={donationStatusLabel(r.status === 'pending' ? 'matched' : r.status === 'accepted' ? 'accepted' : r.status === 'rejected' ? 'rejected' : 'cancelled')} />
                        {r.status === 'pending' && r.initiatedBy === 'ngo' && (
                          <>
                            <button
                              onClick={() => respondToRequest(r._id, 'accept')}
                              disabled={respondingReq === r._id}
                              className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-secondary disabled:opacity-60"
                            >
                              {respondingReq === r._id ? '...' : 'Accept'}
                            </button>
                            <button
                              onClick={() => respondToRequest(r._id, 'reject')}
                              disabled={respondingReq === r._id}
                              className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                            >
                              Decline
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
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
