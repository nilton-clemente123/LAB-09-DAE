export const maxQuantity = 999
export const maxLines = 50

export function restoreCart(value) {
  if (!Array.isArray(value)) return []
  const ids = new Set()
  return value.filter((line) => {
    if (!Number.isSafeInteger(line?.id) || line.id < 1 || ids.has(line.id)
      || typeof line.name !== 'string' || typeof line.image !== 'string'
      || typeof line.price !== 'string' || !/^\d{1,8}\.\d{2}$/.test(line.price)
      || !Number.isInteger(line.stock) || line.stock < 0
      || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > maxQuantity) return false
    ids.add(line.id)
    return true
  }).slice(0, maxLines)
}

export function addCartUnit(lines, product) {
  const existing = lines.find(({ id }) => id === product.id)
  const { id, name, image, price, stock } = product
  if (Math.min(stock, maxQuantity) <= (existing?.quantity ?? 0)) return lines
  if (existing) return lines.map((line) => line.id === id ? { id, name, image, price, stock, quantity: line.quantity + 1 } : line)
  return lines.length >= maxLines ? lines : [...lines, { id, name, image, price, stock, quantity: 1 }]
}

export function changeCartQuantity(lines, id, quantity) {
  return lines.map((line) => line.id === id && Number.isInteger(quantity) && quantity > 0
    && (quantity < line.quantity || quantity <= Math.min(line.stock, maxQuantity)) ? { ...line, quantity } : line)
}

export function toCents(price) {
  const [whole, fraction] = price.split('.')
  return Number(whole) * 100 + Number(fraction)
}

export const cartTotal = (lines) => lines.reduce((total, line) => total + toCents(line.price) * line.quantity, 0)

const currency = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })
export const formatMoney = (value) => currency.format(value)