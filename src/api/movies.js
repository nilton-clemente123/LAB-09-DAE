import axios from 'axios'
import { adaptMovie } from '../utils/movieAdapter.js'

export function createMoviesApi(baseURL = import.meta.env?.VITE_API_URL || 'http://localhost:3001/api') {
  const client = axios.create({ baseURL, timeout: 8000 })

  return {
    async list(signal) {
      const { data } = await client.get('/movies', { signal })
      return data.map(adaptMovie)
    },
    async create(fields) {
      const { data } = await client.post('/movies', fields)
      return adaptMovie(data)
    },
    async remove(id) {
      await client.delete(`/movies/${id}`)
    },
  }
}

export function describeMovieError(error) {
  const message = error.response?.data?.message
  if (typeof message === 'string') return message
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'La API tardó demasiado en responder. Vuelve a intentarlo.'
  if (error.code === 'ERR_NETWORK') return 'No se pudo conectar con la API. Comprueba que el servidor esté activo y que el origen del cliente esté permitido.'
  return 'La API devolvió una respuesta inesperada. Vuelve a intentarlo.'
}