import { useEffect, useState } from 'react'
import { Bike, Car, Loader2, MapPin, Phone, User as UserIcon, Van } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { volunteerDirectoryApi, type DirectoryVolunteer } from '../../services/api'
import { coordsQuery, openGoogleMaps } from '../../utils/googleMaps'
import { donorNav } from '../../routes/nav'
import { StatusBadge } from '../../components/common/StatusBadge'

const VEHICLE_ICON: Record<string, typeof Bike> = {
  bike: Bike,
  bicycle: Bike,
  car: Car,
  van: Van,
  'on-foot': UserIcon,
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

  return (
    <DashboardLayout items={donorNav} headerTitle="Volunteers" headerSubtitle="Available pickup partners">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {volunteers.map((v) => {
            const Icon = VEHICLE_ICON[v.vehicleType ?? ''] ?? Bike
            const mapsQuery = coordsQuery(v.currentLocation)
            return (
              <Card key={v._id}>
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-light-green text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <StatusBadge status={availabilityLabel(v.availabilityStatus)} />
                </div>
                <h3 className="mt-3 font-bold text-text">{v.name}</h3>
                <p className="text-xs text-text-secondary">
                  {v.vehicleType ?? 'on-foot'} · {v.completedTasks} tasks completed
                  {v.activeTasks > 0 ? ` · ${v.activeTasks} active` : ''}
                </p>
                <div className="mt-3 space-y-1.5 text-xs text-text-secondary">
                  {v.phone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {v.phone}</p>}
                  {mapsQuery && (
                    <button
                      onClick={() => openGoogleMaps(mapsQuery)}
                      className="flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5" /> Last known location
                    </button>
                  )}
                </div>
                {v.isVerified && (
                  <p className="mt-2 text-[10px] font-semibold text-green-600">Verified volunteer</p>
                )}
              </Card>
            )
          })}
          {volunteers.length === 0 && (
            <p className="col-span-full py-8 text-center text-sm text-text-secondary">
              No volunteers registered yet.
            </p>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}
