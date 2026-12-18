import { useCallback, useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  Gift,
  HeartHandshake,
  Loader2,
  ScanSearch,
  Settings,
  ShieldCheck,
  Star,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatCard } from '../../components/common/StatCard'
import { adminNav } from '../../routes/nav'
import {
  adminApi,
  type AdminActivityLog,
  type AdminAnalytics,
  type AdminStats,
} from '../../services/api'

const PIE_COLORS = ['#145638', '#68a7e8', '#a88be5', '#f5a83b', '#ec735a', '#267a4c', '#9bc53d', '#86b356']

const adminModules = [
  { to: '/admin/users', label: 'User Management', desc: 'Accounts, roles & access', icon: Users, tint: 'bg-green-100 text-primary' },
  { to: '/admin/ngo-verification', label: 'NGO Verification', desc: 'Approve partner NGOs', icon: ShieldCheck, tint: 'bg-blue-100 text-blue-600' },
  { to: '/admin/volunteers', label: 'Volunteer Management', desc: 'Roster & availability', icon: UserCheck, tint: 'bg-purple-100 text-purple-600' },
  { to: '/admin/donations', label: 'Donation Management', desc: 'All food donations', icon: Gift, tint: 'bg-orange-100 text-orange-600' },
  { to: '/admin/pickups', label: 'Pickup Monitoring', desc: 'Live delivery tasks', icon: Truck, tint: 'bg-green-100 text-secondary' },
  { to: '/admin/assessments', label: 'AI Assessments', desc: 'Freshness screening log', icon: ScanSearch, tint: 'bg-blue-100 text-blue-600' },
  { to: '/admin/analytics', label: 'Demand Analytics', desc: 'Forecast & demand trends', icon: TrendingUp, tint: 'bg-purple-100 text-purple-600' },
  { to: '/admin/analytics', label: 'Surplus Analytics', desc: 'Surplus prediction trends', icon: ArrowLeftRight, tint: 'bg-orange-100 text-orange-600' },
  { to: '/admin/reports', label: 'Reports', desc: 'Exports & summaries', icon: FileText, tint: 'bg-green-100 text-primary' },
  { to: '/admin/feedback', label: 'Feedback', desc: 'Ratings & reviews', icon: Star, tint: 'bg-blue-100 text-blue-600' },
  { to: '/admin/settings', label: 'System Settings', desc: 'Platform configuration', icon: Settings, tint: 'bg-purple-100 text-purple-600' },
]

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

