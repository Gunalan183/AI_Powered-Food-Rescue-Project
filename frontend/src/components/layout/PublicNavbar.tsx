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
    <header className="sticky top-4 z-50 px-4">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl border border-white/60 bg-card/60 px-5 shadow-lg shadow-primary/10 backdrop-blur-xl">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary shadow-md shadow-primary/30">
            <Leaf className="h-5 w-5 text-lime" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-primary-dark">FoodRescue</span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-line bg-white/50 p-1 backdrop-blur-md md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:bg-light-green hover:text-text'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Link
              to={roleHome[user.role]}
              className="rounded-full bg-gradient-to-r from-primary to-secondary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/25 transition hover:brightness-110"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-line-dark bg-white/50 px-5 py-2.5 text-sm font-bold text-primary-dark backdrop-blur-sm transition hover:border-primary hover:text-primary"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-gradient-to-r from-primary to-secondary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/25 transition hover:brightness-110"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-xl border border-line bg-white/50 p-2 text-text-secondary backdrop-blur-sm md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="mx-auto mt-2 max-w-6xl rounded-2xl border border-white/60 bg-card/80 p-3 shadow-xl backdrop-blur-xl md:hidden">
          <nav className="flex flex-col">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isActive ? 'bg-light-green text-primary' : 'text-text-secondary hover:bg-light-green'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-3 flex gap-3 border-t border-line pt-3">
            {user ? (
              <Link to={roleHome[user.role]} onClick={() => setOpen(false)} className="flex-1 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-bold text-white">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-full border border-line-dark bg-white/60 px-4 py-2.5 text-center text-sm font-bold text-primary-dark">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-bold text-white">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
