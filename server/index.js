import { fileURLToPath } from 'node:url'
import { createMovieServer, getClientOrigin } from './api.js'
import { createMovieStore } from './movieStore.js'

const host = process.env.API_HOST ?? '127.0.0.1'
const port = Number(process.env.API_PORT ?? 3001)
const clientOrigin = getClientOrigin()
const filePath = process.env.MOVIES_FILE ?? fileURLToPath(new URL('./data/movies.json', import.meta.url))
const store = createMovieStore(filePath)

createMovieServer({ store, clientOrigin }).listen(port, host, () => {
  console.log(`API CineLux: http://${host}:${port}/api/movies`)
  console.log(`Origen permitido: ${clientOrigin}`)
})