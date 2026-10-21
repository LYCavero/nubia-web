# Páginas de la tienda

Todas las páginas extienden `templates/base.html`. Los endpoints son de la API `/api/v1`.

## Páginas

| Página | Ruta | Endpoints |
|---|---|---|
| Inicio: carrusel, más virales, categorías, Magenta Points | `/` | `GET /public/productos`, `GET /public/categorias` |
| Búsqueda | `/buscar?q=&marca=` | `GET /public/productos?q=&marca=`, `GET /public/categorias`, `GET /public/marcas` |
| Catálogo por categoría | `/categoria/<id>?marca=` | `GET /public/productos?categoria=&marca=` |
| Detalle de producto | `/producto/<id>` | `GET /public/productos/<id>` |
| Iniciar sesión | `/login` | `POST /auth/cliente/login`, luego `GET /cliente/perfil` |
| Crear cuenta | `/registro` | `POST /auth/cliente/registro`; al terminar manda al login |
| Cerrar sesión | `/logout` | Ninguno: borra la sesión |
| Perfil: datos, direcciones y puntos | `/perfil` | `GET /cliente/perfil` |
| Mis pedidos | `/mis-pedidos` | `GET /cliente/ordenes` |
| Compra, paso 1: carrito | `/checkout` | `GET /cliente/carrito` |
| Compra, paso 2: datos, entrega y pago | `/checkout/pago` | `GET /cliente/carrito`, `GET /cliente/perfil` |
| Boleta | `/checkout/boleta/<id>` | `GET /cliente/ordenes/<id>` |
| Magenta Points | `/puntos` | `GET /cliente/perfil` si hay sesión |
| Libro de reclamaciones | `/libro-reclamaciones` | `POST /public/reclamaciones` |
| PDF del reclamo | `/libro-reclamaciones/<codigo>/pdf` | `GET /public/reclamaciones/<codigo>/pdf` |

## Rutas que llama el navegador

Reenvían a la API agregando el token de la sesión.

| Ruta de la tienda | Endpoint |
|---|---|
| `GET /buscar/sugerencias?q=` | `GET /public/productos?q=` |
| `GET /carrito/datos` | `GET /cliente/carrito` |
| `POST /carrito/items` | `POST /cliente/carrito` |
| `PUT /carrito/items/<id>`, `DELETE /carrito/items/<id>` | `PUT` y `DELETE /cliente/carrito/items/<id>` |
| `POST /checkout/confirmar` | `POST /cliente/ordenes` |

## Reglas de la compra

- El pago es simulado: no hay pasarela y los datos de tarjeta no salen del navegador.
- El total lo calcula la API: subtotal + 18 % de IGV.
- El envío (gratis desde S/ 150; si no, S/ 10) se muestra como información, pero no se suma al
  total.
- Cada compra da 1 punto por cada S/ 3 del total, y la boleta muestra los puntos ganados.
