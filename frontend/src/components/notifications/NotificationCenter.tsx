import { useCallback, useEffect, useState } from 'react'
import { Bell, CheckCheck, Package, ShieldCheck, Truck, UserCheck } from 'lucide-react'
import { Card } from '../common/Card'
import { DashboardLayout } from '../layout/DashboardLayout'
import type { NavItem } from '../layout/Sidebar'
import { notificationApi, type AppNotification } from '../../services/api'
import { connectSocket, onNotification, type SocketNotification } from '../../services/socket'
import { useAuth } from '../../context/AuthContext'

const icons: Record<string, typeof Bell> = {
  donation: Package,
  match: ShieldCheck,
  acceptance: CheckCheck,
  assignment: UserCheck,
  pickup: Truck,
  delivery: Truck,
  completion: CheckCheck,
  cancellation: Bell,
  system: Bell,
}

const colors: Record<string, string> = {
  donation: 'bg-green-100 text-green-600',
  match: 'bg-blue-100 text-blue-600',
  acceptance: 'bg-green-100 text-green-600',
  assignment: 'bg-purple-100 text-purple-600',
  pickup: 'bg-orange-100 text-orange-600',
  delivery: 'bg-orange-100 text-orange-600',
  completion: 'bg-emerald-100 text-emerald-600',
  cancellation: 'bg-red-100 text-red-600',
  system: 'bg-slate-100 text-slate-600',
}

const timeAgo = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function NotificationCenter({ items, subtitle }: { items: NavItem[]; subtitle: string }) {
  const { token } = useAuth()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const res = await notificationApi.listMine()
      setNotifications(res.notifications)
      setUnreadCount(res.unreadCount)
    } catch {
      // backend offline — show empty
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Real-time socket notifications.
  useEffect(() => {
    if (!token) return
    const sock = connectSocket(token)
    if (!sock) return
    const off = onNotification((n: SocketNotification) => {
      setNotifications((prev) => [
        {
          _id: n.id,
          type: n.type,
          title: n.title,
          message: n.message,
          isRead: false,
          relatedId: n.relatedId,
          relatedModel: n.relatedModel,
          createdAt: n.createdAt,
        },
        ...prev,
      ])
      setUnreadCount((c) => c + 1)
    })
    return off
  }, [token])

  const markRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)))
    setUnreadCount((c) => Math.max(0, c - 1))
    await notificationApi.markRead(id).catch(() => {})
  }

  const markAll = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
    await notificationApi.markAllRead().catch(() => {})
  }

  return (
    <DashboardLayout items={items} headerTitle="Notifications" headerSubtitle={subtitle}>
      <Card
        action={
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                {unreadCount} unread
              </span>
            )}
            <button onClick={markAll} className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </button>
          </div>
        }
      >
        {loading ? (
          <p className="py-8 text-center text-sm text-text-secondary">Loading…</p>
        ) : notifications.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-secondary">No notifications yet.</p>
        ) : (
          <ul className="divide-y divide-slate-50">
            {notifications.map((n) => {
              const Icon = icons[n.type] ?? Bell
              return (
                <li key={n._id} className="flex items-start gap-4 py-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors[n.type] ?? colors.system}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm ${n.isRead ? 'font-medium text-text-secondary' : 'font-bold text-text'}`}>
                        {n.title}
                      </p>
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </div>
                    <p className="mt-0.5 text-sm text-text-secondary">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={() => markRead(n._id)}
                      className="shrink-0 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-primary hover:bg-light-green"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </DashboardLayout>
  )
}
