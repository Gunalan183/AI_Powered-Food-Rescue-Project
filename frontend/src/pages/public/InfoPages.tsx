import { Link } from 'react-router-dom'
import { PublicNavbar } from '../../components/layout/PublicNavbar'
import { PublicFooter } from '../../components/layout/PublicFooter'
import { Card } from '../../components/common/Card'
import {
  Building2,
  ChefHat,
  Heart,
  Recycle,
  ShieldCheck,
  Sparkles,
  Target,
  Truck,
  Users,
} from 'lucide-react'

function PageShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 py-14 lg:px-8">
        <h1 className="text-4xl font-extrabold text-text">{title}</h1>
        <p className="mt-3 text-lg text-text-secondary">{subtitle}</p>
        <div className="mt-10 space-y-6">{children}</div>
      </main>
      <PublicFooter />
    </div>
  )
}

export function AboutPage() {
  return (
    <PageShell
      title="About FoodRescue"
      subtitle="We are on a mission to eliminate food waste and hunger through technology."
    >
      <Card>
        <p className="text-text-secondary">
          Large quantities of edible food are wasted every day by hotels, restaurants,
          events, and households — while millions struggle to access sufficient food.
          FoodRescue was built to bridge that gap with an AI-powered platform that
          connects donors, NGOs, volunteers, and administrators in one smart system.
        </p>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Target, title: 'Our Mission', desc: 'Move surplus food to people in need quickly, efficiently, and responsibly.' },
          { icon: ShieldCheck, title: 'Our Values', desc: 'Safety, transparency, and verified partnerships in every delivery.' },
          { icon: Recycle, title: 'Our Impact', desc: '2.5K+ kg rescued and counting, powered by community volunteers.' },
        ].map((v) => (
          <Card key={v.title}>
            <v.icon className="h-7 w-7 text-primary" />
            <h3 className="mt-3 font-bold text-text">{v.title}</h3>
            <p className="mt-1 text-sm text-text-secondary">{v.desc}</p>
          </Card>
        ))}
      </div>
    </PageShell>
  )
}

export function HowItWorksPage() {
  const steps = [
    { icon: ChefHat, title: '1. Donate Food', desc: 'Sign up as a donor, upload a photo, and describe your surplus food — quantity, timing, and pickup address.' },
    { icon: Sparkles, title: '2. AI Assessment', desc: 'Our AI service screens the food image and assigns a freshness priority score for review.' },
    { icon: Building2, title: '3. NGO Matching', desc: 'Verified NGOs near you are ranked by distance, capacity, and food requirements.' },
    { icon: Truck, title: '4. Volunteer Pickup', desc: 'A volunteer is assigned, guided via Google Maps links, and food is collected and delivered.' },
    { icon: Heart, title: '5. Confirm & Track', desc: 'The NGO confirms receipt, everyone gets notified, and impact is recorded.' },
  ]
  return (
    <PageShell title="How It Works" subtitle="Five steps from surplus food to a filled plate.">
      <div className="space-y-4">
        {steps.map((s) => (
          <Card key={s.title}>
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-light-green">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-text">{s.title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{s.desc}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </PageShell>
  )
}

export function FeaturesPage() {
  const features = [
    { icon: Sparkles, title: 'AI Food Assessment', desc: 'CNN-based visual screening with confidence scores and mandatory human verification.' },
    { icon: Building2, title: 'Smart NGO Matching', desc: 'Weighted scoring across distance, capacity, requirements, and handling time.' },
    { icon: Truck, title: 'Google Maps Navigation', desc: 'One-tap Google Maps directions for every pickup — no embedded maps, no paid APIs.' },
    { icon: Users, title: 'Volunteer Coordination', desc: 'Availability-aware assignment with conflict prevention and status tracking.' },
    { icon: Heart, title: 'Demand Forecasting', desc: 'ML models predict food demand and surplus trends for better planning.' },
    { icon: ShieldCheck, title: 'Verified Ecosystem', desc: 'Admin-controlled NGO verification and role-based access for everyone.' },
  ]
  return (
    <PageShell title="Features" subtitle="Everything needed to rescue food at scale.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title}>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-light-green">
              <f.icon className="h-5 w-5 text-primary" />
            </div>
            <h3 className="mt-3 font-bold text-text">{f.title}</h3>
            <p className="mt-1 text-sm text-text-secondary">{f.desc}</p>
          </Card>
        ))}
      </div>
      <div className="rounded-2xl bg-primary-dark p-8 text-center text-white">
        <h3 className="text-xl font-bold">Ready to make an impact?</h3>
        <Link to="/register" className="mt-4 inline-block rounded-full bg-white px-6 py-2.5 text-sm font-bold text-primary-dark hover:bg-light-green">
          Create Free Account
        </Link>
      </div>
    </PageShell>
  )
}

export function ContactPage() {
  return (
    <PageShell title="Contact Us" subtitle="Have questions or want to partner with us? We'd love to hear from you.">
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Reach Us">
          <ul className="space-y-3 text-sm text-text-secondary">
            <li><strong className="text-text">Email:</strong> hello@foodrescue.org</li>
            <li><strong className="text-text">Phone:</strong> +91 98765 43210</li>
            <li><strong className="text-text">Address:</strong> 42 Rescue Lane, Indiranagar, Bengaluru 560038</li>
            <li><strong className="text-text">Hours:</strong> Mon–Sat, 9:00 AM – 7:00 PM IST</li>
          </ul>
        </Card>
        <Card title="Send a Message">
          <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
            <input required placeholder="Your name" className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary" />
            <input required type="email" placeholder="Email address" className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary" />
            <textarea required rows={4} placeholder="How can we help?" className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary" />
            <button className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-secondary">
              Send Message
            </button>
          </form>
        </Card>
      </div>
    </PageShell>
  )
}
