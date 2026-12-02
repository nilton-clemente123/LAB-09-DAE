# CineLux — Cartelera y tienda

Proyecto de **Desarrollo de Aplicaciones Empresariales · Servicios Web · 4-C24-A**.
La **semana 14** añade ingreso, carrito y pedidos a la tienda Django/React de la **semana 13**. La **semana 12** conserva su cartelera y su API de Node.js.

## Semanas 13 y 14 — Cómo levantar la tienda

Requisitos: Python 3.12 o superior, Node.js 22.12 o superior y npm. Desde la raíz, prepara la API y carga los datos de demostración:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python backend/manage.py migrate
python backend/manage.py seed_catalog
python backend/manage.py runserver 127.0.0.1:8000
```

En Windows PowerShell, crea el entorno con `py -3.12 -m venv .venv` y actívalo con `.\.venv\Scripts\Activate.ps1`. Los comandos siguientes con `python` son los mismos.

En otra terminal:

```bash
npm ci
npm run dev
```

- **Tienda React:** `http://localhost:5173/#tienda`. Para la tienda solo se necesitan Django y Vite.
- **API navegable:** `http://localhost:8000/api/products/` y `http://localhost:8000/api/categories/`.
- **Administrador:** `http://localhost:8000/admin/`. Ejecuta `python backend/manage.py createsuperuser` una vez y usa tus propias credenciales.

`seed_catalog` crea tres categorías y ocho productos con imágenes locales. La base SQLite y las imágenes se guardan en `backend/db.sqlite3` y `backend/media/`; no se versionan. Para cambiar la URL de la API, copia `.env.example` a `.env.local` y modifica `VITE_CATALOG_API_URL`; Django permite `http://localhost:5173` por defecto y lee `CORS_ORIGIN` del entorno. Si el puerto de Vite está ocupado, por ejemplo, usa `npm run dev -- --port 5174` y arranca Django con `CORS_ORIGIN=http://localhost:5174` (PowerShell: `$env:CORS_ORIGIN = 'http://localhost:5174'`). `DJANGO_SECRET_KEY` se toma del entorno; en desarrollo se genera una clave temporal si no está definida. Mantén el servidor de desarrollo en loopback.

### Probar el flujo de la semana 14

1. Inicia sesión en el administrador con tu superusuario y crea **dos usuarios activos de prueba**, sin marcar «Es staff» ni «Es superusuario». Usa las credenciales acordadas en clase; no las guardes en el repositorio.
2. En la tienda, entra a **Ingresar**. El catálogo y el carrito se pueden usar como invitado; **Mis pedidos** y la confirmación del pedido requieren sesión. Para gestionar productos desde React, inicia sesión con una cuenta de personal (por ejemplo, tu superusuario).
3. Agrega un producto, cambia la cantidad en **Carrito** y recarga para verificar que se conserva. Confirma el pedido: Django valida existencias, calcula el total y guarda el pedido **Pendiente de pago**, sin cobrar.
4. Abre **Mis pedidos** con cada cuenta para verificar que la segunda no ve los pedidos de la primera. El [informe de la semana 14](docs/laboratorio-14.md) incluye el caso de la última unidad y las evidencias.

```bash
python backend/manage.py check
python backend/manage.py test accounts catalog orders
npm test
npm run lint
npm run build
```

Consulta también el [informe de la semana 13](docs/laboratorio-13.md) para ver el diagrama y el contrato original del catálogo.

## Semana 12 — Cómo levantar la cartelera

Requisito: Node.js 22.12 o superior y npm. Ejecuta los comandos desde la raíz del repositorio.

```bash
npm ci
```

| Terminal | Comando | Dirección |
| --- | --- | --- |
| 1 — API | `npm run dev:api` | `http://localhost:3001/api/movies` |
| 2 — Cliente | `npm run dev` | `http://localhost:5173` |

Abre **`http://localhost:5173`**. Vite conserva el puerto indicado: si está ocupado, avisa en vez de elegir otro. Usa `localhost` en el navegador: `127.0.0.1` como origen del cliente no coincide con el permiso predeterminado.

### Configuración opcional de la cartelera

| Archivo local | Variable | Valor predeterminado y función |
| --- | --- | --- |
| `.env.api` (plantilla `.env.api.example`) | `CORS_ORIGIN` | `http://localhost:5173`: único origen web permitido, con protocolo, host y puerto si corresponde; sin ruta ni barra final. Con `NODE_ENV=production` se exige configurarlo explícitamente. |
| `.env.api` | `API_HOST`, `API_PORT` | `127.0.0.1` y `3001`: interfaz y puerto donde escucha la API. |
| `.env.local` (plantilla `.env.example`) | `VITE_API_URL` | `http://localhost:3001/api`: URL base que usa Axios. Reinicia Vite si la cambias; para un cliente compilado, vuelve a compilar. |

No se usa un proxy de Vite: el navegador llama directamente al puerto de la API. El servidor responde a los preflight `OPTIONS` de creación y eliminación. Solo admite los métodos de cada ruta y, para `POST`, el encabezado `Content-Type`. No habilita comodines ni credenciales.

### Cómo comprobar la cartelera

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

### Estructura y observaciones de la cartelera

- `src/`: cliente React. `src/services/movieService.js` encapsula las peticiones de la cartelera; `src/hooks/useMovies.js` mantiene la lista y el estado de las peticiones.
- `server/`: API y catálogo inicial. En el primer arranque se crea `server/data/movies.json`, que conserva los cambios tras reiniciar. Este archivo no se versiona. Para restaurar los datos de ejemplo, detén la API, borra el archivo y vuelve a levantarla.
- `tests/`: pruebas automatizadas. Las pruebas de API usan un directorio temporal y no modifican la cartelera local.
- La búsqueda sigue aplicando un retardo de 500 ms y las favoritas se conservan en `localStorage`. La sección de estrenos muestra hasta cinco películas del catálogo de demostración; no depende de una fuente de estrenos externa.
- Es un laboratorio local sin usuarios ni inicio de sesión. CORS controla el acceso desde otros orígenes en el navegador; **no** sustituye la autenticación si se publica la API.

Consulta [las observaciones de la semana 12](docs/entregable.md) para el contrato de la API y la comprobación de CORS.