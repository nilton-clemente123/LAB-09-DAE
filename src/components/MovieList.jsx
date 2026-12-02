import MovieCard from './MovieCard'
import MovieForm from './MovieForm'
import Button from './Button'
import { useWindowSize } from '../hooks/useWindowSize'
import { getMovieColumns } from '../utils/layout.js'
import '../styles/MovieList.css'

// Recorre la cartelera con map y dibuja una tarjeta por película.
// Cada elemento recibe una clave (key) única a partir de movie.id.
function MovieList({ movies, search, favorites, onToggleFavorite, status, error, onRetry, pending, feedback, onCreate, onDelete }) {
  const { width } = useWindowSize()
  const columns = getMovieColumns(width)
  const query = search.trim().toLocaleLowerCase('es')
  const filteredMovies = movies.filter((movie) => movie.title.toLocaleLowerCase('es').includes(query))
  return (
    <section className="movie-list" id="cartelera" aria-labelledby="cartelera-title">
      <h2 className="movie-list__title" id="cartelera-title">Cartelera</h2>
      {status === 'loading' && (
        <div className="movie-list__state" role="status">
          <strong>Cargando cartelera…</strong>
          <p>Consultando las películas en la API.</p>
        </div>
      )}
      {status === 'error' && (
        <div className="movie-list__state movie-list__state--error">
          <div role="alert"><strong>No se pudo cargar la cartelera</strong><p>{error}</p></div>
          <Button variant="outline" onClick={onRetry}>Reintentar</Button>
        </div>
      )}
      {status === 'success' && (
        <>
          <MovieForm onCreate={onCreate} pending={pending} />
          {feedback && (
            <p
              className={`movie-list__state movie-list__state--${feedback.type}`}
              role={feedback.type === 'error' ? 'alert' : 'status'}
            >
              {feedback.message}
            </p>
          )}
          {filteredMovies.length > 0 ? (
            <div className="movie-list__grid" style={{ '--movie-columns': columns }}>
              {filteredMovies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isFavorite={favorites.includes(movie.id)}
                  onToggleFavorite={onToggleFavorite}
                  onDelete={onDelete}
                  pending={pending}
                />
              ))}
            </div>
          ) : (
            <div className="movie-list__empty" role="status">
              <h3 className="movie-list__empty-title">{movies.length ? 'No encontramos películas' : 'La cartelera está vacía'}</h3>
              <p className="movie-list__empty-text">
                {movies.length ? `No hay resultados para «${search}». Prueba con otro título.` : 'Agrega una película con el formulario.'}
              </p>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default MovieList
