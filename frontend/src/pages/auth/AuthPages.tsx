import { useState, type FormEvent } from 'react'
import { ArrowLeft, Leaf, Mail, Lock, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { roleHome, useAuth } from '../../context/AuthContext'
import { authApi } from '../../services/api'

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-text">{title}</h1>
            <p className="mt-1 text-sm text-text-secondary">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-4 py-2.5 pl-10 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'

function Field({ icon: Icon, ...props }: { icon: typeof Mail } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
      <input {...props} className={inputCls} />
    </div>
  )
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm font-medium text-red-600">
      {message}
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    try {
      const user = await login(String(fd.get('email')), String(fd.get('password')))
      navigate(roleHome[user.role], { replace: true })
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Login failed. Check your connection and try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your FoodRescue account">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorBox message={error} />}
        <Field icon={Mail} name="email" type="email" required placeholder="Email address" />
        <Field icon={Lock} name="password" type="password" required placeholder="Password" />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <button
          disabled={loading}
          className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
        <p className="text-center text-xs text-text-secondary">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-primary">Register</Link>
        </p>
      </form>
      <div className="mt-4 rounded-xl bg-slate-50 p-3 text-center text-[11px] text-text-secondary">
        Demo accounts: donor@ · ngo@ · volunteer@ · admin@foodrescue.org — password: DevOnly@12345
      </div>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState<'donor' | 'ngo' | 'volunteer'>('donor')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    const payload = {
      name: String(fd.get('name')),
      email: String(fd.get('email')),
      password: String(fd.get('password')),
      role,
      phone: String(fd.get('phone') || ''),
      organizationName: role === 'ngo' ? String(fd.get('organizationName') || '') : undefined,
      vehicleType: role === 'volunteer' ? String(fd.get('vehicleType') || 'bike') : undefined,
    }
    try {
      const user = await register(payload)
      navigate(roleHome[user.role], { replace: true })
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { message?: string; details?: { message: string }[] } } })?.response?.data
      const msg = data?.details?.map((d) => d.message).join(', ') || data?.message || 'Registration failed.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Create account" subtitle="Join the FoodRescue community">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorBox message={error} />}
        <div className="grid grid-cols-3 gap-2">
          {(['donor', 'ngo', 'volunteer'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-xl border px-2 py-2 text-sm font-semibold capitalize ${
                role === r ? 'border-primary bg-light-green text-primary' : 'border-slate-200 text-text-secondary'
              }`}
            >
              {r === 'ngo' ? 'NGO' : r}
            </button>
          ))}
        </div>
        <Field icon={User} name="name" required placeholder="Full name" />
        {role === 'ngo' && <Field icon={User} name="organizationName" required placeholder="Organization name" />}
        <Field icon={Mail} name="email" type="email" required placeholder="Email address" />
        <Field icon={Mail} name="phone" type="tel" placeholder="Phone (optional)" />
        {role === 'volunteer' && (
          <select name="vehicleType" className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary">
            <option value="bike">Bike</option>
            <option value="bicycle">Bicycle</option>
            <option value="car">Car</option>
            <option value="van">Van</option>
            <option value="on-foot">On foot</option>
          </select>
        )}
        <Field icon={Lock} name="password" type="password" required placeholder="Password (min 8 chars)" />
        <button
          disabled={loading}
          className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
        >
          {loading ? 'Creating account...' : `Register as ${role === 'ngo' ? 'NGO' : role}`}
        </button>
        <p className="text-center text-xs text-text-secondary">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-primary">Login</Link>
        </p>
      </form>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const token = new URLSearchParams(window.location.search).get('token') ?? ''

  if (!token) {
    return (
      <AuthShell title="Invalid link" subtitle="This password reset link is missing its token.">
        <Link to="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
          Request a new reset link
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Your reset link is valid for 1 hour">
      {done ? (
        <div className="space-y-4 text-center">
          <div className="rounded-xl bg-light-green p-4 text-sm font-medium text-primary">
            Password updated successfully.
          </div>
          <Link to="/login" className="inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-secondary">
            Go to Login
          </Link>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            setError('')
            setLoading(true)
            const password = String(new FormData(e.currentTarget).get('password'))
            try {
              await authApi.resetPassword(token, password)
              setDone(true)
            } catch (err: unknown) {
              const msg =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
                'Reset failed. The link may have expired.'
              setError(msg)
            } finally {
              setLoading(false)
            }
          }}
          className="space-y-4"
        >
          {error && <ErrorBox message={error} />}
          <Field icon={Lock} name="password" type="password" required placeholder="New password (min 8 chars)" />
          <button
            disabled={loading}
            className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  return (
    <AuthShell title="Reset password" subtitle="Enter your email and we'll send a reset link">
      {sent ? (
        <div className="rounded-xl bg-light-green p-4 text-center text-sm font-medium text-primary">
          If an account exists, a reset link has been sent. Check your email.
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            setError('')
            setLoading(true)
            const email = String(new FormData(e.currentTarget).get('email'))
            try {
              await authApi.forgotPassword(email)
              setSent(true)
            } catch {
              setError('Something went wrong. Please try again.')
            } finally {
              setLoading(false)
            }
          }}
          className="space-y-4"
        >
          {error && <ErrorBox message={error} />}
          <Field icon={Mail} name="email" type="email" required placeholder="Email address" />
          <button
            disabled={loading}
            className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-secondary disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <p className="text-center text-xs text-text-secondary">
            Remembered it?{' '}
            <Link to="/login" className="font-semibold text-primary">Back to login</Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}
