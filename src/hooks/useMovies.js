import { useEffect, useState } from 'react'
import { createMoviesApi, describeMovieError } from '../services/movieService.js'

const api = createMoviesApi()

export function useMovies() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ status: 'loading', movies: [], error: null })
  const [pending, setPending] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api.list(controller.signal).then(
      (movies) => {
        if (!controller.signal.aborted) setResult({ status: 'success', movies, error: null })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ status: 'error', movies: [], error: describeMovieError(error) })
      },
    )
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setResult({ status: 'loading', movies: [], error: null })
    setAttempt((current) => current + 1)
  }

  async function mutate(operation, description, request, updateMovies, describeSuccess) {
    setPending(operation)
    setFeedback(null)
    try {
      const data = await request()
      setResult((current) => ({ ...current, movies: updateMovies(current.movies, data) }))
      setFeedback({ type: 'success', message: describeSuccess(data) })
      return true
    } catch (error) {
      setFeedback({ type: 'error', message: `${description} ${describeMovieError(error)}` })
      return false
    } finally {
      setPending(null)
    }
  }

  function createMovie(fields) {
    return mutate('create', 'No se pudo agregar la película.', () => api.create(fields),
      (movies, movie) => [...movies, movie], (movie) => `Se agregó «${movie.title}» a la cartelera.`)
  }

  function removeMovie(movie) {
    return mutate(movie.id, `No se pudo eliminar «${movie.title}».`, () => api.remove(movie.id),
      (movies) => movies.filter(({ id }) => id !== movie.id), () => `Se eliminó «${movie.title}» de la cartelera.`)
  }

  return { ...result, pending, feedback, retry, createMovie, removeMovie }
}