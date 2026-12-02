import { useState } from 'react'
import Button from '../../components/Button.jsx'
import ProductCard from '../../components/ProductCard/ProductCard.jsx'
import { useCatalog } from '../../hooks/useCatalog.js'
import { describeApiError } from '../../services/apiClient.js'
import { productService } from '../../services/productService.js'
import ProductEditor from './ProductEditor.jsx'
import './ShopPage.css'

export default function ShopPage({ route, session, cart }) {
  const { status, products, categories, error, retry, saveLocally, removeLocally } = useCatalog()
  const [categoryId, setCategoryId] = useState('')
  const [pendingId, setPendingId] = useState(null)
  const [notice, setNotice] = useState(null)
  const category = categories.find(({ id }) => String(id) === categoryId)
  const visibleProducts = category ? products.filter((product) => product.category.id === category.id) : products
  const editor = route !== '#tienda'
  const productId = /^#tienda\/([1-9]\d*)\/editar$/.exec(route)?.[1]

  function onSaved(product, editing) {
    saveLocally(product)
    setCategoryId((current) => current && current !== String(product.category.id) ? '' : current)
    setNotice({ message: `Se ${editing ? 'actualizó' : 'agregó'} «${product.name}».` })
    window.location.hash = 'tienda'
  }

  async function removeProduct(product) {
    if (pendingId !== null || !window.confirm(`¿Eliminar «${product.name}» del catálogo?`)) return
    setPendingId(product.id)
    setNotice(null)
    try {
      await productService.remove(product.id, session.token)
      removeLocally(product.id)
      setNotice({ message: `Se eliminó «${product.name}».` })
    } catch (error) {
      setNotice({ error: true, message: `No se pudo eliminar «${product.name}». ${describeApiError(error)}` })
    } finally {
      setPendingId(null)
    }
  }

  return (
    <main className="app__main shop" id="tienda">
      {status !== 'success' && <h1 className="section-title">Tienda CineLux</h1>}
      {status === 'loading' && <div className="shop__state" role="status"><strong>Cargando catálogo…</strong><p>Consultando productos y categorías.</p></div>}
      {status === 'error' && (
        <div className="shop__state shop__state--error">
          <div role="alert"><strong>No se pudo cargar el catálogo.</strong><p>{error}</p></div>
          <Button variant="outline" onClick={retry}>Reintentar</Button>
        </div>
      )}
      {status === 'success' && (editor ? (
        <ProductEditor key={route} productId={productId} categories={categories} onSaved={onSaved} token={session.token} />
      ) : (
        <>
          <header className="shop__hero">
            <div>
              <span className="shop__eyebrow">CINELUX · TIENDA</span>
              <h1>Haz tu próxima función especial.</h1>
              <p>Explora entradas, snacks y recuerdos para disfrutar el cine a tu manera.</p>
            </div>
            {session?.user.is_staff && pendingId === null && <a className="btn btn--primary" href="#tienda/nuevo">+ Agregar producto</a>}
          </header>
          <section aria-labelledby="shop-catalog-title">
            <div className="shop__toolbar">
              <div>
                <h2 id="shop-catalog-title">Catálogo de productos</h2>
                <p className="text-muted" aria-live="polite">{visibleProducts.length} {visibleProducts.length === 1 ? 'producto' : 'productos'}{category ? ` en ${category.name}` : ''}</p>
                {category && <p className="shop__category-description">{category.description}</p>}
              </div>
              <label className="shop__filter">Filtrar por categoría
                <select className="input" value={category?.id ?? ''} onChange={(event) => setCategoryId(event.target.value)}>
                  <option value="">Todas las categorías</option>
                  {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
            </div>
            {notice && <p className={`shop__state shop__state--${notice.error ? 'error' : 'success'}`} role={notice.error ? 'alert' : 'status'}>{notice.message}</p>}
            {visibleProducts.length ? (
              <div className="shop__grid">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} pendingId={pendingId} onRemove={removeProduct}
                    canManage={session?.user.is_staff} onAdd={cart.add} quantity={cart.lines.find(({ id }) => id === product.id)?.quantity ?? 0} />
                ))}
              </div>
            ) : <p className="shop__state" role="status">{category ? 'No hay productos en esta categoría.' : 'Todavía no hay productos en el catálogo.'}</p>}
          </section>
        </>
      ))}
    </main>
  )
}