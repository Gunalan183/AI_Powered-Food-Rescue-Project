import { useEffect, useState } from 'react'
import { CheckCircle2, Download, Loader2, Search, Trash2, XCircle } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { StatusBadge } from '../../components/common/StatusBadge'
import { adminNav } from '../../routes/nav'
import {
  adminApi,
  type AdminAssessment,
  type AdminDonation,
  type AdminFeedback,
  type AdminNGO,
  type AdminPickup,
  type AdminUser,
  type AdminVolunteer,
} from '../../services/api'
import { donationStatusLabel, formatDate } from '../../utils/donationStatus'
import { taskStatusLabel } from '../../utils/taskStatus'

const inputCls =
  'rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary'
const btnCls =
  'rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50'

function useAdminData<T>(fn: () => Promise<T>, depsKey: string) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    fn()
      .then((d) => alive && setData(d))
      .catch(() => alive && setError('Failed to load data.'))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey, tick])
  return { data, loading, error, reload: () => setTick((t) => t + 1) }
}

function AdminShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <DashboardLayout items={adminNav} headerTitle={title} headerSubtitle={subtitle}>
      {children}
    </DashboardLayout>
  )
}

function Loading() {
  return (
    <div className="flex justify-center py-12">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
    </div>
  )
}

function FilterTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`${btnCls} ${
            value === o.value ? 'bg-primary text-white' : 'border border-slate-200 text-text-secondary hover:bg-slate-50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------- 2. User Management ---------------- */

const ROLE_TABS = [
  { value: '', label: 'All' },
  { value: 'donor', label: 'Donors' },
  { value: 'ngo', label: 'NGOs' },
  { value: 'volunteer', label: 'Volunteers' },
  { value: 'admin', label: 'Admins' },
] as const

export function AdminUsersPage() {
  const [role, setRole] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const { data, loading, error, reload } = useAdminData(
    () => adminApi.users({ role: role || undefined, q: query || undefined, limit: 100 }),
    `${role}|${query}`,
  )

  const toggle = async (u: AdminUser) => {
    try {
      await adminApi.updateUser(u._id, { isActive: !u.isActive })
      reload()
    } catch (err) {
      alert((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Update failed')
    }
  }

  const verify = async (u: AdminUser) => {
    try {
      await adminApi.updateUser(u._id, { isVerified: !u.isVerified })
      reload()
    } catch {
      alert('Update failed')
    }
  }

  return (
    <AdminShell title="User Management" subtitle={`${data?.total ?? 0} registered users`}>
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs options={[...ROLE_TABS]} value={role} onChange={setRole} />
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault()
              setQuery(q)
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or email..."
              className={`${inputCls} w-full pl-9 sm:w-64`}
            />
          </form>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="pb-3 pr-4 font-semibold">Name</th>
                  <th className="pb-3 pr-4 font-semibold">Email</th>
                  <th className="pb-3 pr-4 font-semibold">Role</th>
                  <th className="pb-3 pr-4 font-semibold">Verified</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 pr-4 font-semibold">Joined</th>
                  <th className="pb-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.users.map((u) => (
                  <tr key={u._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 pr-4 font-medium text-text">{u.name}</td>
                    <td className="py-3 pr-4 text-text-secondary">{u.email}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-600">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        onClick={() => verify(u)}
                        className={u.isVerified ? 'text-green-600' : 'text-slate-400'}
                        title={u.isVerified ? 'Verified — click to revoke' : 'Not verified — click to verify'}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={u.isActive ? 'Verified' : 'Rejected'} />
                      <span className="ml-1 text-xs text-text-secondary">{u.isActive ? 'Active' : 'Disabled'}</span>
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">{formatDate(u.createdAt)}</td>
                    <td className="py-3">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => toggle(u)}
                          className={`${btnCls} ${u.isActive ? 'border border-red-200 text-red-600 hover:bg-red-50' : 'bg-green-600 text-white hover:bg-green-700'}`}
                        >
                          {u.isActive ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {data && data.users.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-sm text-text-secondary">No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 3. NGO Verification ---------------- */

const NGO_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
] as const

export function AdminNgoVerificationPage() {
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const { data, loading, error, reload } = useAdminData(
    () => adminApi.ngos({ status: status || undefined, q: query || undefined }),
    `${status}|${query}`,
  )

  const setVerification = async (ngo: AdminNGO, s: 'verified' | 'rejected' | 'pending') => {
    try {
      await adminApi.verifyNgo(ngo._id, s)
      reload()
    } catch {
      alert('Update failed')
    }
  }

  return (
    <AdminShell title="NGO Verification" subtitle="Review and verify NGO registrations">
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs options={[...NGO_TABS]} value={status} onChange={setStatus} />
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault()
              setQuery(q)
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organization..." className={`${inputCls} w-full pl-9 sm:w-64`} />
          </form>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="pb-3 pr-4 font-semibold">Organization</th>
                  <th className="pb-3 pr-4 font-semibold">Contact</th>
                  <th className="pb-3 pr-4 font-semibold">Reg. Number</th>
                  <th className="pb-3 pr-4 font-semibold">Capacity</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.ngos.map((n) => (
                  <tr key={n._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-text">{n.organizationName}</p>
                      <p className="text-xs text-text-secondary">{n.address || '—'}</p>
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {n.userId?.name}<br />{n.userId?.email}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">{n.registrationNumber || '—'}</td>
                    <td className="py-3 pr-4 text-text-secondary">{n.receivingCapacity ?? 0} kg/day · {n.serviceRadius ?? 0} km</td>
                    <td className="py-3 pr-4">
                      <StatusBadge
                        status={
                          n.verificationStatus === 'verified'
                            ? 'Verified'
                            : n.verificationStatus === 'rejected'
                              ? 'Rejected'
                              : 'Pending Verification'
                        }
                      />
                    </td>
                    <td className="py-3">
                      <span className="flex gap-2">
                        {n.verificationStatus !== 'verified' && (
                          <button onClick={() => setVerification(n, 'verified')} className="flex items-center gap-1 rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-200">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        {n.verificationStatus !== 'rejected' && (
                          <button onClick={() => setVerification(n, 'rejected')} className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-200">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}
                        {n.verificationStatus !== 'pending' && (
                          <button onClick={() => setVerification(n, 'pending')} className={`${btnCls} border border-slate-200 text-text-secondary hover:bg-slate-50`}>
                            Reset
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
                {data && data.ngos.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-sm text-text-secondary">No NGOs found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 4. Volunteer Management ---------------- */

const VOL_TABS = [
  { value: '', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'offline', label: 'Offline' },
] as const

export function AdminVolunteersPage() {
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const { data, loading, error, reload } = useAdminData(
    () => adminApi.volunteers({ status: status || undefined, q: query || undefined }),
    `${status}|${query}`,
  )

  const setAvailability = async (v: AdminVolunteer, s: 'available' | 'busy' | 'offline') => {
    try {
      await adminApi.updateVolunteer(v._id, s)
      reload()
    } catch {
      alert('Update failed')
    }
  }

  return (
    <AdminShell title="Volunteer Management" subtitle="Monitor and manage volunteers">
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs options={[...VOL_TABS]} value={status} onChange={setStatus} />
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault()
              setQuery(q)
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search volunteer..." className={`${inputCls} w-full pl-9 sm:w-64`} />
          </form>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="pb-3 pr-4 font-semibold">Name</th>
                  <th className="pb-3 pr-4 font-semibold">Contact</th>
                  <th className="pb-3 pr-4 font-semibold">Vehicle</th>
                  <th className="pb-3 pr-4 font-semibold">Tasks</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Set Availability</th>
                </tr>
              </thead>
              <tbody>
                {data?.volunteers.map((v) => (
                  <tr key={v._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 pr-4 font-medium text-text">{v.userId?.name ?? '—'}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {v.userId?.email}<br />{v.userId?.phone || ''}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary capitalize">{v.vehicleType.replace('-', ' ')}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {v.completedTasks?.length ?? 0} done · {v.assignedTasks?.length ?? 0} active
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={v.availabilityStatus === 'available' ? 'Available' : v.availabilityStatus === 'busy' ? 'Busy' : 'Offline'} />
                    </td>
                    <td className="py-3">
                      <span className="flex gap-1.5">
                        {(['available', 'busy', 'offline'] as const).map((s) => (
                          <button
                            key={s}
                            onClick={() => setAvailability(v, s)}
                            disabled={v.availabilityStatus === s}
                            className={`${btnCls} border capitalize ${
                              v.availabilityStatus === s
                                ? 'border-primary bg-primary text-white'
                                : 'border-slate-200 text-text-secondary hover:bg-slate-50'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
                {data && data.volunteers.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-sm text-text-secondary">No volunteers found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 5. Donation Management ---------------- */

const DONATION_TABS = [
  { value: '', label: 'All' },
  { value: 'pending_assessment', label: 'Pending' },
  { value: 'available', label: 'Available' },
  { value: 'matched', label: 'Matched' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const

export function AdminDonationsPage() {
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error } = useAdminData(
    () => adminApi.donations({ status: status || undefined, q: query || undefined, page, limit: 15 }),
    `${status}|${query}|${page}`,
  )
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1

  return (
    <AdminShell title="Donation Management" subtitle="Monitor all food donations">
      <Card>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <FilterTabs options={[...DONATION_TABS]} value={status} onChange={(v) => { setStatus(v); setPage(1) }} />
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault()
              setQuery(q)
              setPage(1)
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food..." className={`${inputCls} w-full pl-9 lg:w-56`} />
          </form>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                    <th className="pb-3 pr-4 font-semibold">Food</th>
                    <th className="pb-3 pr-4 font-semibold">Qty</th>
                    <th className="pb-3 pr-4 font-semibold">Category</th>
                    <th className="pb-3 pr-4 font-semibold">Donor</th>
                    <th className="pb-3 pr-4 font-semibold">Freshness</th>
                    <th className="pb-3 pr-4 font-semibold">Status</th>
                    <th className="pb-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.donations.map((d: AdminDonation) => (
                    <tr key={d._id} className="border-b border-slate-50 last:border-0">
                      <td className="py-3 pr-4 font-medium text-text">{d.foodName}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d.quantity} {d.unit}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d.foodCategory}</td>
                      <td className="py-3 pr-4 text-text-secondary">{d.donorId?.name ?? '—'}</td>
                      <td className="py-3 pr-4 text-text-secondary">
                        {d.freshnessScore != null ? `${d.freshnessScore}%` : '—'}
                        {d.urgencyLevel ? ` · ${d.urgencyLevel}` : ''}
                      </td>
                      <td className="py-3 pr-4"><StatusBadge status={donationStatusLabel(d.status)} /></td>
                      <td className="py-3 text-text-secondary">{formatDate(d.createdAt)}</td>
                    </tr>
                  ))}
                  {data && data.donations.length === 0 && (
                    <tr><td colSpan={7} className="py-8 text-center text-sm text-text-secondary">No donations found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <p className="text-text-secondary">{data?.total ?? 0} donations</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className={`${btnCls} border border-slate-200 disabled:opacity-40`}>Prev</button>
                <span className="px-2 py-1.5 text-xs text-text-secondary">{page} / {totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className={`${btnCls} border border-slate-200 disabled:opacity-40`}>Next</button>
              </div>
            </div>
          </>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 6. Pickup Monitoring ---------------- */

export function AdminPickupsPage() {
  const [activeOnly, setActiveOnly] = useState(true)
  const { data, loading, error } = useAdminData(() => adminApi.pickups(activeOnly), `${activeOnly}`)

  return (
    <AdminShell title="Pickup Monitoring" subtitle="Track all volunteer pickup assignments">
      <Card>
        <div className="mb-4">
          <FilterTabs
            options={[
              { value: 'active', label: 'Active' },
              { value: 'all', label: 'All' },
            ]}
            value={activeOnly ? 'active' : 'all'}
            onChange={(v) => setActiveOnly(v === 'active')}
          />
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="pb-3 pr-4 font-semibold">Food</th>
                  <th className="pb-3 pr-4 font-semibold">Donor → NGO</th>
                  <th className="pb-3 pr-4 font-semibold">Volunteer</th>
                  <th className="pb-3 pr-4 font-semibold">Route</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Assigned</th>
                </tr>
              </thead>
              <tbody>
                {data?.pickups.map((p: AdminPickup) => (
                  <tr key={p._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-text">{p.donationId?.foodName ?? '—'}</p>
                      <p className="text-xs text-text-secondary">
                        {p.donationId ? `${p.donationId.quantity} ${p.donationId.unit} · ${p.donationId.foodCategory}` : ''}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {p.donorId?.name ?? '—'} → {p.ngoId?.organizationName ?? '—'}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">{p.volunteerId?.name ?? 'Unassigned'}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {p.estimatedDistance != null ? `${p.estimatedDistance} km` : '—'}
                      {p.routeInfo?.source === 'osrm' ? ' · road' : p.routeInfo?.source === 'fallback' ? ' · approx' : ''}
                    </td>
                    <td className="py-3 pr-4"><StatusBadge status={taskStatusLabel(p.assignmentStatus)} /></td>
                    <td className="py-3 text-text-secondary">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
                {data && data.pickups.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-sm text-text-secondary">No pickup assignments found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 7. AI Assessment Monitoring ---------------- */

const PREDICTION_LABEL: Record<string, string> = {
  fresh_looking: 'Fresh Looking',
  visibly_deteriorated: 'Visibly Deteriorated',
  uncertain: 'Uncertain',
}

export function AdminAssessmentsPage() {
  const { data, loading, error } = useAdminData(() => adminApi.assessments(), 'assessments')

  return (
    <AdminShell title="AI Assessment Monitoring" subtitle="Food condition assessment results">
      {data && (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          {(['fresh_looking', 'visibly_deteriorated', 'uncertain'] as const).map((p) => (
            <Card key={p}>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{PREDICTION_LABEL[p]}</p>
              <p className="mt-2 text-3xl font-bold text-text">{data.byPrediction[p] ?? 0}</p>
            </Card>
          ))}
        </div>
      )}
      <Card>
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-700">
          AI assessments require human verification — visual analysis does not determine food safety.
        </p>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="pb-3 pr-4 font-semibold">Donation</th>
                  <th className="pb-3 pr-4 font-semibold">Prediction</th>
                  <th className="pb-3 pr-4 font-semibold">Confidence</th>
                  <th className="pb-3 pr-4 font-semibold">Freshness</th>
                  <th className="pb-3 pr-4 font-semibold">Priority</th>
                  <th className="pb-3 font-semibold">Assessed</th>
                </tr>
              </thead>
              <tbody>
                {data?.assessments.map((a: AdminAssessment) => (
                  <tr key={a._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-text">{a.donationId?.foodName ?? 'Deleted donation'}</p>
                      <p className="text-xs text-text-secondary">{a.donationId?.foodCategory ?? ''}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={PREDICTION_LABEL[a.prediction] ?? a.prediction} />
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {a.confidence != null ? `${Math.round(a.confidence * 100)}%` : '—'}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">{a.freshnessScore != null ? `${a.freshnessScore}` : '—'}</td>
                    <td className="py-3 pr-4">
                      <span className={`text-xs font-semibold capitalize ${a.priority === 'critical' || a.priority === 'high' ? 'text-red-600' : 'text-text-secondary'}`}>
                        {a.priority ?? '—'}
                      </span>
                    </td>
                    <td className="py-3 text-text-secondary">{formatDate(a.assessedAt)}</td>
                  </tr>
                ))}
                {data && data.assessments.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-sm text-text-secondary">No assessments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 11. Feedback Management ---------------- */

export function AdminFeedbackPage() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAdminData(() => adminApi.feedback({ page, limit: 15 }), `${page}`)

  const remove = async (f: AdminFeedback) => {
    if (!confirm('Delete this feedback?')) return
    try {
      await adminApi.deleteFeedback(f._id)
      reload()
    } catch {
      alert('Delete failed')
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1

  return (
    <AdminShell title="Feedback Management" subtitle="User ratings and comments">
      {data && (
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Average Rating</p>
            <p className="mt-2 text-3xl font-bold text-text">{data.averageRating != null ? `${data.averageRating} / 5` : '—'}</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Total Feedback</p>
            <p className="mt-2 text-3xl font-bold text-text">{data.total}</p>
          </Card>
        </div>
      )}
      <Card>
        {loading ? (
          <Loading />
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">{error}</p>
        ) : (
          <>
            <div className="space-y-3">
              {data?.feedback.map((f: AdminFeedback) => (
                <div key={f._id} className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-amber-500">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                      <span className="text-xs text-text-secondary">{f.userId?.name ?? 'Unknown'} · {formatDate(f.createdAt)}</span>
                    </div>
                    {f.comment && <p className="mt-1.5 text-sm text-text">{f.comment}</p>}
                    {f.donationId?.foodName && (
                      <p className="mt-1 text-xs text-text-secondary">Re: {f.donationId.foodName}</p>
                    )}
                  </div>
                  <button onClick={() => remove(f)} className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete feedback">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {data && data.feedback.length === 0 && (
                <p className="py-8 text-center text-sm text-text-secondary">No feedback yet.</p>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <p className="text-text-secondary">{data?.total ?? 0} records</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className={`${btnCls} border border-slate-200 disabled:opacity-40`}>Prev</button>
                <span className="px-2 py-1.5 text-xs text-text-secondary">{page} / {totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className={`${btnCls} border border-slate-200 disabled:opacity-40`}>Next</button>
              </div>
            </div>
          </>
        )}
      </Card>
    </AdminShell>
  )
}

/* ---------------- 10. Reports ---------------- */

const REPORTS = [
  { dataset: 'donations' as const, title: 'Donation Report', desc: 'All food donations with status, donor and dates' },
  { dataset: 'users' as const, title: 'User Report', desc: 'Registered users across all roles' },
  { dataset: 'feedback' as const, title: 'Feedback Report', desc: 'User ratings and comments' },
]

export function AdminReportsPage() {
  const [exporting, setExporting] = useState<string | null>(null)

  const download = async (dataset: 'donations' | 'users' | 'feedback') => {
    setExporting(dataset)
    try {
      await adminApi.exportDownload(dataset)
    } catch {
      alert('Export failed')
    } finally {
      setExporting(null)
    }
  }

  return (
    <AdminShell title="Reports" subtitle="Export system data as CSV">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r) => (
          <Card key={r.dataset}>
            <p className="text-sm font-bold text-text">{r.title}</p>
            <p className="mt-1 text-xs text-text-secondary">{r.desc}. Generated from live database records.</p>
            <button
              onClick={() => download(r.dataset)}
              disabled={exporting !== null}
              className="mt-4 flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
            >
              {exporting === r.dataset ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Download CSV
            </button>
          </Card>
        ))}
        <Card>
          <p className="text-sm font-bold text-text">Analytics Summary</p>
          <p className="mt-1 text-xs text-text-secondary">View charts for donations, categories, NGO and volunteer performance.</p>
          <a href="/admin/analytics" className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-light-green">
            Open Analytics
          </a>
        </Card>
      </div>
    </AdminShell>
  )
}

/* ---------------- 12. System Settings ---------------- */

export function AdminSettingsPage() {
  return (
    <AdminShell title="System Settings" subtitle="Platform configuration">
      <Card className="mx-auto max-w-2xl">
        <div className="space-y-4">
          {[
            ['Matching weights', 'Distance 30% · Capacity 20% · Requirements 15% · Availability 15% · Time 20% (env-configurable)'],
            ['Volunteer weights', 'Distance 40% · Vehicle 25% · Availability 20% · Workload 15% (env-configurable)'],
            ['AI service URL', 'http://localhost:8000'],
            ['OSRM base URL', 'https://router.project-osrm.org'],
            ['Image storage', 'Cloudinary (configured) with local fallback'],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <div>
                <p className="text-sm font-semibold text-text">{k}</p>
                <p className="text-xs text-text-secondary">{v}</p>
              </div>
            </div>
          ))}
          <p className="text-xs text-text-secondary">
            Configuration is managed via backend environment variables (.env). Contact the system
            administrator to change runtime settings.
          </p>
        </div>
      </Card>
    </AdminShell>
  )
}
