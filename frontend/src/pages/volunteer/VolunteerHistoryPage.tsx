import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Loader2, MapPin, Navigation, Package, Search } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { pickupApi, type PickupTask } from '../../services/api'
import { taskStatusLabel, TASK_FLOW } from '../../utils/taskStatus'
import { volunteerNav } from '../../routes/nav'

const ACTIVE: string[] = TASK_FLOW.filter((s) => s !== 'completed')

export function VolunteerHistoryPage() {
  const [tasks, setTasks] = useState<PickupTask[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const mine = await pickupApi.listMine({ limit: 100 })
      setTasks(mine.tasks.filter((t) => !ACTIVE.includes(t.assignmentStatus)))
    } catch {
      // leave empty
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = tasks.filter((t) => {
    const q = query.toLowerCase()
    if (!q) return true
    return [
      t.donationId?.foodName,
      t.pickupAddress,
      t.deliveryAddress,
      t.ngoId?.organizationName,
    ].some((v) => v?.toLowerCase().includes(q))
  })

  const completedCount = tasks.filter((t) => t.assignmentStatus === 'completed').length

  return (
    <DashboardLayout items={volunteerNav} headerTitle="Task History" headerSubtitle="Completed and closed pickup tasks">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Hero strip */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-7 text-white shadow-xl shadow-primary/20">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/20 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Deliveries Done
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">
                  {completedCount} task{completedCount === 1 ? '' : 's'} completed
                </h2>
                <p className="mt-1.5 text-sm text-white/70">
                  Every completed delivery means food rescued and a family fed.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur">
                <p className="text-3xl font-extrabold text-lime">{completedCount}</p>
                <p className="text-xs font-semibold text-white/70">Total delivered</p>
              </div>
            </div>
          </div>

          <Card className="mt-4" title={`History (${filtered.length})`}>
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search food, NGO, or address…"
                className="w-full rounded-xl border border-line bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                  <Package className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">
                  {tasks.length === 0 ? 'No history yet' : 'No matches found'}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  {tasks.length === 0
                    ? 'Completed and closed tasks will appear here.'
                    : 'Try a different search term.'}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filtered.map((t) => {
                  const d = t.donationId
                  return (
                    <li
                      key={t._id}
                      className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm transition hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-light-green">
                          <Package className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-extrabold text-text">
                              {d?.foodName ?? 'Pickup task'}{' '}
                              <span className="font-semibold text-text-secondary">
                                {d ? `· ${d.quantity} ${d.unit}` : ''}
                              </span>
                            </p>
                            <StatusBadge status={taskStatusLabel(t.assignmentStatus)} />
                          </div>
                          <div className="mt-1.5 space-y-1 text-xs text-text-secondary">
                            <p className="flex items-center gap-1.5">
                              <MapPin className="h-3 w-3 shrink-0 text-primary" />
                              {t.pickupAddress ?? d?.pickupAddress ?? '—'}
                            </p>
                            <p className="flex items-center gap-1.5">
                              <Navigation className="h-3 w-3 shrink-0 text-blue-500" />
                              {t.deliveryAddress ?? t.ngoId?.organizationName ?? '—'}
                            </p>
                          </div>
                          {(t.estimatedDistance != null || t.estimatedDuration != null) && (
                            <p className="mt-1.5 text-[11px] font-medium text-text-secondary">
                              {t.estimatedDistance != null ? `~${t.estimatedDistance} km` : ''}
                              {t.estimatedDistance != null && t.estimatedDuration != null ? ' · ' : ''}
                              {t.estimatedDuration != null ? `~${t.estimatedDuration} min` : ''}
                            </p>
                          )}
                        </div>
                      </div>
                      {t.assignmentStatus === 'completed' && (
                        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-primary">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Delivered
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
