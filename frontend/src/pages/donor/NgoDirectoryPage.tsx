import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, Building2, Clock, Loader2, MapPin, Navigation, Search, ShieldCheck } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { ngoApi, type DirectoryNgo } from '../../services/api'
import { coordsQuery, openGoogleMaps } from '../../utils/googleMaps'
import { donorNav } from '../../routes/nav'

const PALETTE = ['bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-orange-100 text-orange-700']
const categories = ['All', 'Vegetarian', 'Cooked Food', 'Fruits', 'Bakery', 'Dairy', 'Grains']

export function NgoDirectoryPage() {
  const [ngos, setNgos] = useState<DirectoryNgo[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('All')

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

  const availableCount = ngos.filter((n) => n.availabilityStatus !== 'busy').length
  const totalCapacity = ngos.reduce((s, n) => s + (n.receivingCapacity ?? 0), 0)

  const summary = [
    { icon: Building2, value: String(ngos.length), label: 'Partner NGOs', tint: 'bg-green-100 text-primary' },
    { icon: ShieldCheck, value: String(availableCount), label: 'Available Now', tint: 'bg-blue-100 text-blue-600' },
    { icon: Clock, value: totalCapacity > 0 ? `${totalCapacity}/day` : '—', label: 'Total Capacity', tint: 'bg-purple-100 text-purple-600' },
  ]

  return (
    <DashboardLayout items={donorNav} headerTitle="NGO Directory" headerSubtitle="Verified organizations receiving donations">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-secondary px-6 py-8 text-white shadow-xl shadow-primary/20 lg:px-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified Partners
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight lg:text-3xl">Where your donation goes next</h2>
          <p className="mt-1.5 max-w-lg text-sm text-white/70">
            Browse verified NGOs, check what they accept, and pick the right match for your surplus food.
          </p>
        </div>
      </div>

      {/* Summary strip */}
      <div className="mt-5 grid grid-cols-3 gap-4">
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

      <Card className="mt-4">
        {/* Toolbar */}
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search NGOs or locations..."
              className="w-full rounded-xl border border-green-200 bg-light-green py-2.5 pl-10 pr-4 text-sm text-primary outline-none transition placeholder:text-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  cat === c ? 'bg-primary text-white shadow-sm' : 'bg-light-green text-primary ring-1 ring-green-200 hover:bg-green-100'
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
              const isBusy = n.availabilityStatus === 'busy'
              return (
                <div
                  key={n._id}
                  className={`group flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${
                    isBusy ? 'border-orange-200' : 'border-line hover:border-primary/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-2xl text-base font-extrabold ${PALETTE[i % PALETTE.length]}`}>
                      {initials}
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-extrabold text-green-700">
                        <BadgeCheck className="h-3 w-3" /> Verified
                      </span>
                      {isBusy && (
                        <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-extrabold text-orange-700">Busy</span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3.5 text-base font-extrabold text-text">{n.organizationName}</h3>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-text-secondary">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{n.address ?? 'Address not set'}</span>
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(n.foodRequirements ?? []).map((r) => (
                      <span key={r} className="rounded-full bg-light-green px-2.5 py-1 text-[10px] font-bold text-primary">
                        {r}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Capacity</p>
                      <p className="text-sm font-extrabold text-text">{n.receivingCapacity ?? '—'}<span className="text-xs font-semibold text-text-secondary">/day</span></p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Service Radius</p>
                      <p className="text-sm font-extrabold text-text">{n.serviceRadius ? `${n.serviceRadius} km` : '—'}</p>
                    </div>
                  </div>

                  {mapsQuery && (
                    <button
                      onClick={() => openGoogleMaps(mapsQuery)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-secondary"
                    >
                      <Navigation className="h-4 w-4" /> View on Google Maps
                    </button>
                  )}
                </div>
              )
            })}
            {filtered.length === 0 && (
              <div className="col-span-full flex flex-col items-center py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                  <Building2 className="h-7 w-7 text-primary" />
                </div>
                <p className="mt-4 text-sm font-bold text-text">No NGOs found</p>
                <p className="mt-1 text-xs text-text-secondary">Try a different search or category.</p>
              </div>
            )}
          </div>
        )}
      </Card>
    </DashboardLayout>
  )
}
