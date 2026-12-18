import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
export const TOKEN_KEY = 'foodrescue_token'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
    }
    return Promise.reject(error)
  },
)

export interface AuthUser {
  _id: string
  name: string
  email: string
  role: 'donor' | 'ngo' | 'volunteer' | 'admin'
  phone?: string
  address?: string
  profileImage?: string
  isVerified: boolean
  isActive: boolean
}

export interface AuthResponse {
  user: AuthUser
  token: string
}

export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post('/api/v1/auth/login', { email, password })
    return data.data as AuthResponse
  },
  register: async (payload: {
    name: string
    email: string
    password: string
    role: string
    phone?: string
    organizationName?: string
    vehicleType?: string
  }) => {
    const { data } = await apiClient.post('/api/v1/auth/register', payload)
    return data.data as AuthResponse
  },
  logout: () => apiClient.post('/api/v1/auth/logout'),
  me: async () => {
    const { data } = await apiClient.get('/api/v1/auth/me')
    return data.data.user as AuthUser
  },
  updateMe: async (payload: Partial<Pick<AuthUser, 'name' | 'phone' | 'address' | 'profileImage'>>) => {
    const { data } = await apiClient.patch('/api/v1/auth/me', payload)
    return data.data.user as AuthUser
  },
  forgotPassword: (email: string) =>
    apiClient.post('/api/v1/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    apiClient.post('/api/v1/auth/reset-password', { token, password }),
}

export interface Donation {
  _id: string
  foodName: string
  foodCategory: string
  quantity: number
  unit: string
  foodType: 'vegetarian' | 'non_vegetarian'
  preparationDate: string
  preparationTime: string
  storageCondition: string
  image?: string
  pickupAddress: string
  mapsLink?: string
  description?: string
  freshnessScore?: number
  urgencyLevel?: string
  safeHandlingStatus?: string
  location?: { type: string; coordinates: number[] }
  status: string
  donorId?: { _id: string; name?: string }
  createdAt: string
}

export interface FoodAssessment {
  _id: string
  donationId: string
  prediction: 'fresh_looking' | 'visibly_deteriorated' | 'uncertain'
  confidence?: number
  priority?: 'low' | 'medium' | 'high' | 'critical'
  freshnessScore?: number
  requiresHumanVerification: boolean
  safeHandlingStatus: 'pending' | 'verified' | 'flagged'
  rawResponse?: {
    demo_mode?: boolean
    message?: string
    image_stats?: { width: number; height: number; mean_brightness: number }
    [key: string]: unknown
  }
  assessedAt: string
}

export interface DonationListResponse {
  donations: Donation[]
  pagination: { page: number; limit: number; total: number }
}

