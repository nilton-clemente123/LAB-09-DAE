import { useEffect, useState } from 'react'
import Button from '../../components/Button.jsx'
import { describeApiError } from '../../services/apiClient.js'
import { productService } from '../../services/productService.js'
import { formatMoney, maxQuantity } from '../../utils/cart.js'

export default function ProductDetailPage({ id, cart }) {
  const [attempt, setAttempt] = useState(0)
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    productService.get(id, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setProduct(data) },
      (failure) => { if (!controller.signal.aborted) setError(describeApiError(failure)) },
    )
    return () => controller.abort()
  }, [id, attempt])

  const quantity = cart.lines.find((line) => line.id === product?.id)?.quantity ?? 0
  return (
    <main className="app__main shop">
      <a className="shop__back" href="#tienda">← Volver al catálogo</a>
      {error ? (
        <div className="shop__state shop__state--error">
          <p role="alert">No se pudo cargar el producto. {error}</p>
          <Button variant="outline" onClick={() => { setError(''); setAttempt((current) => current + 1) }}>Reintentar</Button>
        </div>
      ) : product ? (
        <article className="shop__detail">
          <img src={product.image} alt={product.name} width="640" height="400" />
          <div className="shop__detail-content">
            <span className="shop__badge">{product.category.name}</span>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <p className="text-muted">{product.category.description}</p>
            <p className="shop__detail-price">{formatMoney(product.price)}</p>
            <p>{product.stock ? `${product.stock} disponibles` : 'Agotado'}</p>
            <div className="shop__actions">
              <Button disabled={quantity >= Math.min(product.stock, maxQuantity)} onClick={() => cart.add(product)}>Agregar al carrito</Button>
              <a className="btn btn--outline" href="#tienda/carrito">Ver carrito</a>
            </div>
            <p role="status">{quantity > 0 && `${quantity} en el carrito`}</p>
          </div>
        </article>
      ) : <p className="shop__state" role="status">Cargando producto…</p>}
    </main>
  )
}