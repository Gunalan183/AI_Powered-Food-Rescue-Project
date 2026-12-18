import { AlertTriangle, CheckCircle2, HelpCircle, ShieldCheck, Sparkles } from 'lucide-react'
import type { FoodAssessment } from '../../services/api'

const PREDICTION_META: Record<
  FoodAssessment['prediction'],
  {
    label: string
    badge: string
    tile: string
    bar: string
    icon: typeof CheckCircle2
  }
> = {
  fresh_looking: {
    label: 'Fresh-Looking',
    badge: 'text-green-700 bg-green-100',
    tile: 'from-green-100 to-green-50 text-primary',
    bar: 'bg-primary',
    icon: CheckCircle2,
  },
  visibly_deteriorated: {
    label: 'Visibly Deteriorated',
    badge: 'text-red-700 bg-red-100',
    tile: 'from-red-100 to-red-50 text-red-600',
    bar: 'bg-red-500',
    icon: AlertTriangle,
  },
  uncertain: {
    label: 'Uncertain',
    badge: 'text-amber-700 bg-amber-100',
    tile: 'from-amber-100 to-amber-50 text-amber-600',
    bar: 'bg-amber-500',
    icon: HelpCircle,
  },
}

export function AssessmentResult({ assessment }: { assessment: FoodAssessment }) {
  const meta = PREDICTION_META[assessment.prediction] ?? PREDICTION_META.uncertain
  const Icon = meta.icon
  const isDemo = assessment.rawResponse?.demo_mode === true
  const confidencePct =
    typeof assessment.confidence === 'number' ? Math.round(assessment.confidence * 100) : null

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-light-green via-card to-background p-4">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-lime/30 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-8 -left-8 h-28 w-28 rounded-full bg-green-200/40 blur-2xl" />
      <div className="relative">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
          <Sparkles className="h-3 w-3" /> AI Analysis
        </span>
        {isDemo && (
          <span className="rounded-full bg-purple-100 px-2.5 py-1 text-[10px] font-extrabold text-purple-700">
            Demo mode
          </span>
        )}
      </div>
      <div className="mt-3 flex items-start gap-4">
        <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-sm ${meta.tile}`}>
          <Icon className="h-8 w-8" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${meta.badge}`}>
              <Icon className="h-3.5 w-3.5" /> {meta.label}
            </span>
            {confidencePct != null && (
              <span className="rounded-full bg-card px-3 py-1 text-xs font-extrabold text-text shadow-sm ring-1 ring-line">
                {confidencePct}% confidence
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-text-secondary">
            {assessment.rawResponse?.message ??
              'Visual screening only — food safety must be verified by a human before donation.'}
          </p>
        </div>
      </div>

      {/* Confidence bar */}
      {confidencePct != null && (
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-text-secondary">
            <span>AI Confidence</span>
            <span className="text-text">{confidencePct}%</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-card ring-1 ring-line">
            <div
              className={`h-full rounded-full transition-all ${meta.bar}`}
              style={{ width: `${confidencePct}%` }}
            />
          </div>
        </div>
      )}

      {/* Freshness + priority strip */}
      {assessment.freshnessScore != null && (
        <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-line pt-3">
          <span className="flex items-center gap-1.5 text-xs font-bold text-text">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Freshness: <span className="text-primary">{assessment.freshnessScore}/100</span>
          </span>
          {assessment.priority && (
            <span className="flex items-center gap-1.5 text-xs font-bold capitalize text-text">
              Priority: <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-orange-700">{assessment.priority}</span>
            </span>
          )}
        </div>
      )}
      </div>
    </div>
  )
}
