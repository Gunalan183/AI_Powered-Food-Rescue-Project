import { env } from './env.js'

export const osrm = {
  baseUrl: env.osrmBaseUrl.replace(/\/$/, ''),

  routeUrl: (coordinates) =>
    `${env.osrmBaseUrl.replace(/\/$/, '')}/route/v1/driving/${coordinates}?overview=full&geometries=geojson`,

  tableUrl: (coordinates) =>
    `${env.osrmBaseUrl.replace(/\/$/, '')}/table/v1/driving/${coordinates}`,

  tripUrl: (coordinates) =>
    `${env.osrmBaseUrl.replace(/\/$/, '')}/trip/v1/driving/${coordinates}?overview=full&geometries=geojson`,
}
