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
    ['assigned', 'accepted', 'going_to_pickup', 'arrived_at_pickup', 'food_collected', 'going_to_ngo', 'delivered'].includes(t.assignmentStatus),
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
              <ul className="space-y-3">
                {available.slice(0, 5).map((a) => {
                  const d = a.donation
                  const query = d.mapsLink || (d.location?.coordinates ? `${d.location.coordinates[0]},${d.location.coordinates[1]}` : '') || d.pickupAddress
                  return (
                    <li key={d._id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text">{d.foodName}</p>
                        <p className="text-xs text-text-secondary">
                          {d.quantity} {d.unit} · {d.foodCategory}
                          {a.distanceKm != null ? ` · ~${a.distanceKm} km` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-light-green px-2 py-0.5 text-[11px] font-bold text-primary">{a.matchScore}%</span>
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
                {available.length === 0 && (
                  <p className="text-sm text-text-secondary">
                    No unmatched donations fit your requirements right now — new ones appear here automatically.
                  </p>
                )}
              </ul>
            </Card>

            <Card title="Our Impact — Weekly Distribution (kg)">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.weeklyDistribution ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} cursor={{ fill: '#f1f5f9' }} />
                    <Bar dataKey="kg" name="kg received" fill="#008f4c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 text-center">
                  <p className="text-lg font-bold text-text">{stats?.receivedKgThisMonth ?? 0} kg</p>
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
