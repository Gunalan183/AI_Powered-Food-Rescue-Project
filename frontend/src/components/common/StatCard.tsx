import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  icon: LucideIcon
  value: string
  label: string
  growth?: string
  theme: 'green' | 'blue' | 'purple' | 'orange'
}

const themes = {
  green: 'bg-green-50 text-green-600',
  blue: 'bg-blue-50 text-blue-600',
  purple: 'bg-purple-50 text-purple-600',
  orange: 'bg-orange-50 text-orange-600',
}

export function StatCard({ icon: Icon, value, label, growth, theme }: StatCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${themes[theme]}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-text">{value}</p>
        <p className="truncate text-xs text-text-secondary">{label}</p>
        {growth && (
          <p className="mt-0.5 text-xs font-semibold text-green-600">{growth}</p>
        )}
      </div>
    </div>
  )
}
