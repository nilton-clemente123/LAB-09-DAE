# Laboratorio 14 — Componentes de una aplicación de comercio electrónico

- **Alumno:** Nilton Clemente.
- **Desarrollo:** ingreso, carrito y pedidos de CineLux sobre el catálogo de la semana 13.
- **Curso:** Desarrollo de Aplicaciones Empresariales · 4-C24-A.
- **Aporte documentado:** modelos, autenticación, pantallas, pruebas e informe. Si la entrega es grupal, registra los aportes de los integrantes que participaron.

## Resultado y capturas

| Evidencia | Qué se comprueba |
| --- | --- |
| [Ingreso con credenciales incorrectas](capturas-s14/ingreso-error.png) | El formulario controlado muestra un error sin exponer el token ni la contraseña. |
| [Carrito restaurado](capturas-s14/carrito.png) | Líneas, cantidades, contador de cabecera y total provisional después de recargar. |
| [Pedido de la primera cuenta](capturas-s14/pedido-confirmado.png) | Orden creada con el total calculado en el servidor y el estado **Pendiente de pago**. |
| [Segunda cuenta: última unidad agotada](capturas-s14/ultima-unidad.png) | La segunda cuenta ve el conflicto y conserva su carrito con la línea marcada como agotada. |
| [Pedido y sus líneas en Django Admin](capturas-s14/admin-pedido.png) | El formulario del pedido presenta el usuario, la fecha, el estado, el total y las líneas en bloque. |
| [Estructura del proyecto en VS Code](capturas-s14/estructura-editor.png) | Aplicaciones de autenticación y pedidos, junto con las páginas y servicios de React. |

## Reparto entre servidor y cliente

| Pieza | Servidor Django | Cliente React |
| --- | --- | --- |
| Base de datos | [`Order` y `OrderItem`](../backend/orders/models.py): usuario, fecha, estado, líneas y precio unitario de la compra; [migración versionada](../backend/orders/migrations/0001_initial.py). | Recibe los datos del pedido en JSON y muestra las líneas con su precio histórico. |
| Ingreso | [Serializadores](../backend/accounts/serializers.py) y [vistas](../backend/accounts/views.py): Django valida las credenciales; DRF emite y verifica el token. | [Formulario](../src/pages/LoginPage/LoginPage.jsx), [servicio](../src/services/authService.js) y [estado de sesión](../src/hooks/useShopSession.js). La cabecera muestra el usuario y la opción de salir. |
| Rutas y vistas | [Rutas de API](../backend/config/urls.py); [pedidos](../backend/orders/views.py) protegidos mediante `IsAuthenticated`. | [Rutas de la tienda](../src/pages/ShopPage/ShopRoutes.jsx) y vistas JSX para catálogo, detalle, carrito, ingreso y pedidos. |
| Carrito | No se guarda en Django; el servidor recibe solo identificadores y cantidades cuando se confirma. | [`useCart`](../src/hooks/useCart.js) vive en `App`, antecesor común de la cabecera y las pantallas. Se persiste en `localStorage` con la clave `cinelux-cart`, por eso sobrevive al cambio de página y a una recarga. |
| Pedidos e inventario | [`place_order`](../backend/orders/services.py) calcula el total, descuenta existencias y guarda el pedido y sus líneas. [`OrderItemInline`](../backend/orders/admin.py) muestra las líneas dentro del pedido. | [Carrito](../src/pages/CartPage/CartPage.jsx), [servicio de pedidos](../src/services/orderService.js) y [Mis pedidos](../src/pages/OrdersPage/OrdersPage.jsx). |

La identidad y el token de práctica se guardan en `cinelux-shop-session`, separados del carrito. React comprueba el token al restaurar la sesión, no en cada pantalla, y lo envía solo donde se requiere. Salir elimina la sesión local y solicita revocar el token; conserva el carrito compartido por el navegador. Una cuenta normal no puede alterar el catálogo ni consultar pedidos de otra cuenta. No compartas contraseñas ni tokens en capturas. Este laboratorio usa DRF TokenAuthentication, no JWT, y no realiza pagos.

