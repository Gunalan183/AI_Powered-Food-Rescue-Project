import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  icon: LucideIcon
  value: string
  label: string
  growth?: string
  theme: 'green' | 'blue' | 'purple' | 'orange'
}

const themes = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-600',
  purple: 'bg-purple-100 text-purple-600',
  orange: 'bg-orange-100 text-orange-600',
}

export function StatCard({ icon: Icon, value, label, growth, theme }: StatCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-line bg-card p-4 shadow-sm">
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
