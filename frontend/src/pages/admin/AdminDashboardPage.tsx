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
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/ngo-verification', label: 'NGO Verification', icon: ShieldCheck },
  { to: '/admin/volunteers', label: 'Volunteer Management', icon: UserCheck },
  { to: '/admin/donations', label: 'Donation Management', icon: Gift },
  { to: '/admin/pickups', label: 'Pickup Monitoring', icon: Truck },
  { to: '/admin/assessments', label: 'AI Assessments', icon: ScanSearch },
  { to: '/admin/analytics', label: 'Demand Analytics', icon: TrendingUp },
  { to: '/admin/analytics', label: 'Surplus Analytics', icon: ArrowLeftRight },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/feedback', label: 'Feedback', icon: Star },
  { to: '/admin/settings', label: 'System Settings', icon: Settings },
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

  return (
    <DashboardLayout items={adminNav} headerTitle="Admin Dashboard" headerSubtitle="Live system overview">
      {/* Headline stats — all from real DB records */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} value={String(stats.totalUsers)} label="Total Users" theme="green" />
        <StatCard icon={HeartHandshake} value={`${stats.donors} / ${stats.ngos} / ${stats.volunteers}`} label="Donors / NGOs / Volunteers" theme="blue" />
        <StatCard icon={ShieldCheck} value={`${stats.verifiedNGOs}/${stats.totalNGOs}`} label="Verified NGOs" theme="purple" />
        <StatCard icon={Gift} value={String(stats.totalDonations)} label="Total Donations" theme="orange" />
        <StatCard icon={CheckCircle2} value={String(stats.availableDonations)} label="Available Donations" theme="green" />
        <StatCard icon={Truck} value={String(stats.completedDonations)} label="Completed Donations" theme="blue" />
        <StatCard icon={Activity} value={String(stats.activePickups)} label="Active Pickups" theme="purple" />
        <StatCard icon={ClipboardList} value={String(stats.pendingRequests)} label="Pending Requests" theme="orange" />
        <StatCard icon={ArrowLeftRight} value={rescuedLabel} label="Food Rescued" theme="green" />
        <StatCard icon={ScanSearch} value={String(stats.pendingAssessments)} label="Pending AI Assessments" theme="blue" />
        <StatCard icon={Star} value={stats.averageRating != null ? `${stats.averageRating}/5` : '—'} label={`Feedback (${stats.feedbackCount})`} theme="purple" />
        <StatCard icon={Building2} value={String(stats.inProgressDonations)} label="In-Transit Donations" theme="orange" />
      </div>

      {/* Charts row 1 */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Monthly Donations (12 months)">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.monthlyDonations ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} />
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
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} />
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
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} cursor={{ fill: '#f5efdf' }} />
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
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} cursor={{ fill: '#f5efdf' }} />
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
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} />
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
            <ul className="max-h-80 space-y-4 overflow-y-auto pr-1">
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
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-primary/30 hover:shadow"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-light-green">
                  <m.icon className="h-5 w-5 text-primary" />
                </div>
                <span className="text-sm font-semibold text-text">{m.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
