import { ExternalLink, MapPin, Navigation } from 'lucide-react'
import { openGoogleMaps, openGoogleMapsDir } from '../../utils/googleMaps'

export interface MapsPoint {
  label: string
  /** Query for Google Maps: maps link destination, "lng,lat", or address. */
  query?: string
  /** Show a pulsing "live" dot. */
  live?: boolean
}

interface GoogleMapsPanelProps {
  points: MapsPoint[]
  /** Index into `points` used as the final destination for the full route. */
  routeDestination?: number
  /** Indexes into `points` used as intermediate waypoints, in order. */
  routeWaypoints?: number[]
  emptyText?: string
}

const DOT_COLORS = ['bg-green-500', 'bg-blue-500', 'bg-purple-500', 'bg-orange-500']

export function GoogleMapsPanel({
  points,
  routeDestination,
  routeWaypoints = [],
  emptyText = 'No locations available yet.',
}: GoogleMapsPanelProps) {
  const valid = points.filter((p) => p.query)
  const dest = routeDestination != null ? points[routeDestination] : undefined
  const wps = routeWaypoints.map((i) => points[i]).filter((p): p is MapsPoint => !!p?.query)

  if (!valid.length) {
    return <p className="py-8 text-center text-sm text-text-secondary">{emptyText}</p>
  }

  const openRoute = () => {
    if (!dest?.query) return
    openGoogleMapsDir(dest.query, wps.map((w) => w.query!))
  }

  return (
    <div>
      <ul className="space-y-2.5">
        {points.map((p, i) => {
          const color = DOT_COLORS[i % DOT_COLORS.length]
          return (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2.5">
              <span className={`relative flex h-2.5 w-2.5 shrink-0 ${p.live ? 'animate-pulse' : ''}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-text">{p.label}</p>
                {p.query && <p className="truncate text-[11px] text-text-secondary">{p.query}</p>}
              </div>
              {p.query && (
                <button
                  onClick={() => openGoogleMaps(p.query!)}
                  className="flex shrink-0 items-center gap-1 rounded-full border border-primary px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-light-green"
                >
                  <MapPin className="h-3 w-3" /> Maps
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {dest?.query && wps.length > 0 && (
        <button
          onClick={openRoute}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-secondary px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-primary/25 transition hover:brightness-110"
        >
          <Navigation className="h-4.5 w-4.5" />
          Navigate: Current Location → {dest.label}
          {wps.length > 0 && ` (via ${wps.map((w) => w.label).join(', ')})`}
        </button>
      )}
      {dest?.query && wps.length === 0 && (
        <button
          onClick={() => openGoogleMapsDir(dest.query!)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-primary bg-light-green/60 px-5 py-3 text-sm font-extrabold text-primary transition hover:bg-light-green"
        >
          <ExternalLink className="h-4.5 w-4.5" />
          Navigate from Current Location
        </button>
      )}
    </div>
  )
}
