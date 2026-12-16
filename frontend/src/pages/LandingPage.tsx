import {
  ArrowRight,
  Building2,
  ChefHat,
  Heart,
  Leaf,
  Quote,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PublicNavbar } from '../components/layout/PublicNavbar'
import { PublicFooter } from '../components/layout/PublicFooter'
import { StatCard } from '../components/common/StatCard'

const steps = [
  { icon: ChefHat, title: 'Donate Food', desc: 'Upload surplus food with photo and details in minutes.' },
  { icon: Building2, title: 'Match with NGOs', desc: 'AI matches your donation with the nearest verified NGO.' },
  { icon: Users, title: 'Assign Volunteers', desc: 'A verified volunteer is assigned for pickup and delivery.' },
  { icon: Heart, title: 'Feed the Needy', desc: 'Food reaches communities that need it most, on time.' },
]

const features = [
  { icon: Sparkles, title: 'AI Food Assessment', desc: 'Visual screening estimates freshness and prioritizes urgent donations.' },
  { icon: Truck, title: 'Smart Routing', desc: 'Google Maps navigation links guide every volunteer pickup.' },
  { icon: Users, title: 'Verified Network', desc: 'Every NGO and volunteer is verified before joining the platform.' },
  { icon: Leaf, title: 'Impact Analytics', desc: 'Track food rescued, people helped, and delivery performance.' },
]

const partners = ['Hope Foundation', 'Green Plate', 'Community Kitchen', 'City Food Bank', 'Annapoorna Trust']

const testimonials = [
  { name: 'Meera Iyer', role: 'Restaurant Owner', text: 'FoodRescue turned our daily surplus into community impact. The AI assessment gives donors confidence.' },
  { name: 'Father Thomas', role: 'NGO Director', text: 'Matching is fast and reliable. We receive exactly what we need, when we need it.' },
  { name: 'Aman Kulkarni', role: 'Volunteer', text: 'The route map makes pickups effortless. I have completed 50+ deliveries this year.' },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-green px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> AI Community Powered
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight text-text md:text-5xl">
            AI-Powered <span className="text-primary">Food Rescue</span>
          </h1>
          <p className="mt-2 text-xl font-semibold text-primary-dark">
            Reduce Food Waste. Feed the Needy.
          </p>
          <p className="mt-4 max-w-md text-text-secondary">
            FoodRescue connects donors, NGOs, and volunteers through AI-assisted
            matching and smart logistics — moving surplus food to people in need,
            fast.
          </p>
          <div className="mt-6 flex gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-secondary"
            >
              Donate Food <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/how-it-works"
              className="rounded-full border border-primary px-6 py-3 text-sm font-semibold text-primary hover:bg-light-green"
            >
              Learn More
            </Link>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-light-green to-blue-50" />
          <div className="relative flex h-80 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-green-100 to-emerald-50 md:h-96">
            <div className="text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-lg">
                <ChefHat className="h-12 w-12 text-primary" />
              </div>
              <p className="mt-4 text-sm font-medium text-text-secondary">
                Fresh surplus food, rescued daily
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-7xl px-4 pb-8 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Leaf} value="2.5K+" label="Food Rescued" growth="↑ 12%" theme="green" />
          <StatCard icon={Heart} value="1M+" label="People Helped" growth="↑ 18%" theme="blue" />
          <StatCard icon={Building2} value="5K+" label="NGOs Partnered" growth="↑ 10%" theme="purple" />
          <StatCard icon={Users} value="50K+" label="Volunteers" growth="↑ 15%" theme="orange" />
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        <h2 className="text-center text-3xl font-bold text-text">How It Works</h2>
        <p className="mt-2 text-center text-text-secondary">
          From surplus to supper in four simple steps.
        </p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-2xl border border-slate-100 bg-white p-6 text-center shadow-sm">
              <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-light-green">
                <s.icon className="h-7 w-7 text-primary" />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-4 font-bold text-text">{s.title}</h3>
              <p className="mt-2 text-sm text-text-secondary">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-text">Platform Features</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-100 bg-background p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-light-green">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="mt-4 font-bold text-text">{f.title}</h3>
                <p className="mt-2 text-sm text-text-secondary">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partners */}
      <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        <h2 className="text-center text-2xl font-bold text-text">Partner NGOs</h2>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {partners.map((p) => (
            <span key={p} className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-text-secondary shadow-sm">
              {p}
            </span>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-text">What Our Community Says</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.name} className="rounded-2xl border border-slate-100 bg-background p-6">
                <Quote className="h-6 w-6 text-primary/40" />
                <blockquote className="mt-3 text-sm text-text-secondary">{t.text}</blockquote>
                <figcaption className="mt-4">
                  <p className="text-sm font-bold text-text">{t.name}</p>
                  <p className="text-xs text-text-secondary">{t.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        <div className="flex flex-col items-center rounded-3xl bg-gradient-to-r from-primary to-secondary px-8 py-12 text-center text-white">
          <h2 className="text-3xl font-bold">Have surplus food? Let's rescue it.</h2>
          <p className="mt-2 max-w-xl text-white/80">
            Join thousands of donors, NGOs, and volunteers building a hunger-free community.
          </p>
          <Link
            to="/register"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-primary shadow-lg hover:bg-light-green"
          >
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
