import Button from '../Button.jsx'
import { formatMoney, maxQuantity } from '../../utils/cart.js'

export default function ProductCard({ product, pendingId, onRemove, canManage, onAdd, quantity }) {
  return (
    <article className="shop__card">
      <img src={product.image} alt={product.name} width="640" height="400" />
      <div className="shop__card-content">
        <span className="shop__badge" title={product.category.description}>{product.category.name}</span>
        <h3>{product.name}</h3>
        <p className="text-muted">{product.description}</p>
        <div className="shop__price-row">
          <strong>{formatMoney(product.price)}</strong>
          <span>{product.stock ? `${product.stock} disponibles` : 'Agotado'}</span>
        </div>
        <div className="shop__actions">
          <a className="btn btn--outline" href={`#tienda/${product.id}`} aria-label={`Ver detalle de ${product.name}`}>Ver detalle</a>
          <Button disabled={quantity >= Math.min(product.stock, maxQuantity)} onClick={() => onAdd(product)} aria-label={`Agregar ${product.name} al carrito`}>Agregar al carrito</Button>
        </div>
        {canManage && <div className="shop__actions">
          {pendingId === null && <a className="btn btn--outline" href={`#tienda/${product.id}/editar`} aria-label={`Editar ${product.name}`}>Editar</a>}
          <Button variant="outline" className="shop__danger" disabled={pendingId !== null}
            aria-label={`Eliminar ${product.name}`} onClick={() => onRemove(product)}>
            {pendingId === product.id ? 'Eliminando…' : 'Eliminar'}
          </Button>
        </div>}
      </div>
    </article>
  )
}