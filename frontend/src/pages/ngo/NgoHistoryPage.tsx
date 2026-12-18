import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Clock, Gift, History, Loader2, Search, XCircle } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { requestApi, type DonationRequestItem } from '../../services/api'
import { formatDate } from '../../utils/donationStatus'
import { ngoNav } from '../../routes/nav'

const STATUS_TONE: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'rejected', label: 'Declined' },
  { key: 'cancelled', label: 'Cancelled' },
]

export function NgoHistoryPage() {
  const [requests, setRequests] = useState<DonationRequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await requestApi.listMine({ limit: 100 })
      setRequests(res.requests.filter((r) => r.status !== 'pending'))
    } catch {
      // leave empty
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    let list = requests
    if (filter !== 'all') list = list.filter((r) => r.status === filter)
    if (query.trim()) {
      const q = query.toLowerCase()
      list = list.filter((r) => {
        const d = r.donationId
        return [d?.foodName, d?.foodCategory, d?.donorId?.name, d?.pickupAddress]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      })
    }
    return list
  }, [requests, filter, query])

  const acceptedCount = requests.filter((r) => r.status === 'accepted').length
  const declinedCount = requests.filter((r) => r.status === 'rejected').length

  const summary = [
    { icon: History, value: String(requests.length), label: 'Total Requests', tint: 'bg-green-100 text-primary' },
    { icon: CheckCircle2, value: String(acceptedCount), label: 'Accepted', tint: 'bg-blue-100 text-blue-600' },
    { icon: XCircle, value: String(declinedCount), label: 'Declined', tint: 'bg-red-100 text-red-600' },
  ]

  return (
    <DashboardLayout items={ngoNav} headerTitle="Donation History" headerSubtitle="All responded donation requests">
      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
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

      <Card className="mt-4">
        {/* Toolbar */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setFilter(t.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  filter === t.key
                    ? 'bg-primary text-white shadow-sm'
                    : 'border border-line bg-background text-text-secondary hover:border-primary/40 hover:text-text'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search history..."
              className="w-full rounded-full border border-line bg-background py-2 pl-9 pr-4 text-sm outline-none transition focus:border-primary focus:bg-card"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
              <History className="h-7 w-7 text-primary" />
            </div>
            <p className="mt-4 text-sm font-bold text-text">No history yet</p>
            <p className="mt-1 text-xs text-text-secondary">
              {query || filter !== 'all' ? 'Try a different filter or search term.' : 'Responded donation requests will appear here.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((r) => {
              const d = r.donationId
              return (
                <li key={r._id} className="flex flex-col gap-3 rounded-2xl border border-line bg-background p-4 transition hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between">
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
                        {r.initiatedBy === 'ngo' && (
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-600">You requested</span>
                        )}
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
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </DashboardLayout>
  )
}
