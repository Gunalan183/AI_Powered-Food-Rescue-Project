import { Leaf } from 'lucide-react'
import { Link } from 'react-router-dom'

const year = new Date().getFullYear()

export function PublicFooter() {
  return (
    <footer className="bg-primary-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold">FoodRescue</span>
          </div>
          <p className="mt-3 text-sm text-white/60">
            AI-powered food rescue and smart distribution for a hunger-free community.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-white/50">Platform</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li><Link to="/features" className="hover:text-white">Features</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-white/50">Roles</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li><Link to="/dashboard" className="hover:text-white">For Donors</Link></li>
            <li><Link to="/ngo" className="hover:text-white">For NGOs</Link></li>
            <li><Link to="/volunteer" className="hover:text-white">For Volunteers</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-white/50">Contact</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li>hello@foodrescue.org</li>
            <li>+91 98765 43210</li>
            <li>Bengaluru, India</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {year} FoodRescue. Together we can build a Hunger-Free India.
      </div>
    </footer>
  )
}
