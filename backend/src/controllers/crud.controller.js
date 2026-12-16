import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const pickSchemaFields = (model, body) => {
  const picked = {}
  for (const key of Object.keys(model.schema.paths)) {
    if (body[key] !== undefined) picked[key] = body[key]
  }
  return picked
}

export const createCrudController = (model, { pickFields = true } = {}) => ({
  list: asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
    const [items, total] = await Promise.all([
      model.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      model.countDocuments(),
    ])
    res.json({ success: true, data: items, pagination: { page, limit, total } })
  }),

  getById: asyncHandler(async (req, res) => {
    const item = await model.findById(req.params.id).lean()
    if (!item) throw new ApiError(404, `${model.modelName} not found`)
    res.json({ success: true, data: item })
  }),

  create: asyncHandler(async (req, res) => {
    const data = pickFields ? pickSchemaFields(model, req.body) : req.body
    const item = await model.create(data)
    res.status(201).json({ success: true, data: item })
  }),

  update: asyncHandler(async (req, res) => {
    const data = pickFields ? pickSchemaFields(model, req.body) : req.body
    const item = await model.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    })
    if (!item) throw new ApiError(404, `${model.modelName} not found`)
    res.json({ success: true, data: item })
  }),

  remove: asyncHandler(async (req, res) => {
    const item = await model.findByIdAndDelete(req.params.id)
    if (!item) throw new ApiError(404, `${model.modelName} not found`)
    res.json({ success: true, message: `${model.modelName} deleted` })
  }),
})
