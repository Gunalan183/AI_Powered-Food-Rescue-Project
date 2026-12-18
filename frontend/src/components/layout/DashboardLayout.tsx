import { useState, type ReactNode } from 'react'
import { Sidebar, type NavItem } from './Sidebar'
import { Header } from './Header'

interface DashboardLayoutProps {
  items: NavItem[]
  children: ReactNode
  headerTitle?: string
  headerSubtitle?: string
}

export function DashboardLayout({
  items,
  children,
  headerTitle,
  headerSubtitle,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        items={items}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
      />
      <div className={`transition-[padding] duration-200 ease-out ${sidebarCollapsed ? 'lg:pl-[4.5rem]' : 'lg:pl-60'}`}>
        <Header
          title={headerTitle}
          subtitle={headerSubtitle}
          onMenuClick={() => setSidebarOpen(true)}
          onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
