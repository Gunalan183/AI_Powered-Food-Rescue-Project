import { DemandPrediction } from '../models/DemandPrediction.js'
import { SurplusPrediction } from '../models/SurplusPrediction.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import {
  buildDemandSeries,
  buildHistory,
  buildSurplusSeries,
  runForecast,
} from '../services/forecastService.js'

const HORIZON = 7

const persistPredictions = async (Model, field, forecast, targetPeriod) => {
  const docs = forecast.predictions.map((p) => ({
    targetPeriod,
    foodCategory: p.category,
    [field]: p.quantity,
    unit: 'kg-equivalent',
    modelType: forecast.modelType,
    confidenceScore:
      p.category === 'all' && typeof forecast.validationR2 === 'number'
        ? Math.max(0, Math.min(1, forecast.validationR2))
        : undefined,
    sampleData: forecast.sampleData === true,
    generatedAt: new Date(),
  }))
  await Model.deleteMany({ targetPeriod })
  if (docs.length) await Model.insertMany(docs)
  return docs.length
}

const generate = (kind, Model, field, buildSeries) =>
  asyncHandler(async (req, res) => {
    const series = await buildSeries()
    const forecast = await runForecast(kind, series, HORIZON)
    const targetPeriod = `next_${forecast.horizonDays ?? HORIZON}d`
    const stored = await persistPredictions(Model, field, forecast, targetPeriod)
    res.json({
      success: true,
      data: {
        forecast,
        stored,
        seriesRecords: series.length,
        targetPeriod,
      },
    })
  })

export const generateDemand = generate('demand', DemandPrediction, 'predictedDemand', buildDemandSeries)
export const generateSurplus = generate('surplus', SurplusPrediction, 'predictedSurplus', buildSurplusSeries)

export const getSummary = asyncHandler(async (req, res) => {
  const [demand, surplus, history, demandDocs, surplusDocs] = await Promise.all([
    buildDemandSeries(),
    buildSurplusSeries(),
    buildHistory(30),
    DemandPrediction.find().sort({ generatedAt: -1 }).limit(50).lean(),
    SurplusPrediction.find().sort({ generatedAt: -1 }).limit(50).lean(),
  ])

  res.json({
    success: true,
    data: {
      history,
      seriesCounts: { demandRecords: demand.length, surplusRecords: surplus.length },
      latestDemand: demandDocs,
      latestSurplus: surplusDocs,
    },
  })
})
