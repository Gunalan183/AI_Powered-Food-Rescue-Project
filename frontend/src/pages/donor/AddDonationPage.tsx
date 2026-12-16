import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, ImagePlus, Loader2, MapPin } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { donorNav } from '../../routes/nav'
import { donationApi, routingApi } from '../../services/api'

const categories = ['Vegetables', 'Fruits', 'Cooked Food', 'Bakery', 'Dairy', 'Grains', 'Others']

const inputCls =
  'w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'

const COORDS_RE = /^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/

const STEPS = ['Food Photo', 'Food Details', 'Pickup & Notes']

export function AddDonationPage() {
  const [step, setStep] = useState(0)
  const [image, setImage] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const stepRefs = useRef<(HTMLDivElement | null)[]>([])

  const handleFile = (f?: File | null) => {
    if (!f) return
    setFile(f)
    const reader = new FileReader()
    reader.onload = () => setImage(reader.result as string)
    reader.readAsDataURL(f)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  /** Validate the inputs inside the current step before advancing. */
  const goNext = () => {
    setError('')
    const container = stepRefs.current[step]
    const invalid = container?.querySelector<HTMLInputElement | HTMLSelectElement>('input:invalid, select:invalid, textarea:invalid')
    if (invalid) {
      invalid.reportValidity()
      return
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const fd = new FormData(e.currentTarget)
      const mapsLink = String(fd.get('mapsLink') ?? '').trim()

      // Resolve the Google Maps link to a place/coords for matching + navigation.
      let destination = ''
      try {
        const res = await routingApi.resolveMapsLink(mapsLink)
        destination = res.destination || ''
      } catch {
        setError('Could not read that Google Maps link — please paste a valid link (e.g. a shared location or place link).')
        setLoading(false)
        return
      }
      if (!destination) {
        setError('Could not read that Google Maps link — please paste a valid link (e.g. a shared location or place link).')
        setLoading(false)
        return
      }

      const coords = destination.match(COORDS_RE)
      if (coords) {
        fd.set('location', JSON.stringify({ type: 'Point', coordinates: [Number(coords[2]), Number(coords[1])] }))
      }
      fd.set('pickupAddress', destination)
      if (file) fd.set('image', file)
      await donationApi.create(fd)
      setSubmitted(true)
      formRef.current?.reset()
      setImage(null)
      setFile(null)
      setStep(0)
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { message?: string; details?: { message: string }[] } } })?.response?.data
      setError(data?.details?.map((d) => d.message).join(', ') || data?.message || 'Submission failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout items={donorNav} headerTitle="Add Food Donation" headerSubtitle="Share surplus food with those in need">
      <Card className="mx-auto max-w-3xl">
        {submitted ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-green-500" />
            <h3 className="mt-4 text-xl font-bold text-text">Donation Submitted!</h3>
            <p className="mt-2 text-sm text-text-secondary">
              Your donation is pending AI assessment. Track it under My Donations.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="mt-6 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-secondary"
            >
              Add Another Donation
            </button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
            {/* Step indicator */}
            <div className="flex items-center">
              {STEPS.map((label, i) => (
                <div key={label} className="flex flex-1 items-center last:flex-none">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        i < step ? 'bg-primary text-white' : i === step ? 'bg-primary text-white ring-4 ring-primary/20' : 'bg-slate-100 text-text-secondary'
                      }`}
                    >
                      {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                    </span>
                    <span className={`hidden text-xs font-semibold sm:block ${i === step ? 'text-text' : 'text-text-secondary'}`}>
                      {label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && <div className={`mx-3 h-0.5 flex-1 rounded ${i < step ? 'bg-primary' : 'bg-slate-200'}`} />}
                </div>
              ))}
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
                {error}
              </div>
            )}

            {/* Step 1 — Food Photograph */}
            <div ref={(el) => { stepRefs.current[0] = el }} className={step === 0 ? 'space-y-5' : 'hidden'}>
              <div>
                <label className="mb-2 block text-sm font-semibold text-text">Food Photograph</label>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  onClick={() => fileRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition ${
                    dragging ? 'border-primary bg-light-green' : 'border-slate-200 hover:border-primary/50'
                  }`}
                >
                  {image ? (
                    <img src={image} alt="Donation preview" className="max-h-56 rounded-xl object-cover" />
                  ) : (
                    <>
                      <ImagePlus className="h-12 w-12 text-text-secondary" />
                      <p className="mt-3 text-sm font-medium text-text">Drag & drop or click to upload</p>
                      <p className="mt-1 text-xs text-text-secondary">JPG, PNG, WebP up to 5MB — used for AI freshness assessment</p>
                    </>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e: ChangeEvent<HTMLInputElement>) => handleFile(e.target.files?.[0])}
                  />
                </div>
              </div>
            </div>

            {/* Step 2 — Food Details */}
            <div ref={(el) => { stepRefs.current[1] = el }} className={step === 1 ? 'space-y-5' : 'hidden'}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Food Name *</label>
                  <input name="foodName" required placeholder="e.g. Fresh Vegetables" className={inputCls} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Category *</label>
                  <select name="foodCategory" required className={inputCls} defaultValue="">
                    <option value="" disabled>Select category</option>
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Quantity *</label>
                  <input name="quantity" required type="number" min="0" step="0.1" placeholder="0" className={inputCls} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Unit *</label>
                  <select name="unit" required className={inputCls} defaultValue="kg">
                    <option value="kg">kg</option><option value="grams">grams</option><option value="pieces">pieces</option><option value="litres">litres</option><option value="boxes">boxes</option><option value="packs">packs</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-semibold text-text">Food Type *</label>
                  <div className="flex gap-2">
                    {['Vegetarian', 'Non-Vegetarian'].map((t) => (
                      <label key={t} className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm has-checked:border-primary has-checked:bg-light-green has-checked:text-primary">
                        <input type="radio" name="foodType" value={t} required className="accent-primary" /> {t}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Storage Condition *</label>
                  <select name="storageCondition" required className={inputCls} defaultValue="">
                    <option value="" disabled>Select condition</option>
                    <option>Refrigerated</option>
                    <option>Room temperature</option>
                    <option>Frozen</option>
                    <option>Covered / sealed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Preparation Date *</label>
                  <input name="preparationDate" required type="date" className={inputCls} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text">Preparation Time *</label>
                  <input name="preparationTime" required type="time" className={inputCls} />
                </div>
              </div>
            </div>

            {/* Step 3 — Pickup & Notes */}
            <div ref={(el) => { stepRefs.current[2] = el }} className={step === 2 ? 'space-y-5' : 'hidden'}>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Pickup Location — Google Maps Link *</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                  <input
                    name="mapsLink"
                    type="url"
                    required
                    placeholder="Paste a Google Maps link to your pickup point"
                    className={`${inputCls} pl-10`}
                  />
                </div>
                <p className="mt-2 text-xs text-text-secondary">
                  Share → Copy link in Google Maps. Volunteers use this for turn-by-turn navigation, and we use it for NGO matching.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text">Additional Instructions</label>
                <textarea name="description" rows={3} placeholder="Any special handling notes..." className={inputCls} />
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center gap-3 pt-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="flex items-center gap-1 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-text-secondary hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="flex flex-1 items-center justify-center gap-1 rounded-full bg-primary py-3 text-sm font-bold text-white shadow hover:bg-secondary"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  disabled={loading}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-white shadow hover:bg-secondary disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? 'Submitting...' : 'Submit Donation'}
                </button>
              )}
            </div>
          </form>
        )}
      </Card>
    </DashboardLayout>
  )
}
