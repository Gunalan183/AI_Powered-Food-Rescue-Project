const styles: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-700',
  Matched: 'bg-blue-100 text-blue-700',
  Accepted: 'bg-purple-100 text-purple-700',
  'Pickup Scheduled': 'bg-cyan-100 text-cyan-700',
  Delivered: 'bg-green-100 text-green-700',
  Completed: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-600',
  Rejected: 'bg-red-100 text-red-600',
  Verified: 'bg-green-100 text-green-700',
  'Pending Verification': 'bg-amber-100 text-amber-700',
  Available: 'bg-green-100 text-green-700',
  Busy: 'bg-orange-100 text-orange-700',
  Offline: 'bg-slate-100 text-slate-500',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] ?? 'bg-slate-100 text-slate-600'
      }`}
    >
      {status}
    </span>
  )
}