const tooltipStyle = { borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px', background: '#fffcf5' }

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [activity, setActivity] = useState<AdminActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [s, a, act] = await Promise.all([
        adminApi.stats(),
        adminApi.analytics(),
        adminApi.activity(),
      ])
      setStats(s)
      setAnalytics(a)
      setActivity(act)
    } catch {
      setError('Could not load dashboard data. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <DashboardLayout items={adminNav} headerTitle="Admin Dashboard" headerSubtitle="System Overview">
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </DashboardLayout>
    )
  }

  if (error || !stats) {
    return (
      <DashboardLayout items={adminNav} headerTitle="Admin Dashboard" headerSubtitle="System Overview">
        <p className="py-10 text-center text-sm text-red-500">{error || 'No data'}</p>
      </DashboardLayout>
    )
  }

  const rescuedLabel =
    stats.foodRescuedKg > 0
      ? `${stats.foodRescuedKg} kg`
      : stats.foodRescuedItems > 0
        ? `${stats.foodRescuedItems} items`
        : '0 kg'

  const heroStats = [
    { icon: Users, value: String(stats.totalUsers), label: 'Total Users', sub: `${stats.donors} donors · ${stats.ngos} NGOs · ${stats.volunteers} volunteers` },
    { icon: Gift, value: String(stats.totalDonations), label: 'Total Donations', sub: `${stats.availableDonations} available · ${stats.completedDonations} completed` },
    { icon: Truck, value: String(stats.activePickups), label: 'Active Pickups', sub: `${stats.inProgressDonations} in transit` },
    { icon: ArrowLeftRight, value: rescuedLabel, label: 'Food Rescued', sub: `${stats.pendingRequests} pending requests` },
  ]

  return (
    <DashboardLayout items={adminNav} headerTitle="Admin Dashboard" headerSubtitle="Live system overview">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" /> Live System Overview
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">Platform at a glance</h2>
            <p className="mt-1.5 max-w-md text-sm text-white/70">
              Real-time metrics across donors, NGOs, volunteers, and deliveries — all from live database records.
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-3xl font-extrabold text-lime">{stats.verifiedNGOs}/{stats.totalNGOs}</p>
              <p className="text-xs font-semibold text-white/70">NGOs verified</p>
            </div>
            <div className="h-10 w-px bg-white/15" />
            <div className="text-center">
              <p className="text-3xl font-extrabold text-lime">{stats.averageRating != null ? `${stats.averageRating}` : '—'}</p>
              <p className="text-xs font-semibold text-white/70">Avg rating</p>
            </div>
          </div>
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

      {/* Secondary stats */}
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={ShieldCheck} value={`${stats.verifiedNGOs}/${stats.totalNGOs}`} label="Verified NGOs" theme="purple" />
        <StatCard icon={CheckCircle2} value={String(stats.availableDonations)} label="Available Donations" theme="green" />
        <StatCard icon={ClipboardList} value={String(stats.pendingRequests)} label="Pending Requests" theme="orange" />
        <StatCard icon={ScanSearch} value={String(stats.pendingAssessments)} label="Pending AI Assessments" theme="blue" />
        <StatCard icon={Star} value={stats.averageRating != null ? `${stats.averageRating}/5` : '—'} label={`Feedback (${stats.feedbackCount})`} theme="purple" />
        <StatCard icon={Building2} value={String(stats.inProgressDonations)} label="In-Transit Donations" theme="orange" />
        <StatCard icon={HeartHandshake} value={`${stats.donors} / ${stats.ngos} / ${stats.volunteers}`} label="Donors / NGOs / Volunteers" theme="blue" />
        <StatCard icon={Activity} value={String(stats.activePickups)} label="Active Pickups" theme="green" />
      </div>

      {/* Charts row 1 */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Monthly Donations (12 months)">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.monthlyDonations ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line yAxisId="left" type="monotone" dataKey="donations" name="Donations" stroke="#145638" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="right" type="monotone" dataKey="kg" name="kg rescued" stroke="#68a7e8" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Donation Status Distribution">
          <div className="flex h-64 items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.statusDistribution ?? []}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {(analytics?.statusDistribution ?? []).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Food Category Distribution" className="lg:col-span-1">
          {(analytics?.categoryDistribution.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-text-secondary">No donations yet.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.categoryDistribution ?? []} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} width={100} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f5efdf' }} />
                  <Bar dataKey="donations" name="Donations" radius={[0, 6, 6, 0]} fill="#145638" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="NGO Performance (accepted requests)" className="lg:col-span-1">
          {(analytics?.ngoPerformance.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-text-secondary">No accepted requests yet.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.ngoPerformance ?? []} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} width={90} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f5efdf' }} />
                  <Bar dataKey="acceptedRequests" name="Accepted" radius={[0, 6, 6, 0]} fill="#a88be5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Volunteer Activity (completed tasks)" className="lg:col-span-1">
          {(analytics?.volunteerActivity.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-text-secondary">No completed tasks yet.</p>
          ) : (
            <ul className="max-h-56 space-y-3 overflow-y-auto pr-1">
              {analytics?.volunteerActivity.map((v) => (
                <li key={v.volunteerId} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-text">{v.name}</p>
                    <p className="text-xs text-text-secondary">{v.distanceKm} km traveled</p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {v.completedTasks} tasks
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Charts row 3: demand vs surplus trends */}
      <div className="mt-4">
        <Card title="Demand vs Surplus Trend (6 months)">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={(analytics?.demandTrend ?? []).map((d, i) => ({
                  ...d,
                  surplusKg: analytics?.surplusTrend?.[i]?.kg ?? 0,
                }))}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line yAxisId="left" type="monotone" dataKey="acceptedRequests" name="Accepted requests" stroke="#a88be5" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="right" type="monotone" dataKey="surplusKg" name="Surplus kg" stroke="#f5a83b" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Activity + modules */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Recent System Activity" className="lg:col-span-1">
          {activity.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-secondary">No activity yet.</p>
          ) : (
            <ul className="max-h-[32rem] space-y-4 overflow-y-auto pr-1">
              {activity.map((a) => (
                <li key={a._id} className="flex items-start gap-3">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text">{a.action}</p>
                    <p className="text-xs text-text-secondary">
                      {a.entity}
                      {a.actorId?.name ? ` · ${a.actorId.name}` : ''}
                    </p>
                    <p className="text-[10px] text-slate-400">{timeAgo(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Management Modules" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {adminModules.map((m) => (
              <Link
                key={m.label}
                to={m.to}
                className="group flex items-center gap-3.5 rounded-2xl border border-line bg-background p-4 transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${m.tint} transition-transform group-hover:scale-105`}>
                  <m.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-text">{m.label}</p>
                  <p className="truncate text-xs text-text-secondary">{m.desc}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
