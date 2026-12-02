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

## Cómo se ve

Capturas a 1440 px con los datos de la base de prueba. Se regeneran con el paso 4 de
`/nubia-doc-commit` (ver "Capturas" en [README.md](README.md)).

### Inicio (página completa)

![Inicio (página completa)](assets/paginas/01-inicio.png)

### Búsqueda

![Búsqueda](assets/paginas/02-busqueda.png)

### Catálogo por categoría

![Catálogo por categoría](assets/paginas/03-catalogo-categoria.png)

### Detalle de producto

![Detalle de producto](assets/paginas/04-detalle-producto.png)

### Carrito lateral

![Carrito lateral](assets/paginas/05-carrito-lateral.png)

### Compra, paso 1: carrito

![Compra, paso 1: carrito](assets/paginas/06-compra-paso-1-carrito.png)

### Compra, paso 2: datos, entrega y pago

![Compra, paso 2: datos, entrega y pago](assets/paginas/07-compra-paso-2-datos.png)

### Boleta

![Boleta](assets/paginas/08-boleta.png)

### Perfil

![Perfil](assets/paginas/09-perfil.png)

### Mis pedidos

![Mis pedidos](assets/paginas/10-mis-pedidos.png)

### Magenta Points

![Magenta Points](assets/paginas/11-magenta-points.png)

### Libro de reclamaciones

![Libro de reclamaciones](assets/paginas/12-libro-reclamaciones.png)

### Iniciar sesión

![Iniciar sesión](assets/paginas/13-login.png)

### Crear cuenta

![Crear cuenta](assets/paginas/14-registro.png)

