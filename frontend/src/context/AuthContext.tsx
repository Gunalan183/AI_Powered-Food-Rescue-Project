import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authApi, TOKEN_KEY, type AuthUser } from '../services/api'
import { connectSocket, disconnectSocket } from '../services/socket'

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (payload: Parameters<typeof authApi.register>[0]) => Promise<AuthUser>
  logout: () => void
  refreshMe: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const roleHome: Record<AuthUser['role'], string> = {
  donor: '/dashboard',
  ngo: '/ngo',
  volunteer: '/volunteer',
  admin: '/admin',
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [loading, setLoading] = useState(true)

  const persist = useCallback((auth: { user: AuthUser; token: string }) => {
    localStorage.setItem(TOKEN_KEY, auth.token)
    setToken(auth.token)
    setUser(auth.user)
    connectSocket(auth.token)
  }, [])

  const refreshMe = useCallback(async () => {
    const stored = localStorage.getItem(TOKEN_KEY)
    if (!stored) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await authApi.me()
      setUser(me)
      connectSocket(stored)
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshMe()
  }, [refreshMe])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login(email, password)
      persist(res)
      return res.user
    },
    [persist],
  )

  const register = useCallback(
    async (payload: Parameters<typeof authApi.register>[0]) => {
      const res = await authApi.register(payload)
      persist(res)
      return res.user
    },
    [persist],
  )

  const logout = useCallback(() => {
    authApi.logout().catch(() => {})
    disconnectSocket()
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout, refreshMe }),
    [user, token, loading, login, register, logout, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
