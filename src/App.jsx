import { useEffect, useState } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import MovieList from './components/MovieList'
import Footer from './components/Footer'
import Premieres from './components/Premieres'
import { useDebounce } from './hooks/useDebounce'
import { useMovies } from './hooks/useMovies'
import { useCart } from './hooks/useCart.js'
import { useShopSession } from './hooks/useShopSession.js'
import ShopRoutes from './pages/ShopPage/ShopRoutes.jsx'
import './styles/Toast.css'
import './styles/App.css'

function CinemaPage({ cartCount }) {
  const { movies, status, error, retry, pending, feedback, createMovie, removeMovie } = useMovies()
  const featuredMovie = movies.find((movie) => movie.featured) ?? movies[0]
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 500)
  const [notice, setNotice] = useState(null)
  const [favorites, setFavorites] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('cinelux-favorites') || '[]')
      return Array.isArray(stored) ? stored.filter((id) => Number.isSafeInteger(id) && id > 0) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(null), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    try {
      localStorage.setItem('cinelux-favorites', JSON.stringify(favorites))
    } catch (error) {
      console.warn('No se pudieron guardar las favoritas:', error)
    }
  }, [favorites])

  async function addToCartelera(fields) {
    const created = await createMovie(fields)
    if (created) setSearch('')
    return created
  }

  async function deleteFromCartelera(movie) {
    if (await removeMovie(movie)) {
      setFavorites((current) => current.filter((id) => id !== movie.id))
    }
  }

  function toggleFavorite(id) {
    const movie = movies.find((item) => item.id === id)
    const wasFavorite = favorites.includes(id)
    setNotice({ message: `${movie.title} ${wasFavorite ? 'se quitó de' : 'se agregó a'} favoritas.` })
    setFavorites((current) => current.includes(id)
      ? current.filter((favoriteId) => favoriteId !== id)
      : [...current, id])
  }

  return (
    <div className="app">
      <Header favoriteCount={movies.filter((movie) => favorites.includes(movie.id)).length} cartCount={cartCount} />
      <main className="app__main">
        <Hero movie={featuredMovie} search={search} onSearchChange={setSearch} />
        <Premieres movies={movies.slice(0, 5)} status={status} />
        <MovieList
          movies={movies}
          search={search === '' ? '' : debouncedSearch}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          status={status}
          error={error}
          onRetry={retry}
          pending={pending}
          feedback={feedback}
          onCreate={addToCartelera}
          onDelete={deleteFromCartelera}
        />
      </main>
      <Footer />
      <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
        {notice && <p className="toast">{notice.message}</p>}
      </div>
    </div>
  )
}

function App() {
  const [route, setRoute] = useState(() => window.location.hash)
  const cart = useCart()
  const auth = useShopSession()

  useEffect(() => {
    const onHashChange = () => setRoute(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const shopRoute = /^#tienda(?:\/(?:nuevo|carrito|pedidos|ingreso(?:\/(?:carrito|pedidos))?|[1-9]\d*(?:\/editar)?))?$/.test(route)
  useEffect(() => {
    if (shopRoute) window.scrollTo({ top: 0, behavior: 'instant' })
    else if (route) document.getElementById(route.slice(1))?.scrollIntoView()
  }, [route, shopRoute])

  return shopRoute ? <ShopRoutes route={route} auth={auth} cart={cart} /> : <CinemaPage cartCount={cart.count} />
}

export default App