## Contrato de la API

| Método y ruta | Entrada / acceso | Resultado |
| --- | --- | --- |
| `POST /api/auth/login/` | JSON con `username` y `password`. | `200` con `user` y `token`; `401` para credenciales incorrectas; `400` para campos inválidos. |
| `GET /api/auth/me/` | `Authorization: Token <token>`. | `200` con la identidad; `401` si el token no es válido. |
| `POST /api/auth/logout/` | Token activo. | `204`; revoca el token. |
| `POST /api/orders/` | Token activo y JSON `{"items":[{"product_id":1,"quantity":1}]}`. | `201` con pedido `pending`, líneas y total real; `409` si no hay existencias; `400` si las líneas son inválidas. |
| `GET /api/orders/` | Token activo. | `200` con los pedidos del usuario autenticado. |
| `GET /api/orders/:id/` | Token activo. | `200` para un pedido propio; `404` para un pedido ajeno o inexistente. |

La prueba con un cliente HTTP y una base temporal obtuvo `200` con la identidad y el token al usar credenciales válidas, y `401` con `{"detail":"Usuario o contraseña incorrectos."}` al enviarlas incorrectamente. Para repetirla, crea las dos cuentas desde `/admin/` siguiendo el [README](../README.md) y envía el `POST` de ingreso con ambos casos. Para listar tus pedidos, pega el token únicamente en el encabezado `Authorization` del cliente REST; no lo publiques en la entrega.

## Pruebas y última unidad

| Caso | Resultado esperado |
| --- | --- |
| Ingresar y recargar | La cabecera conserva el nombre cuando Django valida el token. Salir invalida el token y vuelve a pedir ingreso en Mis pedidos. |
| Carrito compartido | Agregar desde catálogo o detalle actualiza el contador. Cambiar cantidades o quitar líneas actualiza el total; recargar conserva las líneas. |
| Total oficial | Alterar el total que envía el cliente no afecta el pedido: se utiliza el precio vigente en la base y se guarda por línea. |
| Aislamiento | La ruta de pedidos rechaza anónimos (`401`) y no expone pedidos de otra cuenta (`404` para el detalle ajeno). |
| Última unidad | Poner un producto con stock `1` y agregarlo a ambos carritos en sesiones distintas antes de confirmar. La primera cuenta recibe `201` y ve el pedido; la segunda recibe `409` con `available: 0`, ve un aviso de agotado y no se crea otro pedido. |
| Pedido con más de una línea | Si una línea no tiene stock, se revierte todo; ni las otras existencias ni los pedidos cambian. |

**Resultado observado:** con dos perfiles independientes de Chrome, Cliente A confirmó la última «Entrada general» por S/ 18.00 (`201`). Cliente B conservó la línea en el carrito, marcada como agotada (`409`, `available: 0`), y su lista de pedidos siguió vacía. Al repetir la prueba con dos solicitudes HTTP concurrentes se obtuvo un `201` y un `409`. Las cuentas y los pedidos de la prueba no se guardaron en la base local del proyecto.

### ¿Por qué se descuenta al crear el pedido?

Se descuenta al crear para reservar existencias antes de que otro cliente pida el mismo producto. El `UPDATE` solo afecta filas con `stock >= cantidad` y la escritura del pedido forma parte de la misma transacción. Si dos peticiones llegan a la vez, la base serializa las escrituras competidoras; cuando la segunda se ejecuta no puede descontar un stock insuficiente. Si SQLite no logra adquirir el bloqueo, la API responde `503` en vez de confirmar un pedido. En un comercio real convendría usar una base con concurrencia a nivel de fila, incluir claves de idempotencia para reintentos y liberar las reservas que caduquen o se cancelen. Este laboratorio todavía no implementa el pago, la cancelación ni la caducidad.

## Conclusiones

1. Django usa la identidad autenticada para crear y mostrar únicamente los pedidos propios.
2. Un solo estado compartido y persistente mantiene el carrito coherente entre las pantallas de React.
3. Calcular el precio y descontar el stock en una transacción evita pedidos parciales y sobreventa de la última unidad.