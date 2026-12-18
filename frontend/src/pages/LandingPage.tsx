import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bike,
  Building2,
  ChefHat,
  Clock3,
  Gift,
  Heart,
  Leaf,
  MapPin,
  Quote,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PublicNavbar } from '../components/layout/PublicNavbar'
import { PublicFooter } from '../components/layout/PublicFooter'

const steps = [
  { icon: ChefHat, title: 'Donate Food', desc: 'Upload surplus food with a photo and details in under a minute.' },
  { icon: ScanSearch, title: 'AI Assessment', desc: 'Our vision model screens freshness and flags priority donations.' },
  { icon: Building2, title: 'Smart NGO Match', desc: 'Verified NGOs near you receive a request in real time.' },
  { icon: Bike, title: 'Volunteer Delivery', desc: 'A nearby volunteer picks up and delivers — proof included.' },
]

const features = [
  { icon: ScanSearch, title: 'AI Food Assessment', desc: 'Visual screening estimates freshness and prioritizes urgent donations before they spoil.' },
  { icon: MapPin, title: 'Live Route Tracking', desc: 'Donors, NGOs, and volunteers watch every pickup move on a live map.' },
  { icon: ShieldCheck, title: 'Proof of Delivery', desc: 'OTP-verified handover ensures food reaches the right hands, every time.' },
  { icon: BadgeCheck, title: 'Verified Network', desc: 'Every NGO and volunteer is vetted before they can join the platform.' },
  { icon: Truck, title: 'Smart Routing', desc: 'Distance-aware matching and turn-by-turn navigation for every volunteer.' },
  { icon: Heart, title: 'Impact Analytics', desc: 'Track food rescued, people helped, and delivery performance in real time.' },
]

const roles = [
  {
    icon: Gift,
    role: 'For Donors',
    title: 'Turn surplus into support',
    desc: 'Restaurants, hotels, and homes donate excess food in minutes and watch it reach people in need.',
    points: ['Photo-based donation upload', 'AI freshness screening', 'Live delivery tracking'],
  },
  {
    icon: Building2,
    role: 'For NGOs',
    title: 'Receive what you actually need',
    desc: 'Verified NGOs get matched donations by category, quantity, and distance — with pickup coordination built in.',
    points: ['Smart donation matching', 'Pickup request management', 'Weekly impact reports'],
  },
  {
    icon: Bike,
    role: 'For Volunteers',
    title: 'Deliver with confidence',
    desc: 'Claim nearby tasks, follow optimized routes, and complete deliveries with simple milestone steps.',
    points: ['Flexible task claiming', 'Live navigation links', 'Milestone-based workflow'],
  },
]

const partners = ['Hope Foundation', 'Green Plate', 'Community Kitchen', 'City Food Bank', 'Annapoorna Trust', 'Meals on Wheels']

const testimonials = [
  { name: 'Meera Iyer', role: 'Restaurant Owner', text: 'FoodRescue turned our daily surplus into community impact. The AI assessment gives donors confidence.' },
  { name: 'Father Thomas', role: 'NGO Director', text: 'Matching is fast and reliable. We receive exactly what we need, when we need it.' },
  { name: 'Aman Kulkarni', role: 'Volunteer', text: 'The route map makes pickups effortless. I have completed 50+ deliveries this year.' },
]

