import { useCallback, useEffect, useState } from 'react'
import { describeApiError } from '../services/apiClient.js'
import { authService } from '../services/authService.js'
import { readStored, writeStored } from '../utils/browserStorage.js'

const storageKey = 'cinelux-shop-session'

export function useShopSession() {
  const [restoring, setRestoring] = useState(() => {
    const saved = readStored(storageKey, null)
    return typeof saved?.token === 'string' && saved.token ? saved : null
  })
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!restoring) return undefined
    const controller = new AbortController()
    authService.getIdentity(restoring.token, controller.signal).then(
      (user) => {
        if (controller.signal.aborted) return
        const verified = { token: restoring.token, user }
        writeStored(storageKey, verified)
        setSession(verified)
        setRestoring(null)
      },
      (failure) => {
        if (controller.signal.aborted) return
        if ([401, 403].includes(failure.response?.status)) {
          writeStored(storageKey, null)
          setRestoring(null)
        } else setError(describeApiError(failure))
      },
    )
    return () => controller.abort()
  }, [restoring, attempt])

  const forget = useCallback(() => {
    writeStored(storageKey, null)
    setRestoring(null)
    setSession(null)
    setError('')
  }, [])

  async function login(credentials) {
    const result = await authService.login(credentials)
    writeStored(storageKey, result)
    setSession(result)
    setRestoring(null)
    setError('')
  }

  async function logout() {
    const token = session?.token ?? restoring?.token
    forget()
    if (!token) return
    try { await authService.logout(token) } catch (failure) {
      if (failure.response?.status !== 401) return 'Se cerró la sesión local, pero no se pudo revocar el token en el servidor.'
    }
  }

  function retry() {
    setError('')
    setAttempt((current) => current + 1)
  }

  return { session, checking: Boolean(restoring) && !error, error, login, logout, forget, retry }
}