// Minimal NoSQL-injection sanitizer — strips MongoDB operators ($, .) from
// user-controlled keys in body/query/params. Replaces express-mongo-sanitize,
// which is incompatible with Express 5's getter-only req.query.

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

const sanitize = (value) => {
  if (Array.isArray(value)) return value.map(sanitize)
  if (!isPlainObject(value)) return value
  const out = {}
  for (const [key, v] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.')) continue
    out[key] = sanitize(v)
  }
  return out
}

export const mongoSanitize = (req, res, next) => {
  if (req.body && typeof req.body === 'object') req.body = sanitize(req.body)
  if (req.query && typeof req.query === 'object') {
    // Express 5 exposes req.query as a getter — shadow it with a sanitized own property.
    Object.defineProperty(req, 'query', {
      value: sanitize(req.query),
      writable: true,
      configurable: true,
    })
  }
  if (req.params && typeof req.params === 'object') {
    for (const k of Object.keys(req.params)) {
      if (k.startsWith('$') || k.includes('.')) delete req.params[k]
    }
  }
  next()
}
