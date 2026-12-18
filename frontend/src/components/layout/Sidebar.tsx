import { Leaf, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  badge?: number
}

interface SidebarProps {
  items: NavItem[]
  open: boolean
  onClose: () => void
  collapsed?: boolean
}

export function Sidebar({ items, open, onClose, collapsed = false }: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-white/10 bg-gradient-to-b from-primary-dark via-sidebar to-primary px-4 py-6 transition-all duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 ${collapsed ? 'lg:w-[4.5rem] lg:px-2' : 'lg:w-60 lg:px-4'}`}
      >
        {/* Logo */}
        <div className={`mb-7 flex items-center px-1.5 ${collapsed ? 'lg:justify-center lg:px-0' : 'justify-between'}`}>
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-lime to-green-400 shadow-lg shadow-black/20">
              <Leaf className="h-5 w-5 text-primary-dark" />
            </div>
            <div className={`transition-opacity duration-200 ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="block text-lg font-extrabold tracking-tight text-white">FoodRescue</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-lime/80">AI Powered</span>
            </div>
          </Link>
          <button
            className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              end
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  collapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  isActive
                    ? 'bg-sidebar-active text-primary-dark shadow-md shadow-black/20'
                    : 'text-white/65 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-lime" />
                  )}
                  <item.icon
                    className={`h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-primary-dark' : 'text-white/50 group-hover:text-white'
                    }`}
                  />
                  <span className={`flex-1 ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                  {item.badge ? (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      collapsed ? 'lg:hidden' : ''
                    } ${isActive ? 'bg-primary-dark text-lime' : 'bg-red-500 text-white'}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer card — removed to maximize nav space */}
      </aside>
    </>
  )
}
