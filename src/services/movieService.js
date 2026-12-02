import { apiClient, cinemaRequestOptions, describeApiError } from './apiClient.js'
import { adaptMovie } from '../utils/movieAdapter.js'

export function createMoviesApi(baseURL = cinemaRequestOptions.baseURL) {
  const options = { baseURL }

  return {
    async list(signal) {
      const { data } = await apiClient.get('/movies', { ...options, signal })
      return data.map(adaptMovie)
    },
    async create(fields) {
      const { data } = await apiClient.post('/movies', fields, options)
      return adaptMovie(data)
    },
    async remove(id) {
      await apiClient.delete(`/movies/${id}`, options)
    },
  }
}

export const describeMovieError = describeApiError