function SectionHeading({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">{eyebrow}</span>
      <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-text md:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-text-secondary">{sub}</p>}
    </div>
  )
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.5]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(20,86,56,0.08) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-lime/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-green-200/50 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-16 lg:grid-cols-2 lg:px-8 lg:pt-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-secondary" /> AI Community Powered
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-text md:text-6xl">
              AI-Powered <span className="text-primary">Food Rescue</span>
            </h1>
            <p className="mt-3 text-2xl font-bold text-primary-dark">
              Reduce Food Waste. Feed the Needy.
            </p>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-text-secondary md:text-lg">
              FoodRescue connects donors, verified NGOs, and volunteers through AI-assisted
              matching and smart logistics — moving surplus food to people in need, fast.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition hover:bg-secondary"
              >
                Donate Food
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 rounded-full border border-line-dark bg-card px-7 py-3.5 text-sm font-bold text-primary-dark shadow-sm transition hover:border-primary hover:text-primary"
              >
                Learn More
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-5 text-xs text-text-secondary">
              <span className="flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-secondary" /> Verified NGOs</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-secondary" /> OTP-verified delivery</span>
              <span className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-secondary" /> Matched in minutes</span>
            </div>
          </div>

          {/* Hero visual — live delivery card */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="overflow-hidden rounded-[2rem] border border-line bg-card shadow-2xl shadow-primary/10">
              {/* Card header */}
              <div className="flex items-center justify-between border-b border-line bg-background px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-green-200 to-green-100">
                    <ChefHat className="h-6 w-6 text-primary" />
                    <span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                      <Sparkles className="h-2.5 w-2.5 text-lime" />
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-text">Fresh Vegetable Platter</p>
                    <p className="text-xs text-text-secondary">25 kg · Cooked Food · Donated 12 min ago</p>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-bold text-primary">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-secondary" /> Live
                </span>
              </div>

              {/* AI assessment strip */}
              <div className="mx-5 mt-4 rounded-xl border border-line bg-background px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                    <ScanSearch className="h-3.5 w-3.5 text-secondary" /> AI Assessment
                  </span>
                  <span className="text-xs font-extrabold text-primary">Fresh-Looking · 98%</span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full w-[98%] rounded-full bg-gradient-to-r from-secondary to-lime" />
                </div>
                <p className="mt-2 text-[11px] text-text-secondary">Colour, texture &amp; spoilage check passed · human verification pending</p>
              </div>

              {/* Route timeline */}
              <div className="px-5 py-5">
                <div className="flex items-start">
                  {[
                    { label: 'Picked up', sub: 'Donor', done: true },
                    { label: 'At NGO', sub: 'Hope Foundation', done: true },
                    { label: 'Delivered', sub: 'In transit', done: false },
                  ].map((t, i) => (
                    <div key={t.label} className="flex flex-1 flex-col items-center text-center">
                      <div className="flex w-full items-center">
                        <div className={`h-0.5 flex-1 ${i === 0 ? 'bg-transparent' : t.done ? 'bg-secondary' : 'bg-slate-200'}`} />
                        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                          t.done ? 'border-secondary bg-secondary text-white' : 'border-slate-300 bg-card text-slate-400'
                        }`}>
                          {t.done ? <BadgeCheck className="h-4 w-4" /> : <span className="text-[10px] font-bold">{i + 1}</span>}
                        </div>
                        <div className={`h-0.5 flex-1 ${i === 2 ? 'bg-transparent' : t.done ? 'bg-secondary' : 'bg-slate-200'}`} />
                      </div>
                      <p className={`mt-2 text-xs font-bold ${t.done ? 'text-text' : 'text-text-secondary'}`}>{t.label}</p>
                      <p className="text-[10px] text-text-secondary">{t.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-primary-dark px-4 py-3 text-white">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                      <Bike className="h-4 w-4 text-lime" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">Aman Kulkarni</p>
                      <p className="text-[10px] text-white/60">Volunteer · 2.4 km away · ETA 8 min</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-lime px-3 py-1 text-[11px] font-extrabold text-primary-dark">Track live</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats — infinite marquee */}
      <section className="relative overflow-hidden border-y border-line bg-gradient-to-r from-primary-dark via-primary to-secondary py-6">
        <div className="pointer-events-none absolute -left-20 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-lime/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="animate-marquee relative flex w-max items-center">
          {[...Array(2)].map((_, dup) => (
            <div key={dup} className="flex items-center">
              {[
                { value: '2.5K+', label: 'Food Rescued', sub: 'kg this month', icon: Leaf, tint: 'bg-white/15 text-lime' },
                { value: '1M+', label: 'People Helped', sub: 'across partner NGOs', icon: Heart, tint: 'bg-white/15 text-blue-300' },
                { value: '5K+', label: 'NGOs Partnered', sub: 'verified organizations', icon: Building2, tint: 'bg-white/15 text-purple-300' },
                { value: '50K+', label: 'Volunteers', sub: 'active delivery network', icon: Users, tint: 'bg-white/15 text-orange-300' },
                { value: '12K+', label: 'Deliveries Done', sub: 'OTP-verified handovers', icon: Truck, tint: 'bg-white/15 text-lime' },
                { value: '98%', label: 'On-Time Rate', sub: 'pickups within window', icon: Clock3, tint: 'bg-white/15 text-blue-300' },
                { value: '8.2K+', label: 'Meals Served', sub: 'this week alone', icon: ChefHat, tint: 'bg-white/15 text-orange-300' },
                { value: '340+', label: 'Cities Covered', sub: 'and growing weekly', icon: MapPin, tint: 'bg-white/15 text-purple-300' },
                { value: '24/7', label: 'AI Monitoring', sub: 'freshness screening', icon: ScanSearch, tint: 'bg-white/15 text-lime' },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-4 px-8">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.tint}`}>
                    <s.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-white">{s.value}</p>
                    <p className="text-sm font-semibold text-white">{s.label}</p>
                    <p className="text-xs text-white/60">{s.sub}</p>
                  </div>
                  <span className="ml-8 h-8 w-px bg-white/20" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From surplus to supper in four steps"
          sub="A donation travels from your kitchen to a community plate — tracked at every stage."
        />
        <div className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute left-[12%] right-[12%] top-7 hidden border-t-2 border-dashed border-line-dark lg:block" />
          {steps.map((s, i) => (
            <div key={s.title} className="relative rounded-2xl border border-line bg-card p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-md">
                <s.icon className="h-7 w-7" />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-lime text-xs font-extrabold text-primary-dark ring-2 ring-card">
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-4 text-center font-bold text-text">{s.title}</h3>
              <p className="mt-2 text-center text-sm leading-relaxed text-text-secondary">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-card py-20">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <SectionHeading
            eyebrow="Platform features"
            title="Built for trust, speed, and scale"
            sub="Every layer of the platform is designed to move food safely from donor to community."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <div
                key={f.title}
                className={`group rounded-2xl border border-line bg-background p-6 transition hover:border-primary/40 hover:shadow-md ${i === 0 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-light-green transition group-hover:bg-primary">
                  <f.icon className="h-5 w-5 text-primary transition group-hover:text-white" />
                </div>
                <h3 className="mt-4 font-bold text-text">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <SectionHeading
          eyebrow="Who it's for"
          title="One platform, three roles"
          sub="Donors, NGOs, and volunteers each get a tailored experience on the same network."
        />
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {roles.map((r) => (
            <div key={r.role} className="flex flex-col rounded-3xl border border-line bg-card p-7 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white">
                  <r.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-secondary">{r.role}</p>
                  <h3 className="text-lg font-extrabold text-text">{r.title}</h3>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-text-secondary">{r.desc}</p>
              <ul className="mt-4 flex-1 space-y-2">
                {r.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-sm text-text">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-secondary" /> {p}
                  </li>
                ))}
              </ul>
              <Link
                to="/register"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-secondary"
              >
                Join as {r.role.replace('For ', '')} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Partners */}
      <section className="relative overflow-hidden border-y border-line bg-card py-14">
        <div className="pointer-events-none absolute -left-24 top-0 h-56 w-56 animate-pulse rounded-full bg-lime/40 blur-3xl" style={{ animationDuration: '3s' }} />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-56 w-56 animate-pulse rounded-full bg-blue-300/40 blur-3xl" style={{ animationDuration: '3s', animationDelay: '1.5s' }} />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-[36rem] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-green-200/50 blur-3xl" style={{ animationDuration: '4s', animationDelay: '0.7s' }} />
        <div className="relative mx-auto max-w-7xl px-4 lg:px-8">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-text-secondary">
            Trusted by NGOs across the city
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {partners.map((p) => (
              <span key={p} className="rounded-full border border-line bg-background px-5 py-2.5 text-sm font-semibold text-text-secondary shadow-sm transition hover:border-primary/40 hover:text-text">
                {p}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <SectionHeading eyebrow="Community" title="What our partners say" />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.name} className="flex flex-col rounded-2xl border border-line bg-card p-6 shadow-sm">
              <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-orange-400 text-orange-400" />
                ))}
              </div>
              <Quote className="mt-3 h-6 w-6 text-primary/30" />
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-text-secondary">{t.text}</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-bold text-white">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-text">{t.name}</p>
                  <p className="text-xs text-text-secondary">{t.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-24 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-primary-dark px-8 py-14 text-center text-white">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-secondary/40 blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-lime">
              <Sparkles className="h-3.5 w-3.5" /> Join the movement
            </span>
            <h2 className="mx-auto mt-4 max-w-xl text-3xl font-extrabold tracking-tight md:text-4xl">
              Have surplus food? Let's rescue it.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-white/70">
              Join thousands of donors, NGOs, and volunteers building a hunger-free community.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-full bg-lime px-8 py-3.5 text-sm font-extrabold text-primary-dark shadow-lg transition hover:brightness-95"
              >
                Get Started <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-white/25 px-8 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
