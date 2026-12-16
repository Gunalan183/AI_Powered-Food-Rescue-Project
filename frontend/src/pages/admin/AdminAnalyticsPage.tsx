import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, BrainCircuit, Loader2, RefreshCw, TrendingUp } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { Card } from '../../components/common/Card'
import { adminNav } from '../../routes/nav'
import {
  forecastApi,
  type ForecastResult,
  type ForecastSummary,
} from '../../services/api'

const COLORS = ['#145638', '#68a7e8', '#a88be5', '#f5a83b', '#ec735a', '#267a4c', '#9bc53d', '#86b356']

function sumAll(preds: { foodCategory: string; predictedDemand?: number; predictedSurplus?: number }[] | undefined, field: 'predictedDemand' | 'predictedSurplus') {
  return (preds ?? [])
    .filter((p) => p.foodCategory === 'all')
    .reduce((s, p) => s + (p[field] ?? 0), 0)
}

export function AdminAnalyticsPage() {
  const [summary, setSummary] = useState<ForecastSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState<'demand' | 'surplus' | null>(null)
  const [lastResult, setLastResult] = useState<{ kind: string; forecast: ForecastResult } | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setSummary(await forecastApi.summary())
    } catch {
      setError('Could not load forecast data. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const generate = async (kind: 'demand' | 'surplus') => {
    setGenerating(kind)
    try {
      const res = kind === 'demand' ? await forecastApi.generateDemand() : await forecastApi.generateSurplus()
      setLastResult({ kind, forecast: res.forecast })
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg ?? 'Forecast generation failed')
    } finally {
      setGenerating(null)
    }
  }

  const demandTotal = sumAll(summary?.latestDemand, 'predictedDemand')
  const surplusTotal = sumAll(summary?.latestSurplus, 'predictedSurplus')
  const sampleMode = summary?.latestDemand?.some((p) => p.sampleData) || summary?.latestSurplus?.some((p) => p.sampleData)

  // Forecast chart data: 'all' category predictions from the latest run.
  const forecastSeries = useMemo(() => {
    const docs = summary?.latestDemand ?? []
    const period = docs[0]?.targetPeriod
    const rows = docs.filter((d) => d.targetPeriod === period && d.foodCategory === 'all')
    return rows.map((d) => ({
      day: new Date(d.generatedAt).toLocaleDateString(),
      demand: d.predictedDemand ?? 0,
      surplus: (summary?.latestSurplus ?? []).find(
        (s) => s.targetPeriod === period && s.foodCategory === 'all',
      )?.predictedSurplus ?? 0,
    }))
  }, [summary])

  const categoryData = (summary?.history.byCategory ?? []).slice(0, 8)

  return (
    <DashboardLayout items={adminNav} headerTitle="Demand Analytics" headerSubtitle="Food demand and surplus forecasts">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : error ? (
        <p className="py-10 text-center text-sm text-red-500">{error}</p>
      ) : (
        <>
          {sampleMode && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-bold text-amber-800">Sample-data mode</p>
                <p className="text-xs text-amber-700">
                  Not enough donation history for a trained model — forecasts are a trailing
                  moving-average baseline, not ML predictions. Accuracy is not claimed.
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Predicted Demand (7d)</p>
              <p className="mt-2 text-3xl font-bold text-text">{demandTotal ? `${demandTotal.toFixed(1)}` : '—'}</p>
              <p className="mt-1 text-xs text-text-secondary">kg-equivalent · accepted donations</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Predicted Surplus (7d)</p>
              <p className="mt-2 text-3xl font-bold text-text">{surplusTotal ? `${surplusTotal.toFixed(1)}` : '—'}</p>
              <p className="mt-1 text-xs text-text-secondary">kg-equivalent · donations offered</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Donation Records</p>
              <p className="mt-2 text-3xl font-bold text-text">{summary?.history.totalRecords ?? 0}</p>
              <p className="mt-1 text-xs text-text-secondary">last {summary?.history.days ?? 30} days</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Forecast Engine</p>
              <p className="mt-2 flex items-center gap-2 text-lg font-bold text-text">
                <BrainCircuit className="h-5 w-5 text-primary" />
                {sampleMode ? 'Baseline' : 'RandomForest'}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {lastResult?.forecast.validationR2 != null
                  ? `Validation R² ${lastResult.forecast.validationR2}`
                  : 'Run a forecast to see metrics'}
              </p>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card
              title="Historical Donations (30d)"
              className="lg:col-span-2"
              action={
                <button
                  onClick={() => generate('surplus')}
                  disabled={generating !== null}
                  className="flex items-center gap-1 rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-light-green disabled:opacity-60"
                >
                  {generating === 'surplus' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  Forecast Surplus
                </button>
              }
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary?.history.daily ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#718071' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} cursor={{ fill: '#f5efdf' }} />
                    <Bar dataKey="quantity" name="kg-equivalent" fill="#145638" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card
              title="Forecast — Next 7 Days"
              action={
                <button
                  onClick={() => generate('demand')}
                  disabled={generating !== null}
                  className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
                >
                  {generating === 'demand' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrendingUp className="h-3.5 w-3.5" />}
                  Forecast Demand
                </button>
              }
            >
              {forecastSeries.length === 0 ? (
                <p className="py-8 text-center text-sm text-text-secondary">
                  No forecast yet — click "Forecast Demand" to generate.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={forecastSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#718071' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="demand" name="Demand" stroke="#145638" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="surplus" name="Surplus" stroke="#68a7e8" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              {lastResult && (
                <p className="mt-2 text-[11px] text-text-secondary">
                  Last run ({lastResult.kind}): {lastResult.forecast.message}
                </p>
              )}
            </Card>
          </div>

          <Card title="Category Breakdown (30d)" className="mt-4">
            {categoryData.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-secondary">No donation history yet.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4d9be" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#718071' }} axisLine={false} tickLine={false} width={110} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4d9be', fontSize: '12px' }} cursor={{ fill: '#f5efdf' }} />
                    <Bar dataKey="quantity" name="kg-equivalent" radius={[0, 6, 6, 0]}>
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </>
      )}
    </DashboardLayout>
  )
}
