import assert from 'node:assert/strict'
import { test } from 'node:test'
import { categoryService } from '../src/services/categoryService.js'
import { productService } from '../src/services/productService.js'
import { createResourceService } from '../src/services/resourceService.js'

test('both catalog services expose list, detail, create, update and delete', () => {
  for (const service of [productService, categoryService]) {
    for (const method of ['list', 'get', 'create', 'update', 'remove']) {
      assert.equal(typeof service[method], 'function')
    }
  }
})

test('maps catalog operations to the router and preserves cancellation and form data', async () => {
  const requests = []
  const data = { id: 7, name: 'Demo', category: { id: 1, name: 'Tickets' } }
  const client = Object.fromEntries(['get', 'post', 'patch', 'delete'].map((method) => [method, (...args) => {
    requests.push([method, ...args])
    return Promise.resolve({ data })
  }]))
  const service = createResourceService('products', client)
  const { signal } = new AbortController()
  const payload = new FormData()
  payload.set('name', data.name)

  assert.deepEqual(await service.list({ signal }), data)
  assert.deepEqual(await service.get(7, { signal }), data)
  assert.deepEqual(await service.create(payload), data)
  assert.deepEqual(await service.update(7, payload), data)
  await service.remove(7)
  assert.deepEqual(requests, [
    ['get', 'products/', { signal }], ['get', 'products/7/', { signal }],
    ['post', 'products/', payload], ['patch', 'products/7/', payload], ['delete', 'products/7/'],
  ])
})