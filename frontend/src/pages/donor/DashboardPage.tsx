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
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { StatCard } from '../../components/common/StatCard'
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
  { label: 'Add Donation', to: '/add-donation', icon: Gift, bg: 'bg-primary' },
  { label: 'Find NGO', to: '/ngo-directory', icon: Users, bg: 'bg-blue-500' },
  { label: 'Assign Volunteer', to: '/volunteers', icon: User, bg: 'bg-purple-500' },
  { label: 'View Map', to: '/track-orders', icon: MapPin, bg: 'bg-orange-500' },
]

type DonorStats = Awaited<ReturnType<typeof donationApi.getMyStats>>

export function DonorDashboardPage() {
  const { user } = useAuth()
  const [range, setRange] = useState('Last 6 Months')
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

  return (
    <DashboardLayout items={donorNav} headerTitle="Dashboard" headerSubtitle={`Welcome back, ${user?.name?.split(' ')[0] ?? 'Donor'}`}>
      {/* Hero + impact stats */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-light-green to-green-50 p-6 lg:col-span-3 lg:p-8">
          <div className="relative z-10 max-w-sm">
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Food Rescue Initiative
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-text lg:text-3xl">
              Reduce Food Waste, Feed the Needy
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Together we can make a difference by sharing surplus food with those in need.
            </p>
            <div className="mt-5 flex gap-3">
              <Link
                to="/add-donation"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-secondary"
              >
                Donate Food <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/about"
                className="rounded-full border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-white"
              >
                Learn More
              </Link>
            </div>
          </div>
          <div className="absolute -bottom-6 -right-4 hidden h-44 w-44 items-center justify-center rounded-full bg-white/60 lg:flex">
            <Boxes className="h-24 w-24 text-primary/30" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          <StatCard icon={Boxes} value={`${stats?.totalKg ?? 0} kg`} label="Food Rescued" growth={stats ? `↑ ${stats.totalDonations} donations` : undefined} theme="green" />
          <StatCard icon={Users} value={String(stats?.totalDonations ?? 0)} label="My Donations" theme="blue" />
          <StatCard icon={Heart} value={String(stats?.completedDonations ?? 0)} label="Completed" theme="purple" />
          <StatCard icon={Sparkles} value={String(stats?.activePickups ?? 0)} label="Active Pickups" theme="orange" />
        </div>
      </div>

      {/* Main 3-card row */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          title="Food Donation Overview"
          className="xl:col-span-1"
          action={
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-text-secondary"
            >
              <option>Last 6 Months</option>
              <option>Last 3 Months</option>
              <option>This Year</option>
            </select>
          }
        >
          <div className="mb-3 flex gap-4 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-text">
              <span className="h-2 w-2 rounded-full bg-green-500" /> Donations: {stats?.totalDonations ?? 0}
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-text">
              <span className="h-2 w-2 rounded-full bg-blue-500" /> kg rescued: {stats?.totalKg ?? 0}
            </span>
          </div>
          <DonationOverviewChart data={stats?.monthlyDonations ?? []} />
        </Card>

        <Card title="AI Food Assessment" className="xl:col-span-1">
          {assessment ? (
            <AssessmentResult assessment={assessment} />
          ) : (
            <p className="text-sm text-text-secondary">
              No AI assessment yet — it runs automatically when you add a donation with a photo.
            </p>
          )}
          <Link
            to="/my-donations"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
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
        <Card title="Quick Actions">
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((a) => (
              <Link
                key={a.label}
                to={a.to}
                className="group flex flex-col items-center gap-2 rounded-xl border border-slate-100 p-4 text-center transition hover:border-primary/30 hover:shadow"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${a.bg} text-white transition group-hover:scale-105`}>
                  <a.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold text-text">{a.label}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card
          title="Recent Activities"
          action={
            <Link to="/notifications" className="text-xs font-semibold text-primary hover:underline">
              View All →
            </Link>
          }
        >
          <ul className="space-y-4">
            {notifications.map((n) => (
              <li key={n._id} className="flex items-start gap-3">
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${n.isRead ? 'bg-slate-300' : 'bg-primary'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text">{n.title}</p>
                  <p className="truncate text-xs text-text-secondary">{n.message}</p>
                  <p className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </li>
            ))}
            {notifications.length === 0 && (
              <p className="text-sm text-text-secondary">No activity yet — notifications appear here.</p>
            )}
          </ul>
        </Card>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-lime-200 via-green-200 to-emerald-200 p-5">
          <div className="relative z-10">
            <h3 className="text-lg font-extrabold text-text">Small Act... Big Impact!</h3>
            <p className="mt-1 text-sm text-text-secondary">
              Let's work together for a hunger-free tomorrow.
            </p>
            <Link
              to="/register"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white shadow hover:bg-secondary"
            >
              Join Our Mission <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Heart className="absolute -bottom-4 -right-4 h-28 w-28 text-primary/20" />
          <Leaf className="absolute right-16 top-4 h-8 w-8 text-primary/30" />
        </div>
      </div>

      {/* Recent donations strip */}
      <Card title="Recent Donations" className="mt-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {recentDonations.map((d) => (
            <div key={d._id} className="rounded-xl border border-slate-100 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-text">{d.foodName}</p>
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                  {donationStatusLabel(d.status)}
                </span>
              </div>
              <p className="mt-1 text-xs text-text-secondary">
                {d.quantity} {d.unit} · {formatDate(d.preparationDate)}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </DashboardLayout>
  )
}
