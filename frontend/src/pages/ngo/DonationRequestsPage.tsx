import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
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
  const history = requests.filter((r) => r.status !== 'pending')

  const renderRow = (r: DonationRequestItem) => {
    const d = r.donationId
    return (
      <li key={r._id} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text">
            {d?.foodName ?? 'Donation'}{' '}
            <span className="font-normal text-text-secondary">
              · {d ? `${d.quantity} ${d.unit}` : ''}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {d?.foodCategory}
            {d?.pickupAddress ? ` · Pickup: ${d.pickupAddress}` : ''}
            {d?.preparationDate ? ` · Prepared ${formatDate(d.preparationDate)}` : ''}
          </p>
          {r.message && <p className="mt-1 text-xs italic text-text-secondary">"{r.message}"</p>}
          <p className="mt-1 text-[11px] text-slate-400">
            Request {new Date(r.createdAt).toLocaleDateString()}
            {r.respondedAt ? ` · Responded ${new Date(r.respondedAt).toLocaleDateString()}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={STATUS_TONE[r.status] ?? r.status} />
          {r.status === 'pending' && (
            <>
              <button
                onClick={() => respond(r._id, 'accept')}
                disabled={responding === r._id}
                className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
              >
                {responding === r._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Accept
              </button>
              <button
                onClick={() => respond(r._id, 'reject')}
                disabled={responding === r._id}
                className="flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" /> Decline
              </button>
            </>
          )}
        </div>
      </li>
    )
  }

  return (
    <DashboardLayout items={ngoNav} headerTitle="Donation Requests" headerSubtitle="Donation matches awaiting your response">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-4">
          <Card title={`Pending Requests (${pending.length})`}>
            {pending.length === 0 ? (
              <p className="text-sm text-text-secondary">No pending donation requests.</p>
            ) : (
              <ul className="space-y-3">{pending.map(renderRow)}</ul>
            )}
          </Card>
          <Card title="Available Donations">
            <p className="mb-3 text-xs text-text-secondary">
              Unmatched donations that fit your requirements — a donor still needs to send you a match request before you can accept.
            </p>
            {available.length === 0 ? (
              <p className="text-sm text-text-secondary">No available donations match your profile right now.</p>
            ) : (
              <ul className="space-y-3">
                {available.map((a) => {
                  const d = a.donation
                  const query = d.mapsLink || (d.location?.coordinates ? `${d.location.coordinates[0]},${d.location.coordinates[1]}` : '') || d.pickupAddress
                  return (
                    <li key={d._id} className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text">
                          {d.foodName}{' '}
                          <span className="font-normal text-text-secondary">· {d.quantity} {d.unit}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {d.foodCategory}
                          {d.pickupAddress ? ` · Pickup: ${d.pickupAddress}` : ''}
                          {a.distanceKm != null ? ` · ~${a.distanceKm} km away` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-light-green px-2.5 py-1 text-[11px] font-bold text-primary">
                          {a.matchScore}% match
                        </span>
                        {query && (
                          <button
                            onClick={() => openGoogleMaps(query)}
                            className="rounded-full border border-primary px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-light-green"
                          >
                            Maps
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
          {history.length > 0 && (
            <Card title="History">
              <ul className="space-y-3">{history.map(renderRow)}</ul>
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}
