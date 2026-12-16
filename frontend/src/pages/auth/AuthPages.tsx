import { useState, type FormEvent } from 'react'
import { ArrowLeft, Bike, Building2, Check, Gift, Leaf, Mail, Lock, User } from 'lucide-react'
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
        <div className="rounded-3xl border border-slate-100 bg-card p-8 shadow-sm">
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

const ROLES = [
  {
    value: 'donor' as const,
    label: 'Donor',
    desc: 'Donate surplus food and track where it goes',
    icon: Gift,
  },
  {
    value: 'ngo' as const,
    label: 'NGO',
    desc: 'Receive donations and coordinate distributions',
    icon: Building2,
  },
  {
    value: 'volunteer' as const,
    label: 'Volunteer',
    desc: 'Pick up and deliver food to NGOs near you',
    icon: Bike,
  },
]

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2>(1)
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
    <AuthShell
      title="Create account"
      subtitle={step === 1 ? 'Join the FoodRescue community' : `Register as ${role === 'ngo' ? 'NGO' : role}`}
    >
      {/* Step indicator */}
      <div className="mb-5 flex items-center gap-2">
        {[1, 2].map((s) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                step >= s ? 'bg-primary text-white' : 'bg-slate-200 text-text-secondary'
              }`}
            >
              {s}
            </span>
            <span className={`text-xs font-semibold ${step >= s ? 'text-text' : 'text-text-secondary'}`}>
              {s === 1 ? 'Role' : 'Details'}
            </span>
            {s === 1 && <span className="h-px flex-1 bg-slate-200" />}
          </div>
        ))}
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          {error && <ErrorBox message={error} />}
          <div className="grid grid-cols-1 gap-3">
            {ROLES.map((r) => {
              const selected = role === r.value
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition ${
                    selected
                      ? 'border-primary bg-light-green'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      selected ? 'bg-primary text-white' : 'bg-slate-100 text-text-secondary'
                    }`}
                  >
                    <r.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-text">{r.label}</p>
                    <p className="text-xs text-text-secondary">{r.desc}</p>
                  </div>
                  {selected && <Check className="h-5 w-5 shrink-0 text-primary" />}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-secondary"
          >
            Continue
          </button>
          <p className="text-center text-xs text-text-secondary">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-primary">Login</Link>
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <ErrorBox message={error} />}
          <div className="flex items-center justify-between rounded-xl bg-light-green px-3 py-2">
            <p className="text-xs font-semibold text-primary">
              Registering as <span className="uppercase">{role === 'ngo' ? 'NGO' : role}</span>
            </p>
            <button
              type="button"
              onClick={() => { setStep(1); setError('') }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Change
            </button>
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
          <button
            type="button"
            onClick={() => { setStep(1); setError('') }}
            className="w-full text-center text-xs font-semibold text-text-secondary hover:text-primary"
          >
            ← Back to role selection
          </button>
          <p className="text-center text-xs text-text-secondary">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-primary">Login</Link>
          </p>
        </form>
      )}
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
