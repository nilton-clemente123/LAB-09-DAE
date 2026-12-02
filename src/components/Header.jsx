import '../styles/Header.css'

function Header({ favoriteCount, shopActive = false, cartCount, user, onLogout }) {
  return (
    <header className="header">
      <div className="container header__inner">
        <a href="#inicio" className="header__logo">
          <span aria-hidden="true">🎬</span> CineLux
        </a>
        <nav className="header__nav" aria-label="Navegación principal">
          <ul className="header__nav-list">
            <li>
              <a href="#cartelera">Cartelera</a>
            </li>
            <li>
              <a href="#estrenos">Estrenos</a>
            </li>
            <li>
              <a href="#tienda" aria-current={shopActive ? 'page' : undefined}>Tienda</a>
            </li>
            <li>
              <a href="#contacto">Contacto</a>
            </li>
          </ul>
        </nav>
        <div className="header__session">
          {favoriteCount !== undefined && <span className="header__favorites" aria-label={`${favoriteCount} películas favoritas`}>★ Favoritas: {favoriteCount}</span>}
          <a className="header__cart" href="#tienda/carrito" aria-label={`Carrito: ${cartCount} unidades`}>Carrito <strong>{cartCount}</strong></a>
          {shopActive && <a href="#tienda/pedidos">Mis pedidos</a>}
          {shopActive && (user ? <><span>{user.first_name || user.username}</span><button className="header__logout" type="button" onClick={onLogout}>Salir</button></> : <a href="#tienda/ingreso">Ingresar</a>)}
        </div>
      </div>
    </header>
  )
}

export default Header
