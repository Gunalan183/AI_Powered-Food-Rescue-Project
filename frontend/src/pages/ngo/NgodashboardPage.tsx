import { useEffect, useState } from 'react'
import { ArrowRight, ClipboardList, Gift, Loader2, Package, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatCard } from '../../components/common/StatCard'
import { StatusBadge } from '../../components/common/StatusBadge'
import { matchingApi, ngoApi, pickupApi, type NgoAvailableDonation, type NgoStats, type PickupTask } from '../../services/api'
import { formatDate } from '../../utils/donationStatus'
import { taskStatusLabel } from '../../utils/taskStatus'
import { openGoogleMaps } from '../../utils/googleMaps'
import { ngoNav } from '../../routes/nav'

export function NgoDashboardPage() {
  const [stats, setStats] = useState<NgoStats | null>(null)
  const [available, setAvailable] = useState<NgoAvailableDonation[]>([])
  const [pickups, setPickups] = useState<PickupTask[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      ngoApi.getStats().catch(() => null),
      matchingApi.listAvailableForNgo().catch(() => [] as NgoAvailableDonation[]),
      pickupApi.listMine({ limit: 20 }).catch(() => ({ tasks: [] as PickupTask[] })),
    ])
      .then(([s, a, p]) => {
        setStats(s)
        setAvailable(a)
        setPickups(p.tasks)
      })
      .finally(() => setLoading(false))
  }, [])

  const activePickups = pickups.filter((t) =>
    ['assigned', 'accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'awaiting_proof', 'delivered'].includes(t.assignmentStatus),
  )
  const receivedLabel =
    stats && stats.receivedKgThisMonth > 0
      ? `${stats.receivedKgThisMonth} kg`
      : stats && stats.receivedItemsThisMonth > 0
        ? `${stats.receivedItemsThisMonth} items`
        : '0 kg'

  return (
    <DashboardLayout items={ngoNav} headerTitle="NGO Dashboard" headerSubtitle="Your organization's live activity">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Gift} value={String(stats?.availableMatches ?? 0)} label="Available Donations" theme="green" />
            <StatCard icon={Truck} value={receivedLabel} label="Received This Month" theme="blue" />
            <StatCard icon={ClipboardList} value={String(stats?.activePickups ?? 0)} label="Active Pickups" theme="purple" />
            <StatCard icon={Package} value={String(stats?.pendingRequests ?? 0)} label="Pending Requests" theme="orange" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card
              title="Available Donations"
              action={<Link to="/ngo/requests" className="text-xs font-semibold text-primary hover:underline">View Requests</Link>}
            >
              {available.length === 0 ? (
                <p className="text-sm text-text-secondary">
                  No unmatched donations fit your requirements right now — new ones appear here automatically.
                </p>
              ) : (
                <ul className="max-h-[36rem] space-y-3 overflow-y-auto pr-1">
                  {available.map((a) => {
                    const d = a.donation
                    const query = d.mapsLink || (d.location?.coordinates ? `${d.location.coordinates[0]},${d.location.coordinates[1]}` : '') || d.pickupAddress
                    return (
                      <li key={d._id} className="rounded-xl border border-slate-100 p-3">
                        <div className="flex gap-3">
                          {d.image && (
                            <img src={d.image} alt={d.foodName} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-text">{d.foodName}</p>
                                <p className="text-xs text-text-secondary">
                                  Donor: {d.donorId?.name ?? 'Anonymous'} · Listed {formatDate(d.createdAt)}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="rounded-full bg-light-green px-2 py-0.5 text-[11px] font-bold text-primary">{a.matchScore}% match</span>
                                {a.distanceKm != null && (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-text-secondary">~{a.distanceKm} km</span>
                                )}
                              </div>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {d.urgencyLevel && (
                                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                                  {d.urgencyLevel} urgency
                                </span>
                              )}
                              {d.freshnessScore != null && (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                                  Freshness {d.freshnessScore}%
                                </span>
                              )}
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                                {d.foodType === 'vegetarian' ? 'Vegetarian' : 'Non-Vegetarian'}
                              </span>
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
                              {[
                                ['Category', d.foodCategory],
                                ['Quantity', `${d.quantity} ${d.unit}`],
                                ['Prepared', `${formatDate(d.preparationDate)} ${d.preparationTime}`],
                                ['Storage', d.storageCondition],
                                ['Pickup', d.pickupAddress],
                                ['Handling', d.safeHandlingStatus ? d.safeHandlingStatus.replace(/_/g, ' ') : '—'],
                              ].map(([k, v]) => (
                                <div key={k} className="min-w-0">
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">{k}</p>
                                  <p className="truncate text-xs font-semibold text-text">{v || '—'}</p>
                                </div>
                              ))}
                            </div>
                            {d.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs text-text-secondary">{d.description}</p>
                            )}
                          </div>
                        </div>
                        {query && (
                          <div className="mt-2 flex justify-end">
                            <button
                              onClick={() => openGoogleMaps(query)}
                              className="rounded-full border border-primary px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-light-green"
                            >
                              Maps
                            </button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            <Card title="Our Impact — Weekly Distribution">
              {(() => {
                const days = stats?.weeklyDistribution ?? []
                const units = Array.from(new Set(days.flatMap((d) => Object.keys(d.units ?? {}))))
                const UNIT_COLORS = ['#145638', '#267a4c', '#f5a83b', '#68a7e8', '#a88be5', '#ec735a', '#9bc53d', '#86b356']
                const chartData = days.map((d) => ({ day: d.day, ...d.units }))
                return (
                  <>
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                          <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} cursor={{ fill: '#f5efdf' }} />
                          {units.map((u, i) => (
                            <Bar key={u} dataKey={u} name={u} stackId="units" fill={UNIT_COLORS[i % UNIT_COLORS.length]} radius={i === units.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]} />
                          ))}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    {units.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-3">
                        {units.map((u, i) => (
                          <span key={u} className="flex items-center gap-1.5 text-[11px] font-semibold text-text-secondary">
                            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: UNIT_COLORS[i % UNIT_COLORS.length] }} />
                            {u}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )
              })()}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 text-center">
                  <p className="text-lg font-bold text-text">
                    {stats?.receivedKgThisMonth ?? 0} kg
                    {(stats?.receivedItemsThisMonth ?? 0) > 0 && ` · ${stats?.receivedItemsThisMonth} items`}
                  </p>
                  <p className="text-[11px] text-text-secondary">Total Food Received (this month)</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 text-center">
                  <p className="text-lg font-bold text-text">{stats?.acceptedRequests ?? 0}</p>
                  <p className="text-[11px] text-text-secondary">Accepted Donations</p>
                </div>
              </div>
            </Card>
          </div>

          <Card title="Active Pickups" className="mt-4">
            <div className="space-y-3">
              {activePickups.slice(0, 6).map((t) => {
                const d = t.donationId
                const query = d?.mapsLink || t.pickupAddress || d?.pickupAddress
                return (
                  <div key={t._id} className="flex flex-col gap-2 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-text">
                        {d?.foodName ?? 'Pickup'} {d ? `· ${d.quantity} ${d.unit}` : ''}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary">From: {t.pickupAddress ?? d?.pickupAddress ?? '—'}</p>
                      <p className="text-xs text-text-secondary">Volunteer: {t.volunteerId?.name ?? 'Assigned'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
                      {query && (
                        <button
                          onClick={() => openGoogleMaps(query)}
                          className="flex items-center gap-1 rounded-full border border-primary px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-light-green"
                        >
                          <ArrowRight className="h-3 w-3" /> Maps
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {activePickups.length === 0 && (
                <p className="text-sm text-text-secondary">No active pickups right now.</p>
              )}
            </div>
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
