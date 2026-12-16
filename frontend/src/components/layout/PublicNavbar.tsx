import { useState } from 'react'
import { Leaf, Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { roleHome, useAuth } from '../../context/AuthContext'

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/features', label: 'Features' },
  { to: '/contact', label: 'Contact' },
]

export function PublicNavbar() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold text-primary-dark">FoodRescue</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `text-sm font-medium ${isActive ? 'text-primary' : 'text-text-secondary hover:text-text'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <Link
              to={roleHome[user.role]}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-secondary"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-light-green"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-secondary"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-text-secondary md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-slate-100 bg-white px-4 py-4 md:hidden">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary hover:bg-light-green"
            >
              {l.label}
            </NavLink>
          ))}
          <div className="mt-3 flex gap-3">
            {user ? (
              <Link to={roleHome[user.role]} onClick={() => setOpen(false)} className="flex-1 rounded-full bg-primary px-4 py-2 text-center text-sm font-semibold text-white">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-full border border-primary px-4 py-2 text-center text-sm font-semibold text-primary">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-primary px-4 py-2 text-center text-sm font-semibold text-white">
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
