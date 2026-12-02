import { useState } from 'react'
import Button from '../Button.jsx'
import { describeApiError } from '../../services/apiClient.js'

const labels = {
  name: 'Nombre', description: 'Descripción', price: 'Precio', stock: 'Existencias',
  category_id: 'Categoría', image: 'Imagen',
}

export default function ProductForm({ product, categories, onSave }) {
  const [fields, setFields] = useState({
    name: product?.name ?? '', description: product?.description ?? '',
    price: product?.price ?? '', stock: product ? String(product.stock) : '',
    category_id: product ? String(product.category.id) : '',
  })
  const [image, setImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  function change(event) {
    const { name, value } = event.target
    setFields((current) => ({ ...current, [name]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    setErrors({})
    if (image?.size > 5 * 1024 * 1024) {
      setErrors({ image: ['La imagen no puede superar los 5 MB.'] })
      return
    }
    setSaving(true)
    try {
      const payload = new FormData()
      for (const [key, value] of Object.entries(fields)) payload.append(key, value.trim())
      if (image) payload.append('image', image)
      await onSave(payload)
    } catch (error) {
      const body = error.response?.data
      const fieldErrors = body && typeof body === 'object'
        ? Object.fromEntries(Object.entries(body).filter(([, value]) => Array.isArray(value))) : {}
      setErrors(Object.keys(fieldErrors).length ? fieldErrors : { general: [describeApiError(error)] })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="shop__form" onSubmit={submit}>
      {Object.keys(errors).length > 0 && (
        <div className="shop__state shop__state--error" role="alert">
          <strong>No se pudo guardar el producto.</strong>
          <ul>{Object.entries(errors).map(([field, messages]) => (
            <li key={field}>{labels[field] ? `${labels[field]}: ` : ''}{messages.join(' ')}</li>
          ))}</ul>
        </div>
      )}
      <fieldset disabled={saving}>
        <label className="shop__full">Nombre
          <input className="input" name="name" value={fields.name} onChange={change} maxLength={120} required />
        </label>
        <label className="shop__full">Descripción
          <textarea className="input" name="description" value={fields.description} onChange={change} maxLength={1000} rows={4} required />
        </label>
        <label>Precio (S/)
          <input className="input" name="price" type="number" min="0" max="99999999.99" step="0.01" value={fields.price} onChange={change} required />
        </label>
        <label>Existencias
          <input className="input" name="stock" type="number" min="0" max="2147483647" step="1" value={fields.stock} onChange={change} required />
        </label>
        <label>Categoría
          <select className="input" name="category_id" value={fields.category_id} onChange={change} required>
            <option value="">Selecciona una categoría</option>
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label>{product ? 'Reemplazar imagen (opcional)' : 'Imagen del producto'}
          <input className="input" name="image" type="file" accept=".png,.jpg,.jpeg,.webp" required={!product}
            onChange={(event) => setImage(event.target.files[0] ?? null)} aria-describedby="shop-image-help" />
          <small id="shop-image-help" className="text-muted">PNG, JPG o WebP, máximo 5 MB.</small>
        </label>
        {product && <img className="shop__thumbnail" src={product.image} alt="Imagen actual del producto" />}
        <div className="shop__actions shop__full">
          <Button type="submit" disabled={!categories.length}>{saving ? 'Guardando…' : 'Guardar producto'}</Button>
          {!saving && <a className="btn btn--outline" href="#tienda">Cancelar</a>}
        </div>
      </fieldset>
    </form>
  )
}