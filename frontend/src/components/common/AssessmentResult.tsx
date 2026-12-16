import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react'
import type { FoodAssessment } from '../../services/api'

const PREDICTION_META: Record<
  FoodAssessment['prediction'],
  { label: string; cls: string; icon: typeof CheckCircle2 }
> = {
  fresh_looking: { label: 'Fresh-Looking', cls: 'text-green-700 bg-green-100', icon: CheckCircle2 },
  visibly_deteriorated: { label: 'Visibly Deteriorated', cls: 'text-red-700 bg-red-100', icon: AlertTriangle },
  uncertain: { label: 'Uncertain', cls: 'text-amber-700 bg-amber-100', icon: HelpCircle },
}

export function AssessmentResult({ assessment }: { assessment: FoodAssessment }) {
  const meta = PREDICTION_META[assessment.prediction] ?? PREDICTION_META.uncertain
  const Icon = meta.icon
  const isDemo = assessment.rawResponse?.demo_mode === true
  const confidencePct =
    typeof assessment.confidence === 'number' ? Math.round(assessment.confidence * 100) : null

  return (
    <div className="flex items-start gap-4">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-green-100 to-emerald-50">
        <Icon className="h-9 w-9 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold ${meta.cls}`}>
            <Icon className="h-3.5 w-3.5" /> {meta.label}
          </span>
          {confidencePct != null && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-text">
              {confidencePct}% confidence
            </span>
          )}
          {isDemo && (
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-bold text-purple-700">
              Demo mode
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-text-secondary">
          {assessment.rawResponse?.message ??
            'Visual screening only — food safety must be verified by a human before donation.'}
        </p>
        {assessment.freshnessScore != null && (
          <p className="mt-1 text-xs font-semibold text-text">
            Freshness score: {assessment.freshnessScore}/100
            {assessment.priority ? ` · Priority: ${assessment.priority}` : ''}
          </p>
        )}
      </div>
    </div>
  )
}
