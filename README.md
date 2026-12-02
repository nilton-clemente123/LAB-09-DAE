# CineLux — Cartelera de películas

Proyecto de **Desarrollo de Aplicaciones Empresariales · Servicios Web · 4-C24-A**.
El cliente está hecho con React y Vite; el servidor expone una API HTTP en Node.js. React usa Axios para listar, agregar y eliminar películas sin recargar la página.

## Cómo levantar los dos servicios

Requisito: Node.js 22.12 o superior y npm. Ejecuta los comandos desde la raíz del repositorio.

```bash
npm ci
```

| Terminal | Comando | Dirección |
| --- | --- | --- |
| 1 — API | `npm run dev:api` | `http://localhost:3001/api/movies` |
| 2 — Cliente | `npm run dev` | `http://localhost:5173` |

Abre **`http://localhost:5173`**. Vite conserva el puerto indicado: si está ocupado, avisa en vez de elegir otro. Usa `localhost` en el navegador: `127.0.0.1` como origen del cliente no coincide con el permiso predeterminado.

### Configuración opcional

| Archivo local | Variable | Valor predeterminado y función |
| --- | --- | --- |
| `.env.api` (plantilla `.env.api.example`) | `CORS_ORIGIN` | `http://localhost:5173`: único origen web permitido, con protocolo, host y puerto si corresponde; sin ruta ni barra final. Con `NODE_ENV=production` se exige configurarlo explícitamente. |
| `.env.api` | `API_HOST`, `API_PORT` | `127.0.0.1` y `3001`: interfaz y puerto donde escucha la API. |
| `.env.local` (plantilla `.env.example`) | `VITE_API_URL` | `http://localhost:3001/api`: URL base que usa Axios. Reinicia Vite si la cambias; para un cliente compilado, vuelve a compilar. |

No se usa un proxy de Vite: el navegador llama directamente al puerto de la API. El servidor responde a los preflight `OPTIONS` de creación y eliminación. Solo admite los métodos de cada ruta y, para `POST`, el encabezado `Content-Type`. No habilita comodines ni credenciales.

## Cómo comprobar la entrega

1. Abre la cartelera. Para distinguir **Cargando cartelera…** de los datos, activa una red lenta en las herramientas del navegador y recarga.
2. En **Agregar película**, escribe un título y envíalo. Debe aparecer una tarjeta nueva sin recargar. Puedes abrir **Detalles opcionales** para registrar horarios, póster y otros datos.
3. Pulsa **Eliminar** en esa tarjeta y confirma. La tarjeta debe desaparecer sin recargar. El formulario y las acciones de eliminación se bloquean mientras se guarda o elimina.
4. Detén la API y recarga el cliente. En **Cartelera** aparecerá un error de conexión. Vuelve a levantar la API y pulsa **Reintentar**; la lista se recupera sin recargar.
5. Para ver un error de validación, intenta registrar un horario `25:00`. La interfaz conserva el formulario y muestra la explicación de la API.

```bash
npm test       # pruebas del adaptador, la API, CORS y las operaciones con Axios
npm run lint   # revisión estática
npm run build  # compila el cliente
```

## Estructura y observaciones

- `src/`: cliente React. `src/api/movies.js` centraliza Axios; `src/hooks/useMovies.js` mantiene la lista y el estado de las peticiones.
- `server/`: API y catálogo inicial. En el primer arranque se crea `server/data/movies.json`, que conserva los cambios tras reiniciar. Este archivo no se versiona. Para restaurar los datos de ejemplo, detén la API, borra el archivo y vuelve a levantarla.
- `tests/`: pruebas automatizadas. Las pruebas de API usan un directorio temporal y no modifican la cartelera local.
- La búsqueda sigue aplicando un retardo de 500 ms y las favoritas se conservan en `localStorage`. La sección de estrenos muestra hasta cinco películas del catálogo de demostración; no depende de una fuente de estrenos externa.
- Es un laboratorio local sin usuarios ni inicio de sesión. CORS controla el acceso desde otros orígenes en el navegador; **no** sustituye la autenticación si se publica la API.

Consulta [las observaciones de entrega](docs/entregable.md) para el contrato de la API y la comprobación de CORS.