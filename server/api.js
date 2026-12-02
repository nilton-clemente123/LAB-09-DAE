import { createServer } from 'node:http'

const developmentOrigin = 'http://localhost:5173'
const maxBodyBytes = 16 * 1024
const classifications = new Set(['AA', 'A', 'B', 'B12', 'B15', 'C'])

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function getClientOrigin(env = process.env) {
  const origin = env.CORS_ORIGIN ?? (env.NODE_ENV === 'production' ? '' : developmentOrigin)
  const url = URL.canParse(origin) ? new URL(origin) : null
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.origin !== origin) {
    throw new Error('CORS_ORIGIN debe ser un origen HTTP(S) exacto, sin ruta ni barra final.')
  }
  return origin
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

async function readJson(req) {
  const contentType = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/json') throw new HttpError(415, 'Envía los datos en formato JSON.')
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > maxBodyBytes) throw new HttpError(413, 'Los datos de la película son demasiado grandes.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'El cuerpo de la petición no contiene un JSON válido.')
  }
}

function validateMovie(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Envía un objeto con los datos de la película.')
  }
  const { titulo, sinopsis = '', clasificacion = 'A', valoracion = 0, horarios = [], poster = '' } = body
  if (typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length > 100) {
    throw new HttpError(400, 'El título debe tener entre 1 y 100 caracteres.')
  }
  if (typeof sinopsis !== 'string' || sinopsis.trim().length > 500) {
    throw new HttpError(400, 'La sinopsis debe tener como máximo 500 caracteres.')
  }
  if (!classifications.has(clasificacion)) throw new HttpError(400, 'La clasificación no es válida.')
  if (!Number.isFinite(valoracion) || valoracion < 0 || valoracion > 5) {
    throw new HttpError(400, 'La valoración debe ser un número entre 0 y 5.')
  }
  if (!Array.isArray(horarios) || horarios.length > 10 || horarios.some(
    (time) => typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time),
  )) {
    throw new HttpError(400, 'Ingresa hasta 10 horarios válidos en formato HH:MM (24 h).')
  }
  const image = typeof poster === 'string' ? poster.trim() : null
  const imageUrl = image && URL.canParse(image) ? new URL(image) : null
  if (image === null || image.length > 2048 || (image && !['http:', 'https:'].includes(imageUrl?.protocol))) {
    throw new HttpError(400, 'El enlace del póster debe ser una URL HTTP(S) válida.')
  }
  return { titulo: titulo.trim(), sinopsis: sinopsis.trim(), clasificacion, valoracion, horarios: [...new Set(horarios)], poster: image }
}

export function createMovieServer({ store, clientOrigin = getClientOrigin() }) {
  const allowedOrigin = getClientOrigin({ CORS_ORIGIN: clientOrigin })
  return createServer(async (req, res) => {
    res.setHeader('Vary', req.method === 'OPTIONS'
      ? 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'
      : 'Origin')
    res.setHeader('Cache-Control', 'no-store')
    try {
      const origin = req.headers.origin
      if (origin !== undefined && origin !== allowedOrigin) {
        throw new HttpError(403, 'El origen de la petición no está permitido.')
      }
      if (origin === allowedOrigin) res.setHeader('Access-Control-Allow-Origin', allowedOrigin)

      const { pathname } = new URL(req.url, 'http://api.invalid')
      const movieId = /^\/api\/movies\/([1-9]\d*)$/.exec(pathname)?.[1]
      const methods = pathname === '/api/movies' ? ['GET', 'POST'] : movieId ? ['DELETE'] : null
      if (!methods) throw new HttpError(404, 'La ruta solicitada no existe.')

      if (req.method === 'OPTIONS') {
        const method = req.headers['access-control-request-method']
        const headers = req.headers['access-control-request-headers']?.toLowerCase().split(',').map((header) => header.trim()) ?? []
        if (origin !== allowedOrigin || !methods.includes(method) || headers.some((header) => method !== 'POST' || header !== 'content-type')) {
          throw new HttpError(403, 'La comprobación CORS no permite ese método o encabezado.')
        }
        res.setHeader('Access-Control-Allow-Methods', methods.join(', '))
        if (method === 'POST') res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
        return res.writeHead(204).end()
      }

      if (!methods.includes(req.method)) {
        res.setHeader('Allow', [...methods, 'OPTIONS'].join(', '))
        throw new HttpError(405, 'El método no está disponible para esta ruta.')
      }

      if (req.method === 'GET') return sendJson(res, 200, store.list())
      if (req.method === 'POST') {
        const movie = store.add(validateMovie(await readJson(req)))
        res.setHeader('Location', `/api/movies/${movie.id}`)
        return sendJson(res, 201, movie)
      }

      if (!store.remove(Number(movieId))) throw new HttpError(404, 'La película ya no está en la cartelera.')
      return res.writeHead(204).end()
    } catch (error) {
      if (res.destroyed) return
      if (error instanceof HttpError) {
        if (error.status === 413) res.setHeader('Connection', 'close')
        return sendJson(res, error.status, { message: error.message })
      }
      console.error('Error en la API:', error)
      return sendJson(res, 500, { message: 'El servidor no pudo completar la operación.' })
    }
  })
}