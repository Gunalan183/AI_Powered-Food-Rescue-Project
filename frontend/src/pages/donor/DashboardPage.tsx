import {
  ArrowRight,
  Boxes,
  Gift,
  Heart,
  Leaf,
  MapPin,
  Sparkles,
  Users,
  User,
  Bell,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { DonationOverviewChart } from '../../components/charts/DonationOverviewChart'
import { GoogleMapsPanel } from '../../components/maps/GoogleMapsPanel'
import { coordsQuery } from '../../utils/googleMaps'
import { donationApi, notificationApi, type AppNotification, type Donation, type FoodAssessment } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { AssessmentResult } from '../../components/common/AssessmentResult'
import { donationStatusLabel, formatDate } from '../../utils/donationStatus'
import { useEffect, useState } from 'react'
import { donorNav } from '../../routes/nav'

const quickActions = [
  { label: 'Add Donation', to: '/add-donation', icon: Gift },
  { label: 'Find NGO', to: '/ngo-directory', icon: Users },
  { label: 'Find Volunteer', to: '/volunteers', icon: User },
  { label: 'Track Orders', to: '/track-orders', icon: MapPin },
]

type DonorStats = Awaited<ReturnType<typeof donationApi.getMyStats>>

export function DonorDashboardPage() {
  const { user } = useAuth()
  const [recentDonations, setRecentDonations] = useState<Donation[]>([])
  const [assessment, setAssessment] = useState<FoodAssessment | null>(null)
  const [stats, setStats] = useState<DonorStats | null>(null)
  const [notifications, setNotifications] = useState<AppNotification[]>([])

  useEffect(() => {
    donationApi.listMine({ limit: 3 }).then((res) => setRecentDonations(res.donations)).catch(() => {})
    donationApi.getMyStats().then(setStats).catch(() => {})
    notificationApi.listMine().then((res) => setNotifications(res.notifications.slice(0, 5))).catch(() => {})
    donationApi
      .listMine({ limit: 1 })
      .then(async (res) => {
        const latest = res.donations[0]
        if (!latest) return
        try {
          setAssessment(await donationApi.getAssessment(latest._id))
        } catch {
          setAssessment(null)
        }
      })
      .catch(() => {})
  }, [])

  const firstName = user?.name?.split(' ')[0] ?? 'Donor'

  const kpis = [
    {
      icon: Boxes,
      value: `${stats?.totalKg ?? 0} kg`,
      label: 'Food Rescued',
      sub: stats ? `↑ ${stats.totalDonations} donations` : 'No donations yet',
      card: 'bg-gradient-to-br from-primary-dark to-primary text-white',
      iconBg: 'bg-white/15 text-lime',
      valueCls: 'text-white',
      labelCls: 'text-white/70',
      subCls: 'text-lime',
    },
    {
      icon: Gift,
      value: String(stats?.totalDonations ?? 0),
      label: 'My Donations',
      sub: 'Total submitted',
      card: 'bg-card border border-line shadow-sm',
      iconBg: 'bg-green-100 text-primary',
      valueCls: 'text-text',
      labelCls: 'text-text-secondary',
      subCls: 'text-primary',
    },
    {
      icon: Heart,
      value: String(stats?.completedDonations ?? 0),
      label: 'Completed',
      sub: 'Delivered to NGOs',
      card: 'bg-card border border-line shadow-sm',
      iconBg: 'bg-purple-100 text-purple-600',
      valueCls: 'text-text',
      labelCls: 'text-text-secondary',
      subCls: 'text-purple-600',
    },
    {
      icon: Sparkles,
      value: String(stats?.activePickups ?? 0),
      label: 'Active Pickups',
      sub: 'In transit now',
      card: 'bg-card border border-line shadow-sm',
      iconBg: 'bg-orange-100 text-orange-600',
      valueCls: 'text-text',
      labelCls: 'text-text-secondary',
      subCls: 'text-orange-600',
    },
  ]

  return (
    <DashboardLayout items={donorNav} headerTitle="Dashboard" headerSubtitle={`Welcome back, ${firstName}`}>
      {/* Hero banner + KPIs */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-3xl border border-green-200/60 bg-gradient-to-br from-light-green via-[#f2f8e6] to-beige px-6 py-8 shadow-sm lg:col-span-3 lg:px-8">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(20,86,56,0.18) 1px, transparent 0)',
              backgroundSize: '22px 22px',
            }}
          />
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-green-200/50 blur-3xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/60 px-3.5 py-1.5 text-xs font-bold text-primary backdrop-blur">
              <Leaf className="h-3.5 w-3.5" /> Food Rescue Initiative
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-primary-dark lg:text-3xl">
              Hi {firstName}, reduce waste, feed the needy
            </h2>
            <p className="mt-1.5 max-w-md text-sm font-medium text-text-secondary">
              Every donation you make is AI-checked, matched to a verified NGO, and delivered by a volunteer.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/add-donation"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-primary/25 transition hover:bg-secondary"
              >
                <Gift className="h-4 w-4" /> Donate Food <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/ngo-directory"
                className="rounded-full border-2 border-primary/30 bg-white/70 px-5 py-2.5 text-sm font-bold text-primary backdrop-blur transition hover:border-primary hover:bg-white"
              >
                Find an NGO
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          {kpis.map((s) => (
            <div key={s.label} className={`relative flex flex-col justify-between overflow-hidden rounded-2xl p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${s.card}`}>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.iconBg}`}>
                <s.icon className="h-5 w-5" />
              </div>
              <div className="mt-4">
                <p className={`text-2xl font-extrabold tracking-tight ${s.valueCls}`}>{s.value}</p>
                <p className={`text-xs font-bold ${s.labelCls}`}>{s.label}</p>
                <p className={`mt-0.5 text-[11px] font-semibold ${s.subCls}`}>{s.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics row */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          title="Donation Overview"
          className="xl:col-span-1"
          action={
            <span className="rounded-full bg-light-green px-3 py-1 text-[11px] font-extrabold text-primary">
              Last 7 Days
            </span>
          }
        >
          <div className="mb-4 flex flex-wrap gap-4 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-text">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Donations: {stats?.totalDonations ?? 0}
            </span>
            <span className="flex items-center gap-1.5 font-bold text-text">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> kg rescued: {stats?.totalKg ?? 0}
            </span>
          </div>
          <DonationOverviewChart data={stats?.dailyDonations ?? []} xKey="day" />
        </Card>

        <Card title="AI Food Assessment" className="xl:col-span-1">
          {assessment ? (
            <AssessmentResult assessment={assessment} />
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-light-green">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <p className="mt-3 text-sm font-semibold text-text">No assessment yet</p>
              <p className="mt-1 max-w-xs text-xs text-text-secondary">
                It runs automatically when you add a donation with a photo.
              </p>
            </div>
          )}
          <Link
            to="/my-donations"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
          >
            View Details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>

        <Card title="Donation Locations — Google Maps" className="xl:col-span-1">
          <GoogleMapsPanel
            points={recentDonations.map((d) => ({
              label: `${d.foodName} · ${d.quantity} ${d.unit}`,
              query: d.mapsLink || coordsQuery(d.location) || d.pickupAddress,
            }))}
            emptyText="No donation locations yet — add a donation to see them here."
          />
        </Card>
      </div>

      {/* Bottom row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary p-5 shadow-xl shadow-primary/20">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="relative">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Quick Actions</h3>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-lime backdrop-blur">Shortcuts</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((a) => (
                <Link
                  key={a.label}
                  to={a.to}
                  className="group flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur transition hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/20"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-primary shadow-md transition group-hover:scale-110">
                    <a.icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-white">{a.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <Card
          title="Recent Activity"
          action={
            <Link to="/notifications" className="flex items-center gap-1 text-xs font-bold text-primary hover:underline">
              <Bell className="h-3.5 w-3.5" /> View All
            </Link>
          }
        >
          <ul className="space-y-4">
            {notifications.map((n) => (
              <li key={n._id} className="flex items-start gap-3">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.isRead ? 'bg-slate-300' : 'bg-primary ring-4 ring-primary/15'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text">{n.title}</p>
                  <p className="truncate text-xs text-text-secondary">{n.message}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </li>
            ))}
            {notifications.length === 0 && (
              <p className="text-sm text-text-secondary">No activity yet — notifications appear here.</p>
            )}
          </ul>
        </Card>

        <div className="relative flex flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary p-6 text-white shadow-xl shadow-primary/20">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/20 blur-3xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-lime backdrop-blur">
              <TrendingUp className="h-3 w-3" /> Your Impact
            </span>
            <h3 className="mt-3 text-xl font-extrabold tracking-tight">Small act, big impact!</h3>
            <p className="mt-1.5 text-sm text-white/70">
              Together we can build a hunger-free tomorrow — one donation at a time.
            </p>
            <Link
              to="/register"
              className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-sm font-extrabold text-primary-dark shadow-lg transition hover:brightness-105"
            >
              Join Our Mission <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Heart className="absolute -bottom-5 -right-5 h-32 w-32 text-white/10" />
          <Leaf className="absolute right-20 top-5 h-8 w-8 text-lime/40" />
        </div>
      </div>

      {/* Recent donations strip */}
      <Card title="Recent Donations" className="mt-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {recentDonations.map((d) => (
            <div key={d._id} className="group rounded-2xl border border-line bg-background p-4 transition hover:border-primary/30 hover:shadow-md">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-extrabold text-text">{d.foodName}</p>
                <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-extrabold text-green-700">
                  {donationStatusLabel(d.status)}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-text-secondary">
                {d.quantity} {d.unit} · {formatDate(d.preparationDate)}
              </p>
            </div>
          ))}
          {recentDonations.length === 0 && (
            <p className="col-span-full py-6 text-center text-sm text-text-secondary">
              No donations yet — your recent donations will appear here.
            </p>
          )}
        </div>
      </Card>
    </DashboardLayout>
  )
}
