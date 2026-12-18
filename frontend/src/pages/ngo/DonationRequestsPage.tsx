import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Clock, Gift, HandHeart, Loader2, MapPin, Sparkles, XCircle } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { requestApi, matchingApi, type DonationRequestItem, type NgoAvailableDonation } from '../../services/api'
import { formatDate } from '../../utils/donationStatus'
import { openGoogleMaps } from '../../utils/googleMaps'
import { ngoNav } from '../../routes/nav'

const STATUS_TONE: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

export function DonationRequestsPage() {
  const [requests, setRequests] = useState<DonationRequestItem[]>([])
  const [available, setAvailable] = useState<NgoAvailableDonation[]>([])
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState<string | null>(null)
  const [requestingId, setRequestingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [res, avail] = await Promise.all([
        requestApi.listMine({ limit: 50 }),
        matchingApi.listAvailableForNgo().catch(() => [] as NgoAvailableDonation[]),
      ])
      setRequests(res.requests)
      setAvailable(avail)
    } catch {
      // leave empty
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const requestDonation = async (donationId: string) => {
    setRequestingId(donationId)
    try {
      await requestApi.create(donationId)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Request failed')
    } finally {
      setRequestingId(null)
    }
  }

  const respond = async (id: string, action: 'accept' | 'reject') => {
    setResponding(id)
    try {
      await requestApi.respond(id, action)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Action failed')
    } finally {
      setResponding(null)
    }
  }

  const pending = requests.filter((r) => r.status === 'pending')
  const acceptedCount = requests.filter((r) => r.status === 'accepted').length
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length

  const summary = [
    { icon: Clock, value: String(pending.length), label: 'Pending Review', tint: 'bg-orange-100 text-orange-600' },
    { icon: CheckCircle2, value: String(acceptedCount), label: 'Accepted', tint: 'bg-green-100 text-primary' },
    { icon: XCircle, value: String(rejectedCount), label: 'Declined', tint: 'bg-red-100 text-red-600' },
    { icon: Gift, value: String(available.length), label: 'Available Matches', tint: 'bg-blue-100 text-blue-600' },
  ]

  const renderRow = (r: DonationRequestItem) => {
    const d = r.donationId
    return (
      <li key={r._id} className="flex flex-col gap-3 rounded-2xl border border-line bg-green-50 p-4 transition hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          {d?.image ? (
            <img src={d.image} alt={d.foodName} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-light-green">
              <Gift className="h-6 w-6 text-primary" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-text">{d?.foodName ?? 'Donation'}</p>
              <StatusBadge status={STATUS_TONE[r.status] ?? r.status} />
            </div>
            <p className="mt-0.5 text-xs text-text-secondary">
              {d ? `${d.quantity} ${d.unit}` : ''}
              {d?.foodCategory ? ` · ${d.foodCategory}` : ''}
              {d?.pickupAddress ? ` · Pickup: ${d.pickupAddress}` : ''}
              {d?.preparationDate ? ` · Prepared ${formatDate(d.preparationDate)}` : ''}
            </p>
            {r.message && <p className="mt-1 text-xs italic text-text-secondary">"{r.message}"</p>}
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
              <Clock className="h-3 w-3" />
              Request {new Date(r.createdAt).toLocaleDateString()}
              {r.respondedAt ? ` · Responded ${new Date(r.respondedAt).toLocaleDateString()}` : ''}
            </p>
          </div>
        </div>
        {r.status === 'pending' && (
          <div className="flex shrink-0 items-center gap-2 pl-17 sm:pl-0">
            <button
              onClick={() => respond(r._id, 'accept')}
              disabled={responding === r._id}
              className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-secondary disabled:opacity-60"
            >
              {responding === r._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Accept
            </button>
            <button
              onClick={() => respond(r._id, 'reject')}
              disabled={responding === r._id}
              className="flex items-center gap-1.5 rounded-full border border-red-200 bg-card px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <XCircle className="h-4 w-4" /> Decline
            </button>
          </div>
        )}
      </li>
    )
  }

  return (
    <DashboardLayout items={ngoNav} headerTitle="Donation Requests" headerSubtitle="Review and respond to donation matches">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Summary strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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

          {/* Pending requests */}
          <Card
            title={`Pending Requests (${pending.length})`}
            className="mt-4"
            action={
              <span className="flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                <Sparkles className="h-3.5 w-3.5" /> Needs your response
              </span>
            }
          >
            {pending.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100">
                  <CheckCircle2 className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">All caught up</p>
                <p className="mt-1 text-xs text-text-secondary">No donation requests are waiting for your review.</p>
              </div>
            ) : (
              <ul className="space-y-3">{pending.map(renderRow)}</ul>
            )}
          </Card>

          {/* Available donations */}
          <Card title="Available Donations" className="mt-4">
            <p className="mb-3 text-xs text-text-secondary">
              Unmatched donations that fit your requirements — a donor still needs to send you a match request before you can accept.
            </p>
            {available.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                  <Gift className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">No donations match right now</p>
                <p className="mt-1 max-w-xs text-xs text-text-secondary">New donations that fit your requirements will appear here automatically.</p>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {available.map((a) => {
                  const d = a.donation
                  const query = d.mapsLink || (d.location?.coordinates ? `${d.location.coordinates[0]},${d.location.coordinates[1]}` : '') || d.pickupAddress
                  return (
                    <li key={d._id} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                      {/* Image header */}
                      {d.image ? (
                        <div className="relative h-36 w-full overflow-hidden">
                          <img src={d.image} alt={d.foodName} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 to-transparent" />
                          <div className="absolute left-3 top-3 flex gap-1.5">
                            <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-extrabold text-white shadow">{a.matchScore}% match</span>
                            {a.distanceKm != null && (
                              <span className="flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[11px] font-bold text-white backdrop-blur">
                                <MapPin className="h-3 w-3" />{a.distanceKm} km
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="relative flex h-28 w-full items-center justify-center bg-gradient-to-br from-light-green to-beige">
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-extrabold text-white shadow">{a.matchScore}% match</span>
                            {a.distanceKm != null && (
                              <span className="flex items-center gap-1 rounded-full bg-card px-2 py-1 text-[11px] font-bold text-text-secondary shadow-sm">
                                <MapPin className="h-3 w-3" />{a.distanceKm} km
                              </span>
                            )}
                          </div>
                          <Gift className="absolute bottom-3 right-3 h-8 w-8 text-primary/40" />
                        </div>
                      )}

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-text">{d.foodName}</p>
                            <p className="text-xs text-text-secondary">
                              {d.quantity} {d.unit} · {d.foodCategory}
                              {d.foodType ? ` · ${d.foodType === 'vegetarian' ? 'Veg' : 'Non-Veg'}` : ''}
                            </p>
                          </div>
                        </div>

                        {/* Badges */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {d.urgencyLevel && (
                            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">{d.urgencyLevel} urgency</span>
                          )}
                          {d.freshnessScore != null && (
                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-primary">Freshness {d.freshnessScore}%</span>
                          )}
                          {d.donorId?.name && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-text-secondary">Donor: {d.donorId.name}</span>
                          )}
                        </div>

                        {/* Details */}
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-lg bg-background px-2.5 py-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Prepared</p>
                            <p className="font-bold text-text">{formatDate(d.preparationDate)}</p>
                          </div>
                          <div className="rounded-lg bg-background px-2.5 py-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Storage</p>
                            <p className="truncate font-bold text-text">{d.storageCondition || '—'}</p>
                          </div>
                        </div>
                        {d.pickupAddress && (
                          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-text-secondary">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-secondary" />
                            <span className="line-clamp-1">{d.pickupAddress}</span>
                          </p>
                        )}

                        {/* Actions */}
                        <div className="mt-auto flex items-center gap-2 pt-4">
                          {query && (
                            <button
                              onClick={() => openGoogleMaps(query)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-line-dark px-3.5 py-2 text-xs font-bold text-text-secondary transition hover:border-primary/40 hover:text-primary"
                            >
                              <MapPin className="h-3.5 w-3.5" /> Maps
                            </button>
                          )}
                          <button
                            onClick={() => requestDonation(d._id)}
                            disabled={requestingId === d._id}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-secondary disabled:opacity-60"
                          >
                            {requestingId === d._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HandHeart className="h-4 w-4" />}
                            {requestingId === d._id ? 'Requesting…' : 'Request Food'}
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {/* History moved to /ngo/history */}
        </>
      )}
    </DashboardLayout>
  )
}
