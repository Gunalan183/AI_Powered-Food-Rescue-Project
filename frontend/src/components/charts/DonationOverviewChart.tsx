import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface DonationOverviewChartProps {
  data?: { month?: string; day?: string; donations: number; kg: number }[]
  /** X-axis key — 'month' for monthly view, 'day' for daily view. */
  xKey?: 'month' | 'day'
}

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean
  payload?: { name?: string; value?: number; color?: string; dataKey?: string }[]
  label?: string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line bg-card px-3.5 py-2.5 shadow-lg">
      <p className="mb-1.5 text-xs font-extrabold text-text">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="font-extrabold text-text">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export function DonationOverviewChart({ data = [], xKey = 'month' }: DonationOverviewChartProps) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }} barGap={4}>
          <defs>
            <linearGradient id="donBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#267a4c" />
              <stop offset="100%" stopColor="#145638" />
            </linearGradient>
            <linearGradient id="kgBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#68a7e8" />
              <stop offset="100%" stopColor="#3b82c4" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eadfc4" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#8a937f', fontWeight: 600 }} axisLine={false} tickLine={false} dy={6} />
          <YAxis tick={{ fontSize: 11, fill: '#8a937f', fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(20,86,56,0.06)' }} />
          <Legend
            wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '8px' }}
            iconType="circle"
            iconSize={8}
          />
          <Bar
            dataKey="donations"
            name="Donations"
            fill="url(#donBar)"
            radius={[6, 6, 0, 0]}
            maxBarSize={22}
          />
          <Bar
            dataKey="kg"
            name="kg rescued"
            fill="url(#kgBar)"
            radius={[6, 6, 0, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
