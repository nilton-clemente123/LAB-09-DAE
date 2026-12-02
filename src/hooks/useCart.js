import { useEffect, useState } from 'react'
import { addCartUnit, changeCartQuantity, restoreCart } from '../utils/cart.js'
import { readStored, writeStored } from '../utils/browserStorage.js'

const storageKey = 'cinelux-cart'

export function useCart() {
  const [lines, setLines] = useState(() => restoreCart(readStored(storageKey, [])))
  useEffect(() => { writeStored(storageKey, lines) }, [lines])

  return {
    lines,
    count: lines.reduce((total, line) => total + line.quantity, 0),
    add: (product) => setLines((current) => addCartUnit(current, product)),
    change: (id, quantity) => setLines((current) => changeCartQuantity(current, id, quantity)),
    remove: (id) => setLines((current) => current.filter((line) => line.id !== id)),
    confirm: (items) => setLines((current) => current.flatMap((line) => {
      const quantity = line.quantity - (items.find((item) => item.product_id === line.id)?.quantity ?? 0)
      return quantity > 0 ? [{ ...line, quantity }] : []
    })),
    updateStock: (id, stock) => setLines((current) => current.map((line) => line.id === id ? { ...line, stock } : line)),
  }
}