import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { seedMovies } from './seedMovies.js'

export function createMovieStore(filePath) {
  let state

  function save(nextState) {
    const temporaryPath = `${filePath}.tmp`
    mkdirSync(dirname(filePath), { recursive: true })
    writeFileSync(temporaryPath, JSON.stringify(nextState, null, 2) + '\n')
    renameSync(temporaryPath, filePath)
    state = nextState
  }

  try {
    state = JSON.parse(readFileSync(filePath, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    save({ movies: seedMovies, nextId: Math.max(...seedMovies.map((movie) => movie.id)) + 1 })
  }

  return {
    list: () => state.movies,
    add(fields) {
      const movie = { ...fields, id: state.nextId, destacada: false }
      save({ movies: [...state.movies, movie], nextId: state.nextId + 1 })
      return movie
    },
    remove(id) {
      const movies = state.movies.filter((movie) => movie.id !== id)
      if (movies.length === state.movies.length) return false
      save({ ...state, movies })
      return true
    },
  }
}