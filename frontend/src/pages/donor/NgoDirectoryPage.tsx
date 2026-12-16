import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, Loader2, MapPin, Search } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { ngoApi, type DirectoryNgo } from '../../services/api'
import { coordsQuery, openGoogleMaps } from '../../utils/googleMaps'
import { donorNav } from '../../routes/nav'

const PALETTE = ['bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-orange-100 text-orange-700']

export function NgoDirectoryPage() {
  const [ngos, setNgos] = useState<DirectoryNgo[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('All')
  const categories = ['All', 'Vegetarian', 'Cooked Food', 'Fruits', 'Bakery', 'Dairy', 'Grains']

  useEffect(() => {
    ngoApi
      .listDirectory()
      .then(setNgos)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(
    () =>
      ngos.filter((n) => {
        const reqs = (n.foodRequirements ?? []).map((r) => r.toLowerCase())
        const catMatch =
          cat === 'All' ||
          reqs.includes(cat.toLowerCase()) ||
          n.organizationName.toLowerCase().includes(cat.toLowerCase())
        const q = query.toLowerCase()
        const textMatch =
          !q ||
          n.organizationName.toLowerCase().includes(q) ||
          (n.address ?? '').toLowerCase().includes(q)
        return catMatch && textMatch
      }),
    [ngos, query, cat],
  )

  return (
    <DashboardLayout items={donorNav} headerTitle="NGO Directory" headerSubtitle="Verified organizations receiving donations">
      <Card>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search NGOs or locations..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  cat === c ? 'bg-primary text-white' : 'bg-slate-100 text-text-secondary hover:bg-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((n, i) => {
              const initials = n.organizationName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
              const mapsQuery = n.mapsLink || coordsQuery(n.location) || n.address || ''
              return (
                <div key={n._id} className="rounded-2xl border border-slate-100 p-5 shadow-sm transition hover:shadow-md">
                  <div className="flex items-start justify-between">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-sm font-bold ${PALETTE[i % PALETTE.length]}`}>
                      {initials}
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </span>
                  </div>
                  <h3 className="mt-3 font-bold text-text">{n.organizationName}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                    <MapPin className="h-3 w-3" /> {n.address ?? 'Address not set'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(n.foodRequirements ?? []).map((r) => (
                      <span key={r} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                        {r}
                      </span>
                    ))}
                    {n.availabilityStatus === 'busy' && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700">Busy</span>
                    )}
                  </div>
                  <p className="mt-3 text-xs text-text-secondary">
                    Capacity: <span className="font-semibold text-text">{n.receivingCapacity ?? '—'}/day</span>
                    {n.serviceRadius ? ` · ${n.serviceRadius} km radius` : ''}
                  </p>
                  {mapsQuery && (
                    <button
                      onClick={() => openGoogleMaps(mapsQuery)}
                      className="mt-4 w-full rounded-full border border-primary py-2 text-sm font-semibold text-primary hover:bg-light-green"
                    >
                      View on Google Maps
                    </button>
                  )}
                </div>
              )
            })}
            {filtered.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-text-secondary">
                No NGOs match your search.
              </p>
            )}
          </div>
        )}
      </Card>
    </DashboardLayout>
  )
}
