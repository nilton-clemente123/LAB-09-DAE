import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Footer from '../../components/Footer.jsx'
import Header from '../../components/Header.jsx'
import CartPage from '../CartPage/CartPage.jsx'
import LoginPage from '../LoginPage/LoginPage.jsx'
import OrdersPage from '../OrdersPage/OrdersPage.jsx'
import ProductDetailPage from '../ProductDetailPage/ProductDetailPage.jsx'
import ShopPage from './ShopPage.jsx'

export default function ShopRoutes({ route, auth, cart }) {
  const [confirmation, setConfirmation] = useState(null)
  const [logoutWarning, setLogoutWarning] = useState('')
  const { session, checking } = auth
  const isOrders = route === '#tienda/pedidos'
  const isEditor = /^#tienda\/(?:nuevo|[1-9]\d*\/editar)$/.test(route)
  const loginRoute = /^#tienda\/ingreso(?:\/(carrito|pedidos))?$/.exec(route)
  const detail = /^#tienda\/([1-9]\d*)$/.exec(route)
  const restricted = isOrders || isEditor

  function onOrdered(order) {
    setConfirmation({ order, userId: session.user.id })
    window.location.hash = 'tienda/pedidos'
  }

  async function onLogout() {
    setConfirmation(null)
    setLogoutWarning('')
    window.location.hash = 'tienda'
    setLogoutWarning(await auth.logout() ?? '')
  }

  let page
  if ((restricted || loginRoute) && checking) {
    page = <main className="app__main shop"><p className="shop__state" role="status">Comprobando sesión…</p></main>
  } else if ((restricted && !session) || loginRoute) {
    const destination = restricted ? route : loginRoute[1] ? `#tienda/${loginRoute[1]}` : '#tienda'
    page = session ? (
      <main className="app__main shop"><p>Ya iniciaste sesión.</p><a className="shop__back" href={destination}>Continuar →</a></main>
    ) : <LoginPage key={route} onLogin={auth.login} destination={destination} message={restricted ? 'Inicia sesión para acceder a esta pantalla.' : undefined} />
  } else if (isEditor && !session.user.is_staff) {
    page = <main className="app__main shop"><p className="shop__state shop__state--error" role="alert">Solo el personal puede modificar el catálogo.</p><a className="shop__back" href="#tienda">Volver a la tienda</a></main>
  } else if (isOrders) {
    page = <OrdersPage key={session.user.id} session={session} onSessionExpired={auth.forget}
      confirmed={confirmation?.userId === session.user.id ? confirmation.order : null} />
  } else if (route === '#tienda/carrito') {
    page = <CartPage cart={cart} session={session} onSessionExpired={auth.forget} onOrdered={onOrdered} />
  } else if (detail) {
    page = <ProductDetailPage key={detail[1]} id={detail[1]} cart={cart} />
  } else {
    page = <ShopPage route={route} session={session} cart={cart} />
  }

  return (
    <div className="app">
      <Header shopActive cartCount={cart.count} user={session?.user} onLogout={onLogout} />
      {(auth.error || logoutWarning) && (
        <div className="container shop__session-notice">
          <div className="shop__state shop__state--error">
            <p role="alert">{auth.error ? `No se pudo comprobar tu sesión. ${auth.error}` : logoutWarning}</p>
            {auth.error && <Button variant="outline" onClick={auth.retry}>Reintentar sesión</Button>}
            {auth.error && <Button variant="outline" onClick={auth.forget}>Olvidar sesión</Button>}
          </div>
        </div>
      )}
      {page}
      <Footer />
    </div>
  )
}