import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, ClipboardList, Gift, Loader2, MapPin, Package, Sparkles, Truck, Users } from 'lucide-react'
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

  const heroStats = [
    { icon: Gift, value: String(stats?.availableMatches ?? 0), label: 'Available Donations', sub: 'matched to your needs' },
    { icon: Truck, value: receivedLabel, label: 'Received This Month', sub: `${stats?.acceptedRequests ?? 0} accepted requests` },
    { icon: ClipboardList, value: String(stats?.activePickups ?? 0), label: 'Active Pickups', sub: 'in transit right now' },
    { icon: Package, value: String(stats?.pendingRequests ?? 0), label: 'Pending Requests', sub: 'awaiting your review' },
  ]

  return (
    <DashboardLayout items={ngoNav} headerTitle="NGO Dashboard" headerSubtitle="Your organization's live activity">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Hero banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" /> Live Dashboard
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">Your impact at a glance</h2>
                <p className="mt-1.5 max-w-md text-sm text-white/70">
                  Donations matched to your requirements, pickups in motion, and food delivered this week.
                </p>
              </div>
              <Link
                to="/ngo/pickup"
                className="group inline-flex w-fit items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-sm font-extrabold text-primary-dark shadow-lg transition hover:brightness-95"
              >
                Request Pickup <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            {/* Hero KPIs */}
            <div className="relative mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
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

          <div className="mt-5 grid gap-4 lg:grid-cols-5">
            {/* Available donations — takes 3 cols */}
            <Card
              title="Available Donations"
              className="lg:col-span-3"
              action={
                <Link to="/ngo/requests" className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
                  View Requests <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {available.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                    <Gift className="h-7 w-7 text-primary" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-text">No matched donations right now</p>
                  <p className="mt-1 max-w-xs text-xs text-text-secondary">
                    New donations that fit your requirements will appear here automatically.
                  </p>
                </div>
              ) : (
                <ul className="max-h-[36rem] space-y-3 overflow-y-auto pr-1">
                  {available.map((a) => {
                    const d = a.donation
                    const query = d.mapsLink || (d.location?.coordinates ? `${d.location.coordinates[0]},${d.location.coordinates[1]}` : '') || d.pickupAddress
                    return (
                      <li key={d._id} className="group rounded-2xl border border-line bg-background p-4 transition hover:border-primary/40 hover:shadow-sm">
                        <div className="flex gap-3.5">
                          {d.image ? (
                            <img src={d.image} alt={d.foodName} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-light-green">
                              <Gift className="h-7 w-7 text-primary" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-text">{d.foodName}</p>
                                <p className="text-xs text-text-secondary">
                                  Donor: {d.donorId?.name ?? 'Anonymous'} · Listed {formatDate(d.createdAt)}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-extrabold text-white">{a.matchScore}% match</span>
                                {a.distanceKm != null && (
                                  <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
                                    <MapPin className="h-3 w-3" />~{a.distanceKm} km
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {d.urgencyLevel && (
                                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                                  {d.urgencyLevel} urgency
                                </span>
                              )}
                              {d.freshnessScore != null && (
                                <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                  Freshness {d.freshnessScore}%
                                </span>
                              )}
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                                {d.foodType === 'vegetarian' ? 'Vegetarian' : 'Non-Vegetarian'}
                              </span>
                            </div>
                            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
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
                          <div className="mt-3 flex justify-end border-t border-line pt-3">
                            <button
                              onClick={() => openGoogleMaps(query)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-primary px-3.5 py-1.5 text-xs font-bold text-primary transition hover:bg-light-green"
                            >
                              <MapPin className="h-3.5 w-3.5" /> View on Maps
                            </button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            {/* Impact chart — 2 cols */}
            <Card title="Our Impact — Weekly Distribution" className="lg:col-span-2">
              {(() => {
                const days = stats?.weeklyDistribution ?? []
                const units = Array.from(new Set(days.flatMap((d) => Object.keys(d.units ?? {}))))
                const UNIT_COLORS = ['#145638', '#267a4c', '#f5a83b', '#68a7e8', '#a88be5', '#ec735a', '#9bc53d', '#86b356']
                const chartData = days.map((d) => ({ day: d.day, ...d.units }))
                return (
                  <>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                          <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px', background: '#fffcf5' }} cursor={{ fill: '#f5efdf' }} />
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
                <div className="rounded-xl bg-gradient-to-br from-light-green to-beige p-3 text-center">
                  <p className="text-lg font-extrabold text-primary">
                    {stats?.receivedKgThisMonth ?? 0} kg
                    {(stats?.receivedItemsThisMonth ?? 0) > 0 && ` · ${stats?.receivedItemsThisMonth} items`}
                  </p>
                  <p className="text-[11px] font-semibold text-text-secondary">Total Food Received (this month)</p>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-light-green to-beige p-3 text-center">
                  <p className="text-lg font-extrabold text-primary">{stats?.acceptedRequests ?? 0}</p>
                  <p className="text-[11px] font-semibold text-text-secondary">Accepted Donations</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Active pickups */}
          <Card title="Active Pickups" className="mt-4">
            <div className="space-y-3">
              {activePickups.slice(0, 6).map((t) => {
                const d = t.donationId
                const query = d?.mapsLink || t.pickupAddress || d?.pickupAddress
                return (
                  <div key={t._id} className="flex flex-col gap-3 rounded-2xl border border-line bg-background p-4 transition hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light-green">
                        <Truck className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-text">
                          {d?.foodName ?? 'Pickup'} {d ? `· ${d.quantity} ${d.unit}` : ''}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                          <MapPin className="h-3 w-3" /> From: {t.pickupAddress ?? d?.pickupAddress ?? '—'}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                          <Users className="h-3 w-3" /> Volunteer: {t.volunteerId?.name ?? 'Assigned'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pl-13 sm:pl-0">
                      <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
                      {query && (
                        <button
                          onClick={() => openGoogleMaps(query)}
                          className="flex items-center gap-1 rounded-full border border-primary px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-light-green"
                        >
                          <ArrowRight className="h-3.5 w-3.5" /> Maps
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {activePickups.length === 0 && (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light-green">
                    <Truck className="h-6 w-6 text-primary" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-text">No active pickups</p>
                  <p className="text-xs text-text-secondary">Assign a volunteer from Request Pickup to get started.</p>
                </div>
              )}
            </div>
          </Card>

          {/* Quick links strip */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { to: '/ngo/requests', label: 'Donation Requests', icon: ClipboardList },
              { to: '/ngo/received', label: 'Received Donations', icon: Gift },
              { to: '/ngo/pickup', label: 'Request Pickup', icon: Truck },
              { to: '/ngo/profile', label: 'My Profile', icon: Sparkles },
            ].map((q) => (
              <Link
                key={q.to}
                to={q.to}
                className="group flex items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-light-green transition group-hover:bg-primary">
                  <q.icon className="h-5 w-5 text-primary transition group-hover:text-white" />
                </div>
                <span className="text-sm font-bold text-text">{q.label}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
