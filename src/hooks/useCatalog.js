import { useEffect, useState } from 'react'
import { categoryService } from '../services/categoryService.js'
import { productService } from '../services/productService.js'
import { describeApiError } from '../services/apiClient.js'

const loading = { status: 'loading', products: [], categories: [], error: '' }

export function useCatalog() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(loading)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    Promise.all([productService.list(options), categoryService.list(options)]).then(
      ([products, categories]) => {
        if (!controller.signal.aborted) setResult({ status: 'success', products, categories, error: '' })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ ...loading, status: 'error', error: describeApiError(error) })
      },
    )
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setResult(loading)
    setAttempt((current) => current + 1)
  }

  function saveLocally(product) {
    setResult((current) => {
      const products = current.products.some(({ id }) => id === product.id)
        ? current.products.map((item) => item.id === product.id ? product : item)
        : [...current.products, product]
      products.sort((a, b) => a.name.localeCompare(b.name, 'es'))
      return { ...current, products }
    })
  }

  function removeLocally(id) {
    setResult((current) => ({ ...current, products: current.products.filter((product) => product.id !== id) }))
  }

  return { ...result, retry, saveLocally, removeLocally }
}