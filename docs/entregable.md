# Entregable — CineLux, semana 12

La [guía de puesta en marcha](../README.md) incluye la instalación, los puertos, las variables de entorno y la comprobación manual de la interfaz.

## Contrato de la API

| Operación | Ruta | Respuesta esperada |
| --- | --- | --- |
| Listar | `GET /api/movies` | `200` y un arreglo JSON, incluso si está vacío. |
| Crear | `POST /api/movies` | `201` y la película guardada con su identificador. El único campo obligatorio es `titulo` (1 a 100 caracteres). |
| Eliminar | `DELETE /api/movies/:id` | `204` sin cuerpo, o `404` si el identificador no existe. |

`POST` acepta JSON. Los campos opcionales son `sinopsis`, `clasificacion`, `valoracion` (de 0 a 5), `horarios` (arreglo de horas `HH:MM`) y `poster` (URL HTTP o HTTPS). Un dato inválido devuelve `400` y un objeto con `message` en español. El servidor no descarga la imagen; el navegador la muestra como póster.

## Flujo de datos y estados

`CinemaPage` usa `useMovies`, que llama a `src/services/movieService.js`. Axios consulta la API y `movieAdapter.js` transforma los campos del servidor (`titulo`, `horarios`, etc.) al modelo que consumen los componentes. El banner, el carrusel y la cartelera comparten esa lista. Cuando el servidor confirma un `POST` o `DELETE`, se actualiza la lista en React sin recargar ni volver a solicitar el catálogo completo.

- **Carga:** aviso «Cargando cartelera…» y esqueleto en el carrusel.
- **Datos:** tarjetas y formulario; se diferencia un catálogo vacío de una búsqueda sin coincidencias.
- **Error:** aviso con el motivo disponible (conexión, tiempo de espera o respuesta de la API). La carga se puede reintentar; un error al guardar o eliminar conserva la lista y muestra el mensaje de esa operación.

## Comprobación de CORS

Con la API activa, envía un preflight desde el origen del cliente:

```bash
curl -i -X OPTIONS http://localhost:3001/api/movies \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: Content-Type'
```

Debe responder `204` con `Access-Control-Allow-Origin: http://localhost:5173` y permitir `Content-Type`. Repite con `Origin: http://localhost:9999`: debe devolver `403` sin `Access-Control-Allow-Origin`. Para `DELETE`, el preflight de `/api/movies/1` admite `DELETE` y no requiere encabezados adicionales. Las pruebas de `npm test` también comprueban ambos casos.