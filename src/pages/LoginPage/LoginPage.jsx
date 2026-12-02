import { useState } from 'react'
import Button from '../../components/Button.jsx'
import { describeApiError } from '../../services/apiClient.js'

export default function LoginPage({ onLogin, destination = '#tienda', message }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    setError('')
    setPending(true)
    try {
      await onLogin({ username: username.trim(), password })
      window.location.hash = destination
    } catch (failure) {
      setError(describeApiError(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="app__main shop">
      <a className="shop__back" href="#tienda">← Volver al catálogo</a>
      <h1 className="section-title">Iniciar sesión</h1>
      <form className="shop__form shop__login" onSubmit={submit}>
        {message && <p>{message}</p>}
        {error && <p className="shop__state shop__state--error" role="alert">{error}</p>}
        <fieldset disabled={pending}>
          <label className="shop__full">Usuario
            <input className="input" name="username" autoComplete="username" value={username} maxLength={150} onChange={(event) => setUsername(event.target.value)} required />
          </label>
          <label className="shop__full">Contraseña
            <input className="input" name="password" type="password" autoComplete="current-password" value={password} maxLength={1024} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          <div className="shop__full"><Button type="submit">{pending ? 'Ingresando…' : 'Ingresar'}</Button></div>
        </fieldset>
      </form>
    </main>
  )
}