export const donationApi = {
  listMine: async (params: {
    status?: string
    category?: string
    q?: string
    minQty?: number
    maxQty?: number
    page?: number
    limit?: number
  } = {}) => {
    const { data } = await apiClient.get('/api/v1/donations/mine', { params })
    return {
      donations: data.data as Donation[],
      pagination: data.pagination,
    } satisfies DonationListResponse
  },
  getMyStats: async () => {
    const { data } = await apiClient.get('/api/v1/donations/mine/stats')
    return data.data as {
      totalDonations: number
      totalKg: number
      completedDonations: number
      activeDonations: number
      pendingAssessments: number
      activePickups: number
      monthlyDonations: { month: string; donations: number; kg: number }[]
      weeklyDistribution: { day: string; kg: number }[]
      dailyDonations: { day: string; donations: number; kg: number }[]
      categoryDistribution: { category: string; donations: number; kg: number }[]
    }
  },
  get: async (id: string) => {
    const { data } = await apiClient.get(`/api/v1/donations/${id}`)
    return data.data.donation as Donation & { donorId?: { name?: string; email?: string } }
  },
  create: async (form: FormData) => {
    const { data } = await apiClient.post('/api/v1/donations', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data.data.donation as Donation
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.patch(`/api/v1/donations/${id}`, payload)
    return data.data.donation as Donation
  },
  cancel: async (id: string) => {
    const { data } = await apiClient.post(`/api/v1/donations/${id}/cancel`)
    return data.data.donation as Donation
  },
  assess: async (id: string) => {
    const { data } = await apiClient.post(`/api/v1/donations/${id}/assess`)
    return {
      donation: data.data.donation as Donation,
      assessment: data.data.assessment as FoodAssessment,
    }
  },
  getAssessment: async (id: string) => {
    const { data } = await apiClient.get(`/api/v1/donations/${id}/assessment`)
    return data.data.assessment as FoodAssessment
  },
}

export interface NgoMatch {
  ngo: {
    _id: string
    organizationName: string
    address?: string
    serviceRadius?: number
    receivingCapacity?: number
    foodRequirements?: string[]
    availabilityStatus: string
    verificationStatus: string
  }
  distanceKm: number | null
  matchScore: number
  breakdown: Record<
    string,
    { score: number; weight: number; km?: number | null }
  >
}

export interface DonationRequestItem {
  _id: string
  donationId?: Donation & { donorId?: { name?: string; email?: string } }
  ngoId?: {
    _id: string
    organizationName: string
    address?: string
    availabilityStatus?: string
  }
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  initiatedBy?: 'donor' | 'ngo'
  message?: string
  respondedAt?: string
  createdAt: string
}

export const matchingApi = {
  suggestNGOs: async (donationId: string) => {
    const { data } = await apiClient.get(`/api/v1/matching/donations/${donationId}/ngos`)
    return {
      donation: data.data.donation,
      weights: data.data.weights,
      matches: data.data.matches as NgoMatch[],
    }
  },
  confirmMatch: async (donationId: string, ngoId: string, message?: string) => {
    const { data } = await apiClient.post(`/api/v1/matching/donations/${donationId}/match`, {
      ngoId,
      message,
    })
    return { request: data.data.request, donation: data.data.donation as Donation }
  },
  listAvailableForNgo: async () => {
    const { data } = await apiClient.get('/api/v1/matching/available')
    return data.data as NgoAvailableDonation[]
  },
}

export interface NgoAvailableDonation {
  donation: Donation & { donorId?: { _id: string; name?: string } }
  matchScore: number
  distanceKm: number | null
  breakdown: Record<string, { score: number; weight: number; km?: number | null }>
}

export const requestApi = {
  create: async (donationId: string, message?: string) => {
    const { data } = await apiClient.post('/api/v1/requests/request-donation', { donationId, message })
    return { request: data.data.request as DonationRequestItem, donation: data.data.donation as Donation }
  },
  listMine: async (params: { status?: string; page?: number; limit?: number } = {}) => {
    const { data } = await apiClient.get('/api/v1/requests/mine', { params })
    return { requests: data.data as DonationRequestItem[], pagination: data.pagination }
  },
  respond: async (id: string, action: 'accept' | 'reject', message?: string) => {
    const { data } = await apiClient.post(`/api/v1/requests/${id}/respond`, { action, message })
    return { request: data.data.request, donation: data.data.donation as Donation }
  },
}

export interface PickupTask {
  _id: string
  donationId?: Donation
  ngoId?: { _id: string; organizationName: string; address?: string; mapsLink?: string; location?: { type: string; coordinates: number[] } }
  donorId?: { _id: string; name?: string; email?: string }
  volunteerId?: { _id: string; name?: string; email?: string }
  pickupAddress?: string
  deliveryAddress?: string
  estimatedDistance?: number
  estimatedDuration?: number
  assignmentStatus: string
  deliveryProof?: {
    otp?: string
    verified?: boolean
    verifiedAt?: string
    photoUrl?: string
  }
  routeCoordinates?: number[][]
  routeInfo?: { source?: 'osrm' | 'fallback' | 'none'; straightLineKm?: number; roadDistanceKm?: number; durationMin?: number }
  volunteerLocation?: { type: string; coordinates: number[] }
  volunteerVehicle?: string
  pickupTime?: string
  deliveryTime?: string
  createdAt: string
}

export interface VolunteerMatch {
  volunteer: {
    _id: string
    userId: string
    name?: string
    email?: string
    phone?: string
    vehicleType: string
    availabilityStatus: string
  }
  distanceKm: number | null
  score: number
  breakdown: Record<string, { score: number; weight: number; km?: number | null }>
}

export const pickupApi = {
  suggest: async (donationId: string) => {
    const { data } = await apiClient.get(`/api/v1/pickups/suggest/${donationId}`)
    return { donation: data.data.donation, matches: data.data.matches as VolunteerMatch[] }
  },
  assign: async (donationId: string, volunteerId?: string) => {
    const { data } = await apiClient.post('/api/v1/pickups/assign', { donationId, volunteerId })
    return data.data.assignment as PickupTask
  },
  listMine: async (params: { status?: string; page?: number; limit?: number } = {}) => {
    const { data } = await apiClient.get('/api/v1/pickups/mine', { params })
    return { tasks: data.data as PickupTask[], pagination: data.pagination }
  },
  updateStatus: async (id: string, status: string) => {
    const { data } = await apiClient.post(`/api/v1/pickups/${id}/status`, { status })
    return data.data.task as PickupTask
  },
  verifyDelivery: async (id: string, payload: { otp?: string; photo?: File | null }) => {
    const form = new FormData()
    if (payload.otp) form.append('otp', payload.otp)
    if (payload.photo) form.append('image', payload.photo)
    const { data } = await apiClient.post(`/api/v1/pickups/${id}/verify-delivery`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data.data.task as PickupTask
  },
  listAvailable: async () => {
    const { data } = await apiClient.get('/api/v1/pickups/available')
    return data.data as AvailableTask[]
  },
  claim: async (donationId: string) => {
    const { data } = await apiClient.post('/api/v1/pickups/claim', { donationId })
    return data.data.assignment as PickupTask
  },
}

export interface AvailableTask {
  _id: string
  foodName: string
  foodCategory?: string
  quantity: number
  unit: string
  pickupAddress?: string
  mapsLink?: string
  location?: { type: string; coordinates: number[] }
  freshnessScore?: number
  urgencyLevel?: string
  status: string
  image?: string
  createdAt: string
  donorId?: { _id: string; name?: string }
  ngo?: { _id: string; organizationName: string; address?: string; mapsLink?: string; location?: { type: string; coordinates: number[] } } | null
}

export interface MyVolunteerProfile {
  volunteer: {
    _id: string
    userId: string
    vehicleType?: string
    availabilityStatus?: string
    assignedTasks?: string[]
    completedTasks?: string[]
    currentLocation?: { type: string; coordinates: number[] }
    createdAt: string
  }
  user: { _id: string; name?: string; email?: string; phone?: string; isVerified?: boolean }
}

export const volunteerApi = {
  getMe: async () => {
    const { data } = await apiClient.get('/api/v1/volunteers/me')
    return data.data as MyVolunteerProfile
  },
  updateMe: async (payload: { vehicleType?: string; availabilityStatus?: string }) => {
    const { data } = await apiClient.patch('/api/v1/volunteers/me', payload)
    return data.data.volunteer as MyVolunteerProfile['volunteer']
  },
}

export const volunteerDirectoryApi = {
  list: async () => {
    const { data } = await apiClient.get('/api/v1/volunteers')
    return data.data as DirectoryVolunteer[]
  },
}

export const routingApi = {
  route: async (from: number[], to: number[]) => {
    const { data } = await apiClient.post('/api/v1/routing/route', { from, to })
    return data.data as {
      source: 'osrm' | 'fallback'
      roadDistanceKm: number | null
      durationMin: number | null
      coordinates: number[][]
      straightLineKm: number
    }
  },
  trip: async (stops: number[][]) => {
    const { data } = await apiClient.post('/api/v1/routing/trip', { stops })
    return data.data as {
      source: 'osrm' | 'fallback'
      roadDistanceKm: number | null
      durationMin: number | null
      coordinates: number[][]
      waypointOrder: number[]
      straightLineKm: number
    }
  },
  resolveMapsLink: async (url: string) => {
    const { data } = await apiClient.get('/api/v1/routing/resolve', { params: { url } })
    return data.data as { destination: string; resolvedUrl: string | null; source: string }
  },
}

export interface ForecastPrediction {
  date: string
  category: string
  quantity: number
}

export interface ForecastResult {
  mode: 'model' | 'baseline' | 'empty'
  modelType: string | null
  sampleData: boolean
  message: string
  horizonDays: number
  startDate: string
  validationR2?: number | null
  predictions: ForecastPrediction[]
}

export interface StoredPrediction {
  _id: string
  targetPeriod: string
  foodCategory: string
  predictedDemand?: number
  predictedSurplus?: number
  unit: string
  modelType?: string
  confidenceScore?: number
  sampleData: boolean
  generatedAt: string
}

export interface ForecastSummary {
  history: {
    daily: { date: string; quantity: number }[]
    byCategory: { category: string; quantity: number }[]
    totalRecords: number
    days: number
  }
  seriesCounts: { demandRecords: number; surplusRecords: number }
  latestDemand: StoredPrediction[]
  latestSurplus: StoredPrediction[]
}

export const forecastApi = {
  summary: async () => {
    const { data } = await apiClient.get('/api/v1/forecasts/summary')
    return data.data as ForecastSummary
  },
  generateDemand: async () => {
    const { data } = await apiClient.post('/api/v1/forecasts/demand/generate')
    return data.data as { forecast: ForecastResult; stored: number; seriesRecords: number }
  },
  generateSurplus: async () => {
    const { data } = await apiClient.post('/api/v1/forecasts/surplus/generate')
    return data.data as { forecast: ForecastResult; stored: number; seriesRecords: number }
  },
}

export interface NgoProfile {
  _id: string
  organizationName: string
  registrationNumber?: string
  address?: string
  mapsLink?: string
  serviceRadius?: number
  receivingCapacity?: number
  foodRequirements?: string[]
  availabilityStatus?: 'available' | 'busy' | 'offline'
  verificationStatus?: 'pending' | 'verified' | 'rejected'
  userId?: string
  createdAt: string
}

export interface NgoStats {
  pendingRequests: number
  acceptedRequests: number
  receivedKgThisMonth: number
  receivedItemsThisMonth: number
  activePickups: number
  availableMatches: number
  weeklyDistribution: { day: string; units: Record<string, number> }[]
}

export interface DirectoryNgo {
  _id: string
  organizationName: string
  address?: string
  mapsLink?: string
  serviceRadius?: number
  receivingCapacity?: number
  foodRequirements?: string[]
  availabilityStatus?: string
  verificationStatus?: string
  location?: { type: string; coordinates: number[] }
  createdAt: string
}

export interface DirectoryVolunteer {
  _id: string
  userId?: string
  name: string
  phone?: string
  email?: string
  isVerified?: boolean
  vehicleType?: string
  availabilityStatus?: string
  completedTasks: number
  activeTasks: number
  currentLocation?: { type: string; coordinates: number[] }
  createdAt: string
}

export const ngoApi = {
  listDirectory: async () => {
    const { data } = await apiClient.get('/api/v1/ngos/directory')
    return data.data as DirectoryNgo[]
  },
  getMe: async () => {
    const { data } = await apiClient.get('/api/v1/ngos/me')
    return data.data as { ngo: NgoProfile; user: AuthUser }
  },
  getStats: async () => {
    const { data } = await apiClient.get('/api/v1/ngos/me/stats')
    return data.data as NgoStats
  },
  updateMe: async (payload: Partial<Pick<NgoProfile, 'organizationName' | 'registrationNumber' | 'address' | 'mapsLink' | 'serviceRadius' | 'receivingCapacity' | 'foodRequirements' | 'availabilityStatus'>>) => {
    const { data } = await apiClient.patch('/api/v1/ngos/me', payload)
    return data.data.ngo as NgoProfile
  },
}

export interface AppNotification {
  _id: string
  type: string
  title: string
  message: string
  isRead: boolean
  relatedId?: string
  relatedModel?: string
  createdAt: string
}

export const notificationApi = {
  listMine: async (unreadOnly = false) => {
    const { data } = await apiClient.get('/api/v1/notifications/mine', {
      params: unreadOnly ? { unread: 'true' } : {},
    })
    return {
      notifications: data.data.notifications as AppNotification[],
      unreadCount: data.data.unreadCount as number,
    }
  },
  markRead: async (id: string) => {
    await apiClient.post(`/api/v1/notifications/${id}/read`)
  },
  markAllRead: async () => {
    await apiClient.post('/api/v1/notifications/read-all')
  },
}

export const getApiStatus = async () => {
  const { data } = await apiClient.get('/api/status')
  return data
}

/* ---------- Admin ---------- */

export interface AdminStats {
  totalUsers: number
  donors: number
  ngos: number
  volunteers: number
  admins: number
  totalNGOs: number
  verifiedNGOs: number
  pendingNGOs: number
  totalVolunteers: number
  totalDonations: number
  availableDonations: number
  completedDonations: number
  inProgressDonations: number
  cancelledDonations: number
  activePickups: number
  pendingRequests: number
  pendingAssessments: number
  foodRescuedKg: number
  foodRescuedItems: number
  feedbackCount: number
  averageRating: number | null
}

export interface MonthlyDonation {
  month: string
  donations: number
  kg: number
}

export interface AdminAnalytics {
  monthlyDonations: MonthlyDonation[]
  categoryDistribution: { category: string; donations: number; kg: number }[]
  statusDistribution: { status: string; count: number }[]
  ngoPerformance: { ngoId: string; name: string; acceptedRequests: number; kg: number }[]
  volunteerActivity: { volunteerId: string; name: string; completedTasks: number; distanceKm: number }[]
  demandTrend: { month: string; acceptedRequests: number }[]
  surplusTrend: { month: string; kg: number }[]
}

export interface AdminUser {
  _id: string
  name: string
  email: string
  phone?: string
  role: 'donor' | 'ngo' | 'volunteer' | 'admin'
  isVerified: boolean
  isActive: boolean
  createdAt: string
}

export interface AdminNGO {
  _id: string
  organizationName: string
  registrationNumber?: string
  address?: string
  serviceRadius?: number
  receivingCapacity?: number
  verificationStatus: 'pending' | 'verified' | 'rejected'
  availabilityStatus: string
  verificationDocuments?: string[]
  userId?: { _id: string; name: string; email: string; phone?: string; isActive: boolean }
  createdAt: string
}

export interface AdminVolunteer {
  _id: string
  vehicleType: string
  availabilityStatus: 'available' | 'busy' | 'offline'
  assignedTasks: string[]
  completedTasks: string[]
  userId?: { _id: string; name: string; email: string; phone?: string; isActive: boolean }
  createdAt: string
}

export interface AdminDonation {
  _id: string
  foodName: string
  foodCategory: string
  quantity: number
  unit: string
  foodType: string
  status: string
  freshnessScore?: number
  urgencyLevel?: string
  preparationDate: string
  createdAt: string
  donorId?: { _id: string; name: string; email: string }
}

export interface AdminPickup {
  _id: string
  assignmentStatus: string
  estimatedDistance?: number
  estimatedDuration?: number
  routeInfo?: { source: string; roadDistanceKm?: number }
  volunteerId?: { _id: string; name: string; email: string }
  donorId?: { _id: string; name: string; email: string }
  ngoId?: { _id: string; organizationName: string }
  donationId?: { _id: string; foodName: string; foodCategory: string; quantity: number; unit: string; status: string }
  createdAt: string
}

export interface AdminAssessment {
  _id: string
  prediction: 'fresh_looking' | 'visibly_deteriorated' | 'uncertain'
  confidence?: number
  priority?: string
  freshnessScore?: number
  safeHandlingStatus: string
  assessedAt: string
  imageUrl?: string
  donationId?: { _id: string; foodName: string; foodCategory: string; status: string } | null
}

export interface AdminFeedback {
  _id: string
  rating: number
  comment?: string
  createdAt: string
  userId?: { _id: string; name: string; email: string; role: string }
  donationId?: { _id: string; foodName: string } | null
}

export interface AdminActivityLog {
  _id: string
  action: string
  entity: string
  entityId?: string
  details?: Record<string, unknown>
  createdAt: string
  actorId?: { _id: string; name: string; role: string } | null
}

export const adminApi = {
  stats: async () => {
    const { data } = await apiClient.get('/api/v1/admin/stats')
    return data.data as AdminStats
  },
  analytics: async () => {
    const { data } = await apiClient.get('/api/v1/admin/analytics')
    return data.data as AdminAnalytics
  },
  activity: async () => {
    const { data } = await apiClient.get('/api/v1/admin/activity')
    return data.data.logs as AdminActivityLog[]
  },
  users: async (params: { role?: string; q?: string; page?: number; limit?: number } = {}) => {
    const { data } = await apiClient.get('/api/v1/admin/users', { params })
    return data.data as { users: AdminUser[]; total: number; page: number; limit: number }
  },
  updateUser: async (id: string, payload: { isActive?: boolean; isVerified?: boolean }) => {
    const { data } = await apiClient.patch(`/api/v1/admin/users/${id}`, payload)
    return data.data.user as AdminUser
  },
  ngos: async (params: { status?: string; q?: string } = {}) => {
    const { data } = await apiClient.get('/api/v1/admin/ngos', { params })
    return data.data as { ngos: AdminNGO[]; total: number }
  },
  verifyNgo: async (id: string, status: 'pending' | 'verified' | 'rejected') => {
    const { data } = await apiClient.patch(`/api/v1/admin/ngos/${id}/verify`, { status })
    return data.data.ngo as AdminNGO
  },
  volunteers: async (params: { status?: string; q?: string } = {}) => {
    const { data } = await apiClient.get('/api/v1/admin/volunteers', { params })
    return data.data as { volunteers: AdminVolunteer[]; total: number }
  },
  updateVolunteer: async (id: string, availabilityStatus: 'available' | 'busy' | 'offline') => {
    const { data } = await apiClient.patch(`/api/v1/admin/volunteers/${id}`, { availabilityStatus })
    return data.data.volunteer as AdminVolunteer
  },
  donations: async (params: { status?: string; q?: string; page?: number; limit?: number } = {}) => {
    const { data } = await apiClient.get('/api/v1/admin/donations', { params })
    return data.data as { donations: AdminDonation[]; total: number; page: number; limit: number }
  },
  pickups: async (activeOnly = false) => {
    const { data } = await apiClient.get('/api/v1/admin/pickups', { params: { active: activeOnly ? 'true' : 'false' } })
    return data.data as { pickups: AdminPickup[]; total: number }
  },
  assessments: async () => {
    const { data } = await apiClient.get('/api/v1/admin/assessments')
    return data.data as {
      assessments: AdminAssessment[]
      total: number
      byPrediction: Record<string, number>
    }
  },
  feedback: async (params: { page?: number; limit?: number } = {}) => {
    const { data } = await apiClient.get('/api/v1/admin/feedback', { params })
    return data.data as {
      feedback: AdminFeedback[]
      total: number
      page: number
      limit: number
      averageRating: number | null
    }
  },
  deleteFeedback: async (id: string) => {
    await apiClient.delete(`/api/v1/admin/feedback/${id}`)
  },
  exportUrl: (dataset: 'donations' | 'users' | 'feedback') =>
    `${API_BASE_URL}/api/v1/admin/export/${dataset}`,
  exportDownload: async (dataset: 'donations' | 'users' | 'feedback') => {
    const token = localStorage.getItem(TOKEN_KEY)
    const res = await fetch(`${API_BASE_URL}/api/v1/admin/export/${dataset}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('Export failed')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dataset}.csv`
    a.click()
    URL.revokeObjectURL(url)
  },
}
