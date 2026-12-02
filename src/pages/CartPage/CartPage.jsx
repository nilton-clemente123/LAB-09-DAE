import { useState } from 'react'
import Button from '../../components/Button.jsx'
import { describeApiError } from '../../services/apiClient.js'
import { orderService } from '../../services/orderService.js'
import { cartTotal, formatMoney, maxQuantity, toCents } from '../../utils/cart.js'

export default function CartPage({ cart, session, onSessionExpired, onOrdered }) {
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')
  const [showLogin, setShowLogin] = useState(false)
  const hasShortage = cart.lines.some((line) => line.quantity > line.stock)

  async function checkout() {
    if (!session || placing || !cart.lines.length || hasShortage) return
    const items = cart.lines.map(({ id, quantity }) => ({ product_id: id, quantity }))
    setError('')
    setPlacing(true)
    try {
      const order = await orderService.create(items, session.token)
      cart.confirm(items)
      onOrdered(order)
    } catch (failure) {
      if ([401, 403].includes(failure.response?.status)) {
        onSessionExpired()
        setShowLogin(true)
        setError('Tu sesión ya no es válida. Inicia sesión para confirmar el pedido.')
      } else {
        const response = failure.response?.data
        if (failure.response?.status === 409 && Number.isInteger(response?.available)) {
          cart.updateStock(response.product_id, response.available)
        }
        setError(describeApiError(failure))
      }
    } finally {
      setPlacing(false)
    }
  }

  return (
    <main className="app__main shop">
      <a className="shop__back" href="#tienda">← Seguir explorando</a>
      <h1 className="section-title">Tu carrito</h1>
      {!cart.lines.length ? <p className="shop__state" role="status">Tu carrito está vacío.</p> : (
        <div className="shop__cart-layout">
          <ul className="shop__cart-lines">
            {cart.lines.map((line) => (
              <li className="shop__cart-line" key={line.id}>
                <img src={line.image} alt="" width="112" height="70" />
                <div>
                  <a href={`#tienda/${line.id}`}><strong>{line.name}</strong></a>
                  <p className="text-muted">{formatMoney(line.price)} por unidad</p>
                  {line.quantity > line.stock && <p className="shop__danger">{line.stock === 0 ? 'Agotado. Quita este producto para continuar.' : `Quedan ${line.stock}. Reduce la cantidad para continuar.`}</p>}
                  <div className="shop__actions shop__quantity">
                    <Button variant="outline" aria-label={`Reducir cantidad de ${line.name}`} disabled={placing || line.quantity <= 1} onClick={() => cart.change(line.id, line.quantity - 1)}>−</Button>
                    <span aria-label={`Cantidad de ${line.name}`}>{line.quantity}</span>
                    <Button variant="outline" aria-label={`Aumentar cantidad de ${line.name}`} disabled={placing || line.quantity >= Math.min(line.stock, maxQuantity)} onClick={() => cart.change(line.id, line.quantity + 1)}>+</Button>
                    <Button variant="outline" disabled={placing} onClick={() => cart.remove(line.id)} aria-label={`Quitar ${line.name}`}>Quitar</Button>
                  </div>
                </div>
                <strong>{formatMoney(toCents(line.price) * line.quantity / 100)}</strong>
              </li>
            ))}
          </ul>
          <aside className="shop__summary" aria-label="Resumen del pedido">
            <h2>Total provisional</h2>
            <p className="shop__detail-price">{formatMoney(cartTotal(cart.lines) / 100)}</p>
            <p>El servidor confirma el precio final y valida las existencias al crear el pedido. Aquí no se realiza ningún cobro.</p>
            {error && <p className="shop__state shop__state--error" role="alert">{error}</p>}
            {session && !showLogin ? (
              <Button disabled={placing || hasShortage} onClick={checkout}>{placing ? 'Confirmando…' : 'Confirmar pedido'}</Button>
            ) : <a className="btn btn--primary" href="#tienda/ingreso/carrito">Iniciar sesión para pedir</a>}
          </aside>
        </div>
      )}
    </main>
  )
}