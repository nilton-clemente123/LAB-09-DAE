import { useEffect, useState } from 'react'
import Button from '../../components/Button.jsx'
import ProductForm from '../../components/ProductForm/ProductForm.jsx'
import { describeApiError } from '../../services/apiClient.js'
import { productService } from '../../services/productService.js'

const loading = { status: 'loading', product: null, error: '' }

export default function ProductEditor({ productId, categories, onSaved, token }) {
  const [attempt, setAttempt] = useState(0)
  const [detail, setDetail] = useState(productId ? loading : { ...loading, status: 'success' })

  useEffect(() => {
    if (!productId) return undefined
    const controller = new AbortController()
    productService.get(productId, { signal: controller.signal }).then(
      (product) => {
        if (!controller.signal.aborted) setDetail({ status: 'success', product, error: '' })
      },
      (error) => {
        if (!controller.signal.aborted) setDetail({ ...loading, status: 'error', error: describeApiError(error) })
      },
    )
    return () => controller.abort()
  }, [productId, attempt])

  return (
    <section aria-labelledby="product-editor-title">
      <a className="shop__back" href="#tienda">← Volver al catálogo</a>
      <h1 id="product-editor-title" className="section-title">{productId ? 'Editar producto' : 'Agregar producto'}</h1>
      {detail.status === 'loading' && <p className="shop__state" role="status">Cargando producto…</p>}
      {detail.status === 'error' && (
        <div className="shop__state shop__state--error">
          <p role="alert">{detail.error}</p>
          <Button variant="outline" onClick={() => { setDetail(loading); setAttempt((current) => current + 1) }}>Reintentar</Button>
        </div>
      )}
      {detail.status === 'success' && (categories.length ? (
        <ProductForm product={detail.product} categories={categories} onSave={async (data) => {
          const saved = productId ? await productService.update(productId, data, token) : await productService.create(data, token)
          onSaved(saved, Boolean(productId))
        }} />
      ) : <p className="shop__state" role="status">No hay categorías. Crea una desde el administrador de Django para continuar.</p>)}
    </section>
  )
}