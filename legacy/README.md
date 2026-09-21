# Legacy — pantallas de la tienda del monolito Flask

Copia fiel de las pantallas de la tienda tal como existen en el
repositorio del backend a la fecha de este commit. **No se eliminó nada
del origen**: esto es una réplica para dejar constancia del punto de
partida.

Origen: `Integrador-software-Sistema-ecommerce`, rama `integration`,
remoto `abelmendozaanthony/Integrador-software-Sistema-ecommerce`.

Este código no se ejecuta en este repositorio. Son plantillas Jinja2 que
dependen del servidor Flask original y usan `{{ url_for(...) }}`. Sirven
como especificación visual y funcional para reconstruir la tienda con el
stack decidido (Flask + Jinja2, patrón C). Ver `../CLAUDE.md` para el
inventario completo de plantillas y sus endpoints futuros.

## Mapa de pantallas

| Plantilla | Ruta original en el backend | Datos que consume hoy |
|---|---|---|
| `templates/inicio.html` | Home | Productos y banners consultados directamente contra la base de datos |
| `templates/sliders/slider.html` | Incluido en el home | Listado de productos para el carrusel |
| `templates/categorias/categoriasgenerales/categorias_generales.html` | Catálogo general | Categorías y productos por categoría |
| `templates/categorias/categoria-maquillaje/categoria-maquillaje.html` | Catálogo filtrado (maquillaje) | Productos filtrados por categoría |
| `templates/vistas/descripcion_producto.html` | Detalle de producto | Ficha completa de un producto |
| `templates/inicio_sesion.html` | Login | `usuario` (email) y `contrasena` por formulario |
| `templates/perfil.html` | Perfil del cliente | Datos del cliente autenticado |
| `templates/carrito/carrito_lateral.html` | Carrito lateral | Contenido del carrito en sesión |
| `templates/carrito/chekout/chekout.html` | Checkout, paso 1 | Resumen del carrito y datos de envío |
| `templates/carrito/chekout/paso-2.html` | Checkout, paso 2 | Datos de pago |
| `templates/carrito/chekout/boleta.html` | Confirmación / boleta | Datos de la orden ya creada |

## Cambio de fuente de datos al portar

Hoy estas plantillas reciben datos porque el proceso Flask del backend
consulta la base de datos directamente en la misma request
(`Producto.query...`). Al traer estas plantillas a este repo, la fuente de
datos cambia: pasa a ser una llamada `requests` contra
`/api/v1/public/...` hecha desde el propio proceso Flask de `nubia-web`.
Es un port, no un simple move de archivos: cada plantilla necesita
revisar qué campos expone realmente el endpoint correspondiente.

## Assets

- `static/css/`: 12 hojas de estilo, una por pantalla o sección.
- `static/js/`: 7 scripts, incluyendo la lógica de carrito
  (`carrito/carrito.js`, `carrito/exito.js`) y de categorías
  (`categorias/maquillaje.js`, `categorias/categoriasgenerales.js`).
- `static/img/`: 45 imágenes (productos, banners, categorías, pie de
  página).

## Referencia con typo conocida

La carpeta `templates/carrito/chekout/` (y `static/css/carrito/
carrito-chekout.css`) está mal escrita: falta la "c" de "checkout". Se
mantiene así porque es una copia fiel del origen; se corrige al portar la
pantalla a la aplicación real, no antes.
