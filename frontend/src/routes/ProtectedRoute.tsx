import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth, roleHome } from '../context/AuthContext'
import type { AuthUser } from '../services/api'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  return <>{children}</>
}

export function RoleRoute({ roles, children }: { roles: AuthUser['role'][]; children: ReactNode }) {
  const { user } = useAuth()
  if (user && !roles.includes(user.role)) {
    return <Navigate to={roleHome[user.role]} replace />
  }
  return <>{children}</>
}
