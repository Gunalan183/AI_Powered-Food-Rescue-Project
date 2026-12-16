import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Boxes, CheckCircle2, Heart, Loader2, Truck } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatCard } from '../../components/common/StatCard'
import { donationApi } from '../../services/api'
import { donorNav } from '../../routes/nav'

const COLORS = ['#267a4c', '#68a7e8', '#145638', '#f5a83b', '#a88be5', '#ec735a', '#9bc53d', '#86b356']

export function AnalyticsPage() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof donationApi.getMyStats>> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    donationApi
      .getMyStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const pieData = (stats?.categoryDistribution ?? []).map((c) => ({ name: c.category, value: c.donations }))

  return (
    <DashboardLayout items={donorNav} headerTitle="Analytics" headerSubtitle="Your donation impact over time">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Boxes} value={`${stats?.totalKg ?? 0} kg`} label="Total Food Rescued" theme="green" />
            <StatCard icon={Heart} value={String(stats?.totalDonations ?? 0)} label="Total Donations" theme="blue" />
            <StatCard icon={CheckCircle2} value={String(stats?.completedDonations ?? 0)} label="Completed Deliveries" theme="purple" />
            <StatCard icon={Truck} value={String(stats?.activePickups ?? 0)} label="Active Pickups" theme="orange" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card title="Monthly Donation Trends">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.monthlyDonations ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="donations" name="Donations" fill="#267a4c" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="kg" name="kg" fill="#68a7e8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Food Category Distribution">
              <div className="flex h-64 items-center">
                {pieData.length === 0 ? (
                  <p className="w-full text-center text-sm text-text-secondary">No donations yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>

          <Card title="Weekly Food Donated (kg)">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.weeklyDistribution ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} cursor={{ fill: '#f5efdf' }} />
                  <Bar dataKey="kg" name="Food donated" fill="#145638" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
