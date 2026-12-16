export interface Donation {
  id: string
  foodName: string
  category: string
  quantity: number
  unit: string
  foodType: 'Vegetarian' | 'Non-Vegetarian'
  preparedAt: string
  status: DonationStatus
  ngo?: string
  image?: string
}

export type DonationStatus =
  | 'Pending'
  | 'Matched'
  | 'Accepted'
  | 'Pickup Scheduled'
  | 'Delivered'
  | 'Cancelled'

export interface Ngo {
  id: string
  name: string
  location: string
  distanceKm: number
  requirements: string[]
  capacityKg: number
  verified: boolean
  initials: string
  color: string
}

export interface Volunteer {
  id: string
  name: string
  role: string
  availability: 'Available' | 'Busy' | 'Offline'
  location: string
  tasksCompleted: number
  initials: string
  color: string
}

export interface Notification {
  id: string
  title: string
  description: string
  time: string
  read: boolean
  type: 'donation' | 'ngo' | 'volunteer' | 'delivery' | 'system'
}

export interface Activity {
  id: string
  text: string
  detail: string
  time: string
  color: string
}

export const chartData = [
  { month: 'Jul', donations: 900, deliveries: 780 },
  { month: 'Aug', donations: 1100, deliveries: 950 },
  { month: 'Sep', donations: 1250, deliveries: 1100 },
  { month: 'Oct', donations: 1400, deliveries: 1250 },
  { month: 'Nov', donations: 1350, deliveries: 1300 },
  { month: 'Dec', donations: 1500, deliveries: 1350 },
]

export const donations: Donation[] = [
  { id: 'D-1042', foodName: 'Fresh Vegetables', category: 'Vegetables', quantity: 12, unit: 'kg', foodType: 'Vegetarian', preparedAt: 'Today, 9:30 AM', status: 'Delivered', ngo: 'Hope Foundation' },
  { id: 'D-1041', foodName: 'Cooked Rice', category: 'Cooked Food', quantity: 8, unit: 'kg', foodType: 'Vegetarian', preparedAt: 'Today, 8:15 AM', status: 'Pickup Scheduled', ngo: 'City Food Bank' },
  { id: 'D-1040', foodName: 'Fruits Basket', category: 'Fruits', quantity: 5, unit: 'kg', foodType: 'Vegetarian', preparedAt: 'Yesterday, 6:00 PM', status: 'Matched', ngo: 'Green Plate NGO' },
  { id: 'D-1039', foodName: 'Leftover Biryani', category: 'Cooked Food', quantity: 10, unit: 'kg', foodType: 'Non-Vegetarian', preparedAt: 'Yesterday, 2:00 PM', status: 'Accepted', ngo: 'Community Kitchen' },
  { id: 'D-1038', foodName: 'Bread & Bakery', category: 'Bakery', quantity: 15, unit: 'kg', foodType: 'Vegetarian', preparedAt: 'Dec 10, 7:00 PM', status: 'Delivered', ngo: 'Hope Foundation' },
  { id: 'D-1037', foodName: 'Salad Platter', category: 'Vegetables', quantity: 4, unit: 'kg', foodType: 'Vegetarian', preparedAt: 'Dec 9, 1:00 PM', status: 'Cancelled' },
]

export const ngos: Ngo[] = [
  { id: 'N-01', name: 'Hope Foundation', location: 'Indiranagar, Bengaluru', distanceKm: 2.4, requirements: ['Vegetarian', 'Cooked Food'], capacityKg: 120, verified: true, initials: 'HF', color: 'bg-blue-100 text-blue-600' },
  { id: 'N-02', name: 'Green Plate NGO', location: 'Koramangala, Bengaluru', distanceKm: 3.8, requirements: ['Fruits', 'Vegetables'], capacityKg: 80, verified: true, initials: 'GP', color: 'bg-green-100 text-green-600' },
  { id: 'N-03', name: 'Community Kitchen', location: 'HSR Layout, Bengaluru', distanceKm: 5.1, requirements: ['Cooked Food'], capacityKg: 150, verified: true, initials: 'CK', color: 'bg-purple-100 text-purple-600' },
  { id: 'N-04', name: 'City Food Bank', location: 'MG Road, Bengaluru', distanceKm: 6.7, requirements: ['Bakery', 'Grains'], capacityKg: 200, verified: false, initials: 'FB', color: 'bg-orange-100 text-orange-600' },
]

export const volunteers: Volunteer[] = [
  { id: 'V-01', name: 'Arun Kumar', role: 'Volunteer', availability: 'Available', location: 'Indiranagar', tasksCompleted: 42, initials: 'AK', color: 'bg-primary/10 text-primary' },
  { id: 'V-02', name: 'Priya Nair', role: 'Volunteer', availability: 'Available', location: 'Koramangala', tasksCompleted: 38, initials: 'PN', color: 'bg-blue-100 text-blue-600' },
  { id: 'V-03', name: 'Rahul Verma', role: 'Volunteer', availability: 'Busy', location: 'HSR Layout', tasksCompleted: 51, initials: 'RV', color: 'bg-purple-100 text-purple-600' },
]

export const notifications: Notification[] = [
  { id: 'NT-1', title: 'New donation nearby', description: 'A donor 1.2 km away posted fresh vegetables.', time: '2 min ago', read: false, type: 'donation' },
  { id: 'NT-2', title: 'Your pickup is assigned', description: 'Volunteer Aman K. will collect your donation at 4:30 PM.', time: '18 min ago', read: false, type: 'volunteer' },
  { id: 'NT-3', title: 'Delivery completed', description: 'Your donation was delivered to Hope Foundation.', time: '1 hr ago', read: false, type: 'delivery' },
  { id: 'NT-4', title: 'NGO verified', description: 'Green Plate NGO completed verification.', time: '3 hrs ago', read: true, type: 'ngo' },
  { id: 'NT-5', title: 'Weekly impact report', description: 'Your donations rescued 48 kg of food this week.', time: '1 day ago', read: true, type: 'system' },
]

export const activities: Activity[] = [
  { id: 'A-1', text: 'New donation received', detail: 'Fresh vegetables · 5 kg', time: '2 min ago', color: 'bg-green-500' },
  { id: 'A-2', text: 'NGO accepted donation', detail: 'Hope Foundation', time: '5 min ago', color: 'bg-blue-500' },
  { id: 'A-3', text: 'Volunteer assigned', detail: 'Arun Kumar', time: '10 min ago', color: 'bg-purple-500' },
  { id: 'A-4', text: 'Food delivered', detail: "To Children's Home", time: '15 min ago', color: 'bg-orange-500' },
]

export const categoryData = [
  { name: 'Vegetables', value: 40, color: '#16a34a' },
  { name: 'Fruits', value: 30, color: '#2384f5' },
  { name: 'Cooked Food', value: 20, color: '#9747e8' },
  { name: 'Others', value: 10, color: '#f59e0b' },
]

export const weeklyDistribution = [
  { day: 'Mon', kg: 32 },
  { day: 'Tue', kg: 45 },
  { day: 'Wed', kg: 38 },
  { day: 'Thu', kg: 52 },
  { day: 'Fri', kg: 61 },
  { day: 'Sat', kg: 74 },
  { day: 'Sun', kg: 58 },
]
