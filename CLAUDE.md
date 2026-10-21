# CLAUDE.md — Frontend público (`nubia-web`)

## Qué es este repo

Tienda online del proyecto Nubia: catálogo, detalle de producto y carrito
de compra para clientes finales. Consume la API del backend
(`Integrador-software-Sistema-ecommerce`); no accede a la base de datos
directamente. El `README.md` de este repo describe la arquitectura general
de los tres frentes; este archivo la complementa, no la reemplaza.

## Stack: decidido — Flask + Jinja2, patrón C (híbrido)

Decisión tomada el 2026-09-16 (detalle y rationale completos en el
`CLAUDE.md` raíz de Nubia). A diferencia del admin, este frontend renderiza
contenido en el servidor:

- El proceso Flask de `nubia-web` llama a `/api/v1/public/...` **desde el
  propio servidor**, con la librería `requests`, y pasa los datos al
  contexto Jinja para renderizar home, catálogo, categorías y detalle de
  producto (SSR).
- El navegador usa `fetch` solo para interacciones que no deben recargar
  la página: agregar al carrito, cambiar cantidades, carrito lateral.
- Razón del SSR: es una vitrina pública, el contenido de producto debe ser
  indexable por buscadores y debe generar previsualizaciones correctas
  cuando se comparte un enlace de producto.
- Consecuencia: las llamadas server-to-server no cruzan el navegador y no
  requieren CORS; las llamadas de carrito por `fetch` sí salen del
  navegador del cliente.

La aplicación ya existe: `app.py` (rutas), `api.py` (único cliente HTTP de la
API), `formularios.py` (formulario → cuerpo JSON de la API) y `templates/`
con un único `base.html`. Ver la tabla de páginas en `README.md`.

### Herencia de plantillas Jinja (obligatoria)

Este frontend y `nubia-admin` deben usar herencia de plantillas
(`{% extends %}` / `{% block %}`) con un único `base.html` cada uno. Hoy
`legacy/` no tiene ningún layout compartido: cada plantilla es un HTML
completo copiado tal cual del backend.

## `legacy/`: especificación, no código que corre

`legacy/` es una copia fiel de las pantallas de la tienda tomadas de la
rama `integration` del backend. Son plantillas Jinja2 que dependen del
servidor Flask original y usan `{{ url_for(...) }}`; no se pueden abrir
como HTML aislado. Sirven como especificación visual y funcional para
reconstruir la tienda con el stack decidido. Ver el mapa completo en
`legacy/README.md`.

**Puerto, no simple copia**: hoy estas plantillas reciben datos porque el
backend consulta la base de datos directamente en la misma request
(`Producto.query...`). Al traerlas a este repo, la fuente de datos cambia:
pasa a ser una llamada `requests` contra `/api/v1/public/...` desde el
proceso Flask de `nubia-web`. Es un port, no un simple move de archivos.

## Inventario de plantillas → endpoints

