import Button from './Button'

function MovieForm({ onCreate, pending }) {
  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const saved = await onCreate({
      titulo: values.get('titulo'),
      sinopsis: values.get('sinopsis'),
      clasificacion: values.get('clasificacion'),
      valoracion: Number(values.get('valoracion')),
      poster: values.get('poster'),
      horarios: values.get('horarios').split(',').map((time) => time.trim()).filter(Boolean),
    })
    if (saved) form.reset()
  }

  return (
    <form className="movie-list__form" aria-labelledby="movie-form-title" onSubmit={handleSubmit}>
      <h3 id="movie-form-title">Agregar película</h3>
      <fieldset disabled={pending !== null}>
        <label>
          Título (obligatorio)
          <input name="titulo" className="input" required maxLength={100} />
        </label>
        <details>
          <summary>Detalles opcionales</summary>
          <div className="movie-list__fields">
            <label>
              Clasificación
              <select name="clasificacion" className="input" defaultValue="A">
                {['AA', 'A', 'B', 'B12', 'B15', 'C'].map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label>
              Valoración (0 a 5)
              <input name="valoracion" className="input" type="number" min="0" max="5" step="0.1" />
            </label>
            <label>
              Horarios separados por comas (HH:MM)
              <input name="horarios" className="input" placeholder="13:00, 18:30" maxLength={70} />
            </label>
            <label>
              URL del póster
              <input name="poster" className="input" type="url" placeholder="https://…" maxLength={2048} />
            </label>
            <label className="movie-list__synopsis">
              Sinopsis
              <textarea name="sinopsis" className="input" rows={2} maxLength={500} />
            </label>
          </div>
        </details>
        <Button type="submit">{pending === 'create' ? 'Guardando…' : 'Agregar película'}</Button>
      </fieldset>
    </form>
  )
}

export default MovieForm