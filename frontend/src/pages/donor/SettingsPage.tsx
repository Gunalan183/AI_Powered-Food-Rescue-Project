import { useState, type FormEvent } from 'react'
import { Bell, CheckCircle2, KeyRound, MapPin, User } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { donorNav } from '../../routes/nav'

const inputCls =
  'w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'

function Toggle({ label, desc, defaultOn = true }: { label: string; desc: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn)
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 p-4">
      <div>
        <p className="text-sm font-semibold text-text">{label}</p>
        <p className="text-xs text-text-secondary">{desc}</p>
      </div>
      <button
        type="button"
        onClick={() => setOn(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-primary' : 'bg-slate-200'}`}
        aria-label={label}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`}
        />
      </button>
    </div>
  )
}

export function SettingsPage() {
  const [saved, setSaved] = useState(false)
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }
  return (
    <DashboardLayout items={donorNav} headerTitle="Settings" headerSubtitle="Manage your account preferences">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Profile Information" action={<User className="h-4 w-4 text-text-secondary" />}>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-white">RS</div>
              <button type="button" className="rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-light-green">
                Change Photo
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Full Name</label>
                <input defaultValue="Rahul Sharma" className={inputCls} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Email</label>
                <input defaultValue="rahul@example.com" type="email" className={inputCls} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Phone</label>
                <input defaultValue="+91 98765 43210" className={inputCls} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Role</label>
                <input defaultValue="Donor" disabled className={`${inputCls} bg-slate-50 text-text-secondary`} />
              </div>
            </div>
            <button className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-secondary">
              {saved ? 'Saved!' : 'Save Profile'}
            </button>
            {saved && <CheckCircle2 className="ml-2 inline h-4 w-4 text-green-500" />}
          </form>
        </Card>

        <div className="space-y-4">
          <Card title="Password" action={<KeyRound className="h-4 w-4 text-text-secondary" />}>
            <form onSubmit={onSubmit} className="space-y-4">
              <input type="password" placeholder="Current password" className={inputCls} />
              <input type="password" placeholder="New password" className={inputCls} />
              <input type="password" placeholder="Confirm new password" className={inputCls} />
              <button className="rounded-full border border-primary px-6 py-2.5 text-sm font-semibold text-primary hover:bg-light-green">
                Update Password
              </button>
            </form>
          </Card>

          <Card title="Notification Preferences" action={<Bell className="h-4 w-4 text-text-secondary" />}>
            <div className="space-y-3">
              <Toggle label="Donation updates" desc="Get notified when your donation status changes" />
              <Toggle label="NGO matches" desc="Alerts when an NGO accepts your donation" />
              <Toggle label="Volunteer assignment" desc="Pickup and delivery scheduling updates" />
              <Toggle label="Weekly impact report" desc="Summary of your food rescue impact" defaultOn={false} />
            </div>
          </Card>

          <Card title="Location Settings" action={<MapPin className="h-4 w-4 text-text-secondary" />}>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Default Pickup Address</label>
                <input defaultValue="42 Residency Road, Bengaluru" className={inputCls} />
              </div>
              <button className="rounded-full border border-primary px-6 py-2.5 text-sm font-semibold text-primary hover:bg-light-green">
                Use Current Location
              </button>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
