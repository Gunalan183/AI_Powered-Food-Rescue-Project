import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
interface DonationOverviewChartProps {
  data?: { month: string; donations: number; kg: number }[]
}

export function DonationOverviewChart({ data = [] }: DonationOverviewChartProps) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 12, fill: '#718071' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #e4d9be',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Line
            type="monotone"
            dataKey="donations"
            name="Donations"
            stroke="#267a4c"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#267a4c', strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="kg"
            name="kg"
            stroke="#68a7e8"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#68a7e8', strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
