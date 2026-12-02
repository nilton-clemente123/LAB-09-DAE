# Laboratorio 13 — Estructura de una aplicación de comercio electrónico

> Desde la semana 14, modificar productos o categorías exige una cuenta de personal. Para repetir los casos de alta, edición y baja de este informe, ingresa a la tienda con dicha cuenta.

- **Alumno:** Nilton Clemente.
- **Desarrollo:** catálogo de la tienda CineLux sobre la cartelera de la semana 12.
- **Curso:** Desarrollo de Aplicaciones Empresariales · 4-C24-A.
- **Aporte registrado en este repositorio:** API, cliente, pruebas y documentación. Si la entrega es grupal, añade los nombres y aportes reales de los integrantes antes de enviarla.

## Resultado y evidencia

La tienda se abre en `http://localhost:5173/#tienda`. Presenta tres categorías y ocho productos de demostración con imagen, precio en soles y existencias. La cartelera de la semana 12 sigue disponible en la misma aplicación.

**Catálogo completo**

![Catálogo con tarjetas de productos que muestran imagen, categoría, precio y existencias](capturas-s13/catalogo.png)

**Filtro activo: Confitería**

![Filtro Confitería activo con tres productos](capturas-s13/filtro-confiteria.png)

**Alta de producto y selector de categorías**

![Formulario de alta con los campos del producto y el selector de categorías](capturas-s13/alta.png)

**Categoría anidada en la API navegable**

![API de Django REST Framework mostrando la categoría con identificador, nombre y descripción en un producto](capturas-s13/api-categoria-anidada.png)

**Estructura del proyecto en el editor**

![Explorador de VS Code con los proyectos de Django y React](capturas-s13/estructura-editor.png)

## Diagrama del catálogo

Se usó una relación uno a muchos: cada producto pertenece a una sola categoría; una categoría puede tener cero o más productos. No se puede eliminar una categoría mientras esté asignada a un producto.

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : agrupa
    CATEGORY {
        bigint id PK
        varchar name UK
        text description
    }
    PRODUCT {
        bigint id PK
        bigint category_id FK
        varchar name
        text description
        decimal price
        integer stock
        image image
    }
```

## Contrato de la API

| Método | Productos | Categorías | Respuesta de éxito |
| --- | --- | --- | --- |
| `GET` | `/api/products/` | `/api/categories/` | `200`, lista |
| `GET` | `/api/products/:id/` | `/api/categories/:id/` | `200`, detalle |
| `POST` | `/api/products/` | `/api/categories/` | `201`, recurso creado |
| `PUT` / `PATCH` | `/api/products/:id/` | `/api/categories/:id/` | `200`, recurso actualizado |
| `DELETE` | `/api/products/:id/` | `/api/categories/:id/` | `204`, sin cuerpo |

`:id` representa el identificador. Un recurso inexistente da `404`, los datos inválidos dan `400` y eliminar una categoría que tiene productos da `409`. Para altas de productos, envía `multipart/form-data` con `name`, `description`, `price`, `stock`, `category_id` e `image` (PNG, JPG o WebP de hasta 5 MB). Una edición parcial sin archivo conserva la imagen actual. Las categorías aceptan JSON con `name` y `description`.

## Código y explicación del resultado

| Parte | Código | Responsabilidad |
| --- | --- | --- |
| Django | [`models.py`](../backend/catalog/models.py), [`admin.py`](../backend/catalog/admin.py) y [migración inicial](../backend/catalog/migrations/0001_initial.py) | Modelos, persistencia en SQLite, listados y filtros administrativos. |
| Django REST Framework | [`serializers.py`](../backend/catalog/serializers.py), [`views.py`](../backend/catalog/views.py) y [`urls.py`](../backend/config/urls.py) | El serializador devuelve `category: { id, name, description }` y acepta `category_id` para escribir. `select_related` carga productos y categorías juntos en la consulta del catálogo. |
| Capa de servicios | [`apiClient.js`](../src/services/apiClient.js), [`productService.js`](../src/services/productService.js) y [`categoryService.js`](../src/services/categoryService.js) | La URL base se declara una vez; cada servicio ofrece listar, obtener uno, crear, modificar y borrar. No se importa Axios desde ningún componente. |
| React | [`useCatalog.js`](../src/hooks/useCatalog.js), [`ShopPage.jsx`](../src/pages/ShopPage/ShopPage.jsx), [`ProductEditor.jsx`](../src/pages/ShopPage/ProductEditor.jsx) y [`ProductForm.jsx`](../src/components/ProductForm/ProductForm.jsx) | El efecto carga los datos. El filtro usa la lista de categorías del servidor; no se hacen peticiones adicionales para averiguar la categoría de cada tarjeta. Tras guardar o borrar, React actualiza la lista sin recargar. |

## Casos de prueba

| Caso | Pasos | Resultado esperado |
| --- | --- | --- |
| Listado y relación | Abrir `/api/products/` en el navegador. | Ocho productos con URL de imagen y categoría anidada completa. |
| Selección dinámica | En la tienda, escoger **Confitería**. | Se muestran tres productos de esa categoría, sin recarga. |
| Crear | **Agregar producto**: completar los campos, seleccionar una categoría y adjuntar una imagen válida. | Se vuelve al catálogo y aparece la nueva tarjeta sin recargar. |
| Editar | Editar la tarjeta de prueba y cambiar el nombre o el precio. | El dato nuevo aparece al regresar y la imagen se conserva si no se reemplaza. |
| Eliminar | Pulsar **Eliminar** en la tarjeta de prueba y confirmar. | Desaparece de inmediato y la API responde `204`. |
| Carga y error | Abrir con una red lenta; luego detener Django y volver a cargar. Iniciar Django y pulsar **Reintentar**. | Se distinguen el aviso de carga, el de error y los datos; el reintento recupera el catálogo. |
| Validación | Enviar precio negativo, existencias negativas, categoría inexistente o un archivo inválido. | La API responde `400`; no se guarda el producto. |
| Administrador | Con un superusuario local, visitar `/admin/` y abrir Productos o Categorías. | Listados con búsqueda y filtros; Productos permite filtrar por categoría y existencias. |

Para reproducir el entorno y las pruebas, consulta la [guía de puesta en marcha](../README.md). Primero ejecuta las migraciones y `seed_catalog`. Django y React son suficientes para la tienda; Node.js como servidor es necesario solo para la cartelera histórica.

## Conclusiones

El catálogo devuelve toda la información de la tarjeta, incluida su categoría, en la misma respuesta. La lista separada de categorías se usa para poblar los controles y ofrecer incluso categorías sin productos. La capa de servicios separa el transporte HTTP de la interfaz y permite actualizar el catálogo con la respuesta del servidor sin recargar la página.