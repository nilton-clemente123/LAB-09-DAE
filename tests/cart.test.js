import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tokenOptions } from '../src/services/apiClient.js'
import { addCartUnit, cartTotal, changeCartQuantity, restoreCart } from '../src/utils/cart.js'

const product = { id: 1, name: 'Entrada', image: '/ticket.png', price: '12.90', stock: 3 }

test('the cart shares one line per product and calculates totals in cents', () => {
  const line = addCartUnit([], product)
  const two = addCartUnit(line, product)
  assert.equal(two.length, 1)
  assert.equal(two[0].quantity, 2)
  const three = changeCartQuantity(two, product.id, 3)
  assert.equal(cartTotal(three), 3870)
  assert.equal(addCartUnit(three, product), three)
  assert.deepEqual(changeCartQuantity(three, product.id, 4), three)
})

test('the cart restores valid lines, ignores duplicates and survives corrupt storage', () => {
  const lines = addCartUnit([], product)
  const saved = JSON.parse(JSON.stringify([...lines, ...lines, null, { ...product, id: 2, quantity: -1 }]))
  assert.deepEqual(restoreCart(saved), lines)
  assert.deepEqual(restoreCart({ bogus: true }), [])
})

test('protected requests use the DRF Token scheme without a default authorization header', () => {
  assert.deepEqual(tokenOptions(undefined), {})
  assert.deepEqual(tokenOptions('synthetic-token'), { headers: { Authorization: 'Token synthetic-token' } })
})