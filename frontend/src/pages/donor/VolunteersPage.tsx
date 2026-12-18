import { useEffect, useState } from 'react'
import { Bike, Car, CheckCircle2, Loader2, MapPin, Phone, UserCheck, Users, Van } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { volunteerDirectoryApi, type DirectoryVolunteer } from '../../services/api'
import { coordsQuery, openGoogleMaps } from '../../utils/googleMaps'
import { donorNav } from '../../routes/nav'
import { StatusBadge } from '../../components/common/StatusBadge'

const VEHICLE_ICON: Record<string, typeof Bike> = {
  bike: Bike,
  bicycle: Bike,
  car: Car,
  van: Van,
  'on-foot': UserCheck,
}

const availabilityLabel = (s?: string) =>
  s === 'available' ? 'Available' : s === 'busy' ? 'Busy' : 'Offline'

export function VolunteersPage() {
  const [volunteers, setVolunteers] = useState<DirectoryVolunteer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    volunteerDirectoryApi
      .list()
      .then(setVolunteers)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const availableCount = volunteers.filter((v) => v.availabilityStatus === 'available').length
  const totalCompleted = volunteers.reduce((s, v) => s + (v.completedTasks ?? 0), 0)
  const busyCount = volunteers.filter((v) => (v.activeTasks ?? 0) > 0).length

  const summary = [
    { icon: Users, value: String(volunteers.length), label: 'Volunteers', tint: 'bg-green-100 text-primary' },
    { icon: UserCheck, value: String(availableCount), label: 'Available Now', tint: 'bg-blue-100 text-blue-600' },
    { icon: CheckCircle2, value: String(totalCompleted), label: 'Tasks Completed', tint: 'bg-purple-100 text-purple-600' },
    { icon: Bike, value: String(busyCount), label: 'On Active Task', tint: 'bg-orange-100 text-orange-600' },
  ]

  return (
    <DashboardLayout items={donorNav} headerTitle="Volunteers" headerSubtitle="Available pickup partners">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
            <Users className="h-3.5 w-3.5" /> Delivery Network
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">The people moving your food</h2>
          <p className="mt-1.5 max-w-lg text-sm text-white/70">
            Verified volunteers who pick up donations and deliver them to partner NGOs.
          </p>
        </div>
      </div>

      {/* Summary strip */}
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 shadow-sm">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.tint}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-extrabold tracking-tight text-text">{s.value}</p>
              <p className="text-xs font-semibold text-text-secondary">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {volunteers.map((v) => {
            const Icon = VEHICLE_ICON[v.vehicleType ?? ''] ?? Bike
            const mapsQuery = coordsQuery(v.currentLocation)
            const initials = (v.name ?? 'V').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
            return (
              <div
                key={v._id}
                className="group flex flex-col rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-base font-extrabold text-white shadow-md">
                      {initials}
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-text">{v.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold capitalize text-text-secondary">
                        <Icon className="h-3.5 w-3.5 text-primary" /> {v.vehicleType ?? 'on-foot'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={availabilityLabel(v.availabilityStatus)} />
                </div>

                {/* Stats */}
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-background p-3">
                  <div className="text-center">
                    <p className="text-lg font-extrabold text-primary">{v.completedTasks ?? 0}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Completed</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-extrabold text-text">{v.activeTasks ?? 0}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Active</p>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-text-secondary">
                  {v.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-primary" /> {v.phone}
                    </p>
                  )}
                  {mapsQuery && (
                    <button
                      onClick={() => openGoogleMaps(mapsQuery)}
                      className="flex items-center gap-1.5 font-semibold text-primary transition hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5" /> Last known location
                    </button>
                  )}
                </div>

                <div className="mt-auto pt-3">
                  {v.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-extrabold text-green-700">
                      <CheckCircle2 className="h-3 w-3" /> Verified volunteer
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-text-secondary">
                      Unverified
                    </span>
                  )}
                </div>
              </div>
            )
          })}
          {volunteers.length === 0 && (
            <div className="col-span-full flex flex-col items-center py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <p className="mt-4 text-sm font-bold text-text">No volunteers yet</p>
              <p className="mt-1 text-xs text-text-secondary">Registered pickup volunteers will appear here.</p>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}
