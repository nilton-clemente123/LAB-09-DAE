import { useEffect, useState } from 'react'
import Button from '../../components/Button.jsx'
import { describeApiError } from '../../services/apiClient.js'
import { orderService } from '../../services/orderService.js'
import { formatMoney } from '../../utils/cart.js'

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' })

export default function OrdersPage({ session, confirmed, onSessionExpired }) {
  const [attempt, setAttempt] = useState(0)
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    orderService.list(session.token, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setOrders(data) },
      (failure) => {
        if (controller.signal.aborted) return
        if ([401, 403].includes(failure.response?.status)) onSessionExpired()
        else setError(describeApiError(failure))
      },
    )
    return () => controller.abort()
  }, [session.token, attempt, onSessionExpired])

  return (
    <main className="app__main shop">
      <a className="shop__back" href="#tienda">← Volver al catálogo</a>
      <h1 className="section-title">Mis pedidos</h1>
      {confirmed && <p className="shop__state shop__state--success" role="status">Pedido #{confirmed.id} creado. Total confirmado: {formatMoney(confirmed.total)}. {confirmed.status_label}.</p>}
      {error ? (
        <div className="shop__state shop__state--error">
          <p role="alert">No se pudieron cargar tus pedidos. {error}</p>
          <Button variant="outline" onClick={() => { setError(''); setAttempt((current) => current + 1) }}>Reintentar</Button>
        </div>
      ) : !orders ? <p className="shop__state" role="status">Cargando pedidos…</p>
        : !orders.length ? <p className="shop__state" role="status">Todavía no tienes pedidos.</p>
          : <ul className="shop__order-list">{orders.map((order) => (
            <li className="shop__order" key={order.id}>
              <div className="shop__price-row">
                <h2>Pedido #{order.id}</h2>
                <span className="shop__badge">{order.status_label}</span>
              </div>
              <time className="text-muted" dateTime={order.created_at}>{dateFormat.format(new Date(order.created_at))}</time>
              <ul>{order.items.map((item) => (
                <li className="shop__price-row" key={item.id}>
                  <span>{item.quantity} × {item.product_name} ({formatMoney(item.unit_price)} c/u)</span>
                  <strong>{formatMoney(item.subtotal)}</strong>
                </li>
              ))}</ul>
              <p><strong>Total confirmado: {formatMoney(order.total)}</strong></p>
            </li>
          ))}</ul>}
    </main>
  )
}