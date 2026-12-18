import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Gift,
  LayoutDashboard,
  MapPin,
  Settings,
  Truck,
  Users,
  UserCheck,
  ClipboardList,
  History,
  Inbox,
  Building2,
  ShieldCheck,
  LogOut,
  User,
  Star,
} from 'lucide-react'
import type { NavItem } from '../components/layout/Sidebar'

export const donorNav: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Donations', to: '/my-donations', icon: Gift },
  { label: 'Add Donation', to: '/add-donation', icon: ClipboardList },
  { label: 'Track Orders', to: '/track-orders', icon: Truck },
  { label: 'NGO Directory', to: '/ngo-directory', icon: Building2 },
  { label: 'Volunteer', to: '/volunteers', icon: Users },
  { label: 'Notifications', to: '/notifications', icon: Bell, badge: 3 },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
  { label: 'Logout', to: '/login', icon: LogOut },
]

export const ngoNav: NavItem[] = [
  { label: 'Dashboard', to: '/ngo', icon: LayoutDashboard },
  { label: 'Received Donations', to: '/ngo/received', icon: Gift },
  { label: 'Donation Requests', to: '/ngo/requests', icon: Inbox },
  { label: 'Request Pickup', to: '/ngo/pickup', icon: Truck },
  { label: 'History', to: '/ngo/history', icon: History },
  { label: 'My Profile', to: '/ngo/profile', icon: User },
  { label: 'Notifications', to: '/ngo/notifications', icon: Bell, badge: 2 },
  { label: 'Logout', to: '/login', icon: LogOut },
]

export const volunteerNav: NavItem[] = [
  { label: 'Dashboard', to: '/volunteer', icon: LayoutDashboard },
  { label: 'My Tasks', to: '/volunteer/tasks', icon: ClipboardList },
  { label: 'My Routes', to: '/volunteer/routes', icon: MapPin },
  { label: 'History', to: '/volunteer/history', icon: History },
  { label: 'Profile', to: '/volunteer/profile', icon: User },
  { label: 'Notifications', to: '/volunteer/notifications', icon: Bell, badge: 1 },
  { label: 'Logout', to: '/login', icon: LogOut },
]

export const adminNav: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'User Management', to: '/admin/users', icon: Users },
  { label: 'NGO Verification', to: '/admin/ngo-verification', icon: ShieldCheck },
  { label: 'Volunteer Management', to: '/admin/volunteers', icon: UserCheck },
  { label: 'Donation Management', to: '/admin/donations', icon: Gift },
  { label: 'Pickup Monitoring', to: '/admin/pickups', icon: Truck },
  { label: 'AI Assessments', to: '/admin/assessments', icon: ClipboardList },
  { label: 'Demand Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Surplus Analytics', to: '/admin/analytics', icon: ArrowLeftRight },
  { label: 'Reports', to: '/admin/reports', icon: ClipboardList },
  { label: 'Feedback', to: '/admin/feedback', icon: Star },
  { label: 'System Settings', to: '/admin/settings', icon: Settings },
  { label: 'Logout', to: '/login', icon: LogOut },
]

export const donorNavAlt: NavItem[] = donorNav
