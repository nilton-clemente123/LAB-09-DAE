import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createMovieServer, getClientOrigin } from '../server/api.js'
import { createMovieStore } from '../server/movieStore.js'
import { createMoviesApi } from '../src/services/movieService.js'

const origin = 'http://localhost:5173'

async function startApi(t, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'cinelux-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'movies.json')
  const store = createMovieStore(path)
  const server = createMovieServer({ store, clientOrigin: origin, ...options })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  return { base: `http://127.0.0.1:${server.address().port}/api`, path }
}

test('CORS permite el origen exacto y solo autoriza los métodos y encabezados necesarios', async (t) => {
  const { base } = await startApi(t)
  const check = (path, headers) => fetch(`${base}${path}`, { method: 'OPTIONS', headers })
  const list = await fetch(`${base}/movies`, { headers: { Origin: origin } })
  assert.equal(list.status, 200)
  assert.equal(list.headers.get('access-control-allow-origin'), origin)
  assert.equal(list.headers.get('vary'), 'Origin')

  const post = await check('/movies', { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' })
  assert.equal(post.status, 204)
  assert.equal(post.headers.get('access-control-allow-origin'), origin)
  assert.equal(post.headers.get('access-control-allow-methods'), 'GET, POST')
  assert.equal(post.headers.get('access-control-allow-headers'), 'Content-Type')
  assert.equal(post.headers.get('access-control-allow-credentials'), null)

  const deletion = await check('/movies/1', { Origin: origin, 'Access-Control-Request-Method': 'DELETE' })
  assert.equal(deletion.status, 204)
  assert.equal(deletion.headers.get('access-control-allow-methods'), 'DELETE')

  const rejected = await check('/movies', { Origin: 'http://127.0.0.1:5173', 'Access-Control-Request-Method': 'POST' })
  assert.equal(rejected.status, 403)
  assert.equal(rejected.headers.get('access-control-allow-origin'), null)
  const rejectedGet = await fetch(`${base}/movies`, { headers: { Origin: 'http://localhost:9999' } })
  assert.equal(rejectedGet.status, 403)
  assert.equal(rejectedGet.headers.get('access-control-allow-origin'), null)

  const unsupportedHeader = await check('/movies', { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization' })
  assert.equal(unsupportedHeader.status, 403)
  const unsupportedMethod = await check('/movies/1', { Origin: origin, 'Access-Control-Request-Method': 'PUT' })
  assert.equal(unsupportedMethod.status, 403)
})

test('CORS en producción exige un origen explícito, no un comodín ni una lista', () => {
  assert.equal(getClientOrigin({}), origin)
  assert.equal(getClientOrigin({ NODE_ENV: 'production', CORS_ORIGIN: 'https://cine.example' }), 'https://cine.example')
  for (const invalid of ['', '*', `${origin}/`, `${origin},https://cine.example`]) {
    assert.throws(() => getClientOrigin({ NODE_ENV: 'production', CORS_ORIGIN: invalid }), /CORS_ORIGIN/)
  }
  assert.throws(() => getClientOrigin({ NODE_ENV: 'production' }), /CORS_ORIGIN/)
})

test('Axios lista, crea y elimina; el servidor conserva el estado y no reutiliza IDs', async (t) => {
  const { base, path } = await startApi(t)
  const api = createMoviesApi(base)
  const initial = await api.list()
  assert.equal(initial.length, 8)

  const created = await api.create({ titulo: '  Película de prueba  ', valoracion: 4.5, horarios: ['13:00', '13:00'] })
  assert.equal(created.title, 'Película de prueba')
  assert.deepEqual(created.schedules, ['13:00'])
  assert.equal((await api.list()).length, initial.length + 1)
  assert.equal(createMovieStore(path).list().find((movie) => movie.id === created.id)?.titulo, created.title)

  await api.remove(created.id)
  assert.deepEqual(await api.list(), initial)
  assert.ok(!createMovieStore(path).list().some((movie) => movie.id === created.id))
  const next = await api.create({ titulo: 'Otra película' })
  assert.ok(next.id > created.id)
})

test('la API devuelve errores útiles y visibles para el cliente permitido', async (t) => {
  const { base } = await startApi(t)
  const headers = { Origin: origin, 'Content-Type': 'application/json' }
  for (const [body, message] of [
    ['{', /JSON válido/],
    ['{"titulo":"  "}', /título/],
    ['{"titulo":"Ejemplo","horarios":["25:30"]}', /horarios válidos/],
    ['{"titulo":"Ejemplo","poster":"file:///example.jpg"}', /URL HTTP/],
  ]) {
    const response = await fetch(`${base}/movies`, { method: 'POST', headers, body })
    assert.equal(response.status, 400)
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
    assert.match((await response.json()).message, message)
  }
  const missing = await fetch(`${base}/movies/999999`, { method: 'DELETE', headers: { Origin: origin } })
  assert.equal(missing.status, 404)
  assert.match((await missing.json()).message, /ya no está/)
})