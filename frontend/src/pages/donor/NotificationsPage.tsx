import { NotificationCenter } from '../../components/notifications/NotificationCenter'
import { donorNav } from '../../routes/nav'

export function NotificationsPage() {
  return <NotificationCenter items={donorNav} subtitle="Stay updated on your donations" />
}