| Plantilla | Pantalla | Datos que necesita | Endpoint que la alimentará |
|---|---|---|---|
| `legacy/templates/inicio.html` | Home | Productos destacados y banners para el slider | `GET /api/v1/public/productos` (ya existe; sin filtro de destacados todavía) |
| `legacy/templates/sliders/slider.html` | Carrusel incluido en el home | Listado de productos para el carrusel | `GET /api/v1/public/productos` (ya existe) |
| `legacy/templates/categorias/categoriasgenerales/categorias_generales.html` | Catálogo general por categorías | Listado de categorías y productos por categoría | No existe (categorías está en la superficie de API todavía no implementada, ver `Integrador-software-Sistema-ecommerce/CLAUDE.md`) |
| `legacy/templates/categorias/categoria-maquillaje/categoria-maquillaje.html` | Catálogo filtrado (maquillaje) | Productos filtrados por categoría | No existe (mismo pendiente que arriba) |
| `legacy/templates/vistas/descripcion_producto.html` | Detalle de producto | Ficha completa de un producto | `GET /api/v1/cliente/productos/<id_producto>` existe, pero hoy vive en la zona protegida de cliente en vez de en `public`; debería moverse a `/api/v1/public/...` para no exigir login solo para ver un producto |
| `legacy/templates/inicio_sesion.html` | Login | `usuario` (email) + `contrasena` por formulario | `POST /api/v1/auth/cliente/login` (ya existe) — ver nota de fork abajo |
| `legacy/templates/perfil.html` | Perfil del cliente | Datos del cliente autenticado | No existe en el contrato actual de 10 endpoints |
| `legacy/templates/carrito/carrito_lateral.html` | Carrito lateral (vía `fetch`) | Contenido del carrito | `GET /api/v1/cliente/carrito`, `POST /api/v1/cliente/carrito` (ya existen) |
| `legacy/templates/carrito/chekout/chekout.html` | Checkout, paso 1 | Resumen del carrito y datos de envío | `POST /api/v1/cliente/ordenes` (ya existe, cubre la creación de la orden) |
| `legacy/templates/carrito/chekout/paso-2.html` | Checkout, paso 2 (pago) | Datos de pago | No existe endpoint de pago en el contrato actual |
| `legacy/templates/carrito/chekout/boleta.html` | Confirmación / boleta | Datos de la orden ya creada | No existe endpoint de comprobante/boleta en el contrato actual |

## Pendientes conocidos

- **Fork de `inicio_sesion.html`**: hoy es una única plantilla que actúa
  como login para todo el sistema. Debe bifurcarse: la copia de este repo
  apunta a `POST /api/v1/auth/cliente/login`; la copia que vive en
  `nubia-admin` apunta a `POST /api/v1/auth/admin/login`.
- **Typo `chekout`**: la carpeta `legacy/templates/carrito/chekout/` (y su
  contraparte en `static/css/carrito/carrito-chekout.css`) está mal
  escrita (falta la "c" de "checkout"). Queda anotado para corregirlo al
  portar las plantillas; no se renombra ahora para no romper la
  correspondencia con el origen.
- El cambio de fuente de datos (`Producto.query` en el backend → `requests`
  contra `/api/v1/public/...` desde `nubia-web`) es un port, no una copia
  mecánica: cada plantilla necesita revisar qué campos expone realmente el
  endpoint correspondiente antes de reconectarla.

## Convenciones

- No hay build tooling ni runner de tests: la verificación es funcional
  (`app.test_client()`) y visual (Playwright).
- El `fetch` del navegador solo va a rutas proxy de este servidor; el JWT del
  cliente vive en la sesión de Flask y nunca llega al JavaScript.
- Los secretos y credenciales nunca se versionan: usar `.env` a partir de
  `.env.example` (ver `README.md` de este repo).

## Idioma del proyecto

Decisión del equipo (24/09/2026): todo lo que se escribe para el proyecto va en
**español neutro**, tuteando ("tú", nunca voseo):

- **Mensajes de commit**: se mantiene el prefijo de Conventional Commits en
  inglés (`feat:`, `fix:`, `docs:`, `refactor:`, `style:`, `chore:`), porque
  es un estándar, pero la descripción va en español y en modo imperativo o
  descriptivo corto. Ejemplo: `feat: agrega el registro de citas`,
  `fix: evita que el stock quede negativo en los ajustes`.
- **Títulos y descripciones de pull requests**, READMEs, `CLAUDE.md`,
  documentos de tareas (`odd/tasks/*.md`), comentarios del código y textos
  de la interfaz: en español.
- Los identificadores del código siguen la convención que ya usa el repo
  (nombres en español como `crear_producto`, `cargarProductos`).
- Los commits anteriores al 24/09/2026 están en inglés y **no se
  reescriben**: cambiarlos obligaría a reescribir la historia de ramas
  compartidas. El mensaje automático de GitHub al mergear ("Merge pull
  request #N from…") tampoco se modifica.
