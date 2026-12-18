import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
} from 'lucide-react'
import { notifications } from '../../data/mockData'
import { useAuth } from '../../context/AuthContext'

interface HeaderProps {
  title?: string
  subtitle?: string
  onMenuClick: () => void
  onToggleSidebar?: () => void
  sidebarCollapsed?: boolean
}

export function Header({ title, subtitle, onMenuClick, onToggleSidebar, sidebarCollapsed }: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const unread = notifications.filter((n) => !n.read).length
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const initials = (user?.name ?? 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const roleLabel = user?.role ? user.role[0].toUpperCase() + user.role.slice(1) : 'User'

  const profileRoute: Record<string, string> = {
    donor: '/settings',
    ngo: '/ngo/profile',
    volunteer: '/volunteer/profile',
    admin: '/admin/settings',
  }
  const settingsRoute: Record<string, string> = {
    donor: '/settings',
    ngo: '/ngo/profile',
    volunteer: '/volunteer/profile',
    admin: '/admin/settings',
  }

  const goTo = (path: string) => {
    setProfileOpen(false)
    navigate(path)
  }

  const handleLogout = () => {
    logout()
    setProfileOpen(false)
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-line bg-card/80 px-4 py-3 backdrop-blur lg:px-6">
      <button
        className="rounded-lg p-2 text-text-secondary hover:bg-slate-100 lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {onToggleSidebar && (
        <button
          className="hidden rounded-lg border border-line bg-card p-2 text-text-secondary shadow-sm transition hover:bg-light-green hover:text-primary lg:block"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          title={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
        >
          {sidebarCollapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
        </button>
      )}

      <div className="min-w-0 flex-1">
        {title && <h1 className="truncate text-lg font-bold text-text">{title}</h1>}
        {subtitle && <p className="truncate text-xs text-text-secondary">{subtitle}</p>}
      </div>

      <div className="relative hidden w-64 md:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
        <input
          type="text"
          placeholder="Search donations, NGOs..."
          className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm outline-none focus:border-primary focus:bg-card"
        />
      </div>

      <div className="relative">
        <button
          className="relative rounded-full p-2 text-text-secondary hover:bg-slate-100"
          onClick={() => setNotifOpen((v) => !v)}
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
        {notifOpen && (
          <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-card shadow-lg">
            <p className="border-b border-slate-100 px-4 py-3 text-sm font-semibold">
              Notifications
            </p>
            <div className="max-h-72 overflow-y-auto">
              {notifications.slice(0, 4).map((n) => (
                <div key={n.id} className="border-b border-slate-50 px-4 py-3 last:border-0">
                  <p className="text-sm font-medium text-text">{n.title}</p>
                  <p className="mt-0.5 text-xs text-text-secondary">{n.description}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{n.time}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="relative">
        <button
          className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100"
          onClick={() => setProfileOpen((v) => !v)}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
            {initials}
          </div>
          <div className="hidden text-left sm:block">
            <p className="max-w-32 truncate text-sm font-semibold leading-tight text-text">
              {user?.name ?? 'User'}
            </p>
            <p className="text-xs leading-tight text-text-secondary">{roleLabel}</p>
          </div>
          <ChevronDown className="h-4 w-4 text-text-secondary" />
        </button>
        {profileOpen && (
          <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-card py-1 shadow-lg">
            <button onClick={() => goTo(profileRoute[user?.role ?? 'donor'] ?? '/settings')} className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50">
              <User className="h-4 w-4" /> Profile
            </button>
            <button onClick={() => goTo(settingsRoute[user?.role ?? 'donor'] ?? '/settings')} className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50">
              <Settings className="h-4 w-4" /> Settings
            </button>
            <button onClick={handleLogout} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-slate-50">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
