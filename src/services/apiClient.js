import axios from 'axios'

export const apiClient = axios.create({
  baseURL: import.meta.env?.VITE_CATALOG_API_URL || 'http://localhost:8000/api/',
  timeout: 8000,
})

export const cinemaRequestOptions = {
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:3001/api',
}

export function tokenOptions(token) {
  return token ? { headers: { Authorization: `Token ${token}` } } : {}
}

export function describeApiError(error) {
  const body = error.response?.data
  if (typeof body?.detail === 'string') return body.detail
  if (typeof body?.message === 'string') return body.message
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'El servidor tardó demasiado en responder. Vuelve a intentarlo.'
  }
  if (error.code === 'ERR_NETWORK') {
    return 'No se pudo conectar con la API. Comprueba que el servidor esté activo y que el origen esté permitido.'
  }
  return 'No se pudo completar la petición. Vuelve a intentarlo.'
}