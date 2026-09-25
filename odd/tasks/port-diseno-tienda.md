# Port del diseño de la tienda a nubia-web

## Objetivo

Reemplazar la home mínima de `nubia-web` (29 líneas) por el diseño real de la
tienda, que hoy vive en `legacy/templates/inicio.html` (581 líneas) y es lo que
se ve desplegado en `abelmen.pythonanywhere.com`.

## Problema

La aplicación de `nubia-web` se creó con un alcance deliberadamente mínimo: dos
rutas y un layout esqueleto, suficiente para demostrar que la cadena
`MySQL → backend → requests → Jinja` funciona. Esa demostración ya está hecha y
verificada. Lo que falta es el diseño.

## Por qué

El frente público es una vitrina. La home mínima prueba la arquitectura pero no
sirve para mostrar el proyecto ni para evaluarlo.

## Restricciones

- **Patrón C**: las llamadas a la API se hacen desde el servidor Flask con
  `requests`. El navegador no llama a la API para el contenido de producto.
- **Herencia de plantillas obligatoria**: un único `base.html`. Está prohibido
  duplicar layout entre plantillas.
- `legacy/` es especificación, no se modifica.
- Idioma de artefactos: español neutro.

## Contrato de datos: lo que la plantilla pide vs lo que existe

Verificado el 2026-09-22 contra `SHOW COLUMNS FROM productos` y contra las
respuestas reales de la API, **después** de extender la zona pública del
backend (ver "Trabajo previo" abajo).

| Campo que usa `sliders/slider.html` | Columna en la DB | Lo devuelve la API |
|---|---|---|
| `p.id` | `id_producto` | sí (como `id`) |
| `p.nombre` | `nombre` | sí |
| `p.precio` | `precio_venta` | sí (como `precio`) |
| `p.imagen` | `imagen` | **sí** (puede ser `null`) |
| `p.marca` | `id_marca` (FK a `marcas`) | **sí** (el nombre, no el id) |
| `p.etiqueta` | **no existe** | no |
| `p.precio_anterior` | **no existe** | no |

### Trabajo previo ya ejecutado: extensión de la API pública

Hecho el 2026-09-22 en `Integrador-software-Sistema-ecommerce`, rama
`integration`, archivo `app/api/public/rutas.py`. Antes de este cambio, la API
no exponía `imagen` ni `marca`, y los dos endpoints públicos usaban nombres
distintos para los mismos campos.

Contrato público vigente, unificado en `serializar_producto()`:

```
GET /api/v1/public/productos    → id, sku, nombre, marca, precio, stock, imagen
GET /api/v1/public/productos/1  → los mismos + descripcion
```

Los nombres del contrato son deliberadamente distintos de los de las columnas
(`precio` en vez de `precio_venta`, `stock` en vez de `stock_actual`): un
consumidor no debería enterarse de cómo se llaman las columnas, y renombrar una
columna no debería romper a los frontends. El listado usa `joinedload` para
traer las marcas en la misma consulta y evitar el problema N+1; verificado: 1
consulta con `joinedload`, 1 + una por producto sin él.

### Consecuencia que queda

`imagen` puede venir en `null` porque la columna es opcional y el producto
semilla no tiene valor. Las plantillas deben resolver eso con un placeholder,
nunca concatenando el valor en una ruta. Los bloques de `etiqueta` y
`precio_anterior` no se renderizan: esos campos no existen en el modelo y la
plantilla original ya los envuelve en `{% if %}`.

## Referencias muertas a resolver

`legacy/templates/inicio.html` fue escrita para el monolito y referencia cosas
que en `nubia-web` no existen:

- `url_for('main.login')`, `url_for('main.logout')`, `url_for('main.perfil')`,
  `url_for('main.detalle_producto')` — endpoints del blueprint `main` del
  backend. Cada uno lanza `BuildError` al renderizar si no se remapea.
- `session.get('usuario_id')` y `session.get('nombre_usuario')` — autenticación
  por sesión de servidor. `nubia-web` no tiene autenticación todavía.
- `{% include 'carrito/carrito_lateral.html' %}` y
  `{% include 'categorias/categoriasgenerales/categorias_generales.html' %}` —
  plantillas adicionales con sus propias dependencias de datos.

## Alcance autorizado

Home y detalle de producto con el diseño real. **Fuera de alcance**: carrito,
checkout, login, perfil y el CRUD de categorías.

## Tareas

- [x] **T1** — Portar el layout a `base.html`: barra de anuncio, encabezado con
      buscador, navegación, pie de página. Remapear o neutralizar cada
      `url_for` muerto. Resolver el estado de sesión sin autenticación.
      `base.html`, 155 líneas. Todos los `url_for` apuntan solo a `inicio`,
      `producto` y `static`. El encabezado renderiza siempre el estado "no
      logueado", sin depender de `session`.
- [x] **T2** — Extraer `partials/_tarjeta_producto.html` desde la tarjeta del
      slider, adaptada al contrato real de la API, con fallback de imagen.
      42 líneas. Los bloques de `etiqueta` y `precio_anterior` se eliminaron:
      esos campos no existen en el modelo.
- [x] **T3** — Portar el cuerpo de la home a `inicio.html`: hero, secciones y
      la rejilla de productos usando el partial de T2. 438 líneas.
- [x] **T4** — Adaptar `producto.html` al diseño de
      `legacy/templates/vistas/descripcion_producto.html`. 131 líneas. Mapeado
      al contrato unificado (`producto.id`, `producto.precio`,
      `producto.marca`, `producto.descripcion`), no a los nombres de columna:
      el backend ya unificó ambos endpoints. Se quitó la miga de pan con la
      categoría falsa hardcodeada, que no tiene datos reales que la respalden.
- [x] **T5** — Mover `consultar_api()` de `app.py` a `api.py`. 85 líneas, misma
      firma y mismo manejo de errores. `app.py` bajó a 48 líneas, solo rutas.
- [x] **T6** — Verificado que no queden referencias a estáticos inexistentes.

## Verificación registrada (2026-09-22)

Con el backend vivo en `:5050`, usando `app.test_client()`:

```
/              HTTP 200  bytes= 23521  producto=True  marca=True  traceback=False
/producto/1    HTTP 200  bytes= 10292  producto=True  marca=True  traceback=False
/producto/999  HTTP 404  bytes=  6261  producto=False traceback=False
```

Con `API_BASE_URL` apuntando a un puerto muerto: `/` y `/producto/1` responden
**503** con mensaje legible y sin stack trace.

Ninguna plantilla referencia `main.`, `session.`, `carrito_lateral` ni
`categorias_generales`. Ambas plantillas de página extienden `base.html`.

## Criterios de aceptación

- `GET /` responde 200 y el HTML renderizado contiene el nombre de un producto
  real traído de la API.
- `GET /producto/1` responde 200; `GET /producto/999` responde 404.
- Con el backend apagado, ambas rutas responden 503 con mensaje legible, sin
  stack trace.
- Ningún `url_for` lanza `BuildError` en ninguna ruta.
- Ninguna plantilla duplica el layout: todas extienden `base.html`.
- Ninguna petición devuelve 404 por un archivo estático faltante.

## Checks aplicables

TDD está **desactivado** en este proyecto (regla de máquina: los tests se
escriben solo a pedido explícito). Los checks son funcionales:

```sh
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5001/
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5001/producto/1
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5001/producto/999
curl -s http://127.0.0.1:5001/ | grep -o "Crema Facial Hidratante"
```

## Estado

Documento creado el 2026-09-22. Ninguna tarea ejecutada todavía.

## Paso siguiente

T1.

## Deuda que este trabajo deja abierta (no bloquea)

1. ~~La API pública no expone `imagen` ni `marca`~~ — **resuelto** el
   2026-09-22 en `app/api/public/rutas.py` del backend.
2. ~~Los dos endpoints públicos usan nombres distintos para el mismo
   recurso~~ — **resuelto** en el mismo cambio: ambos serializan con
   `serializar_producto()`.
3. El producto semilla tiene `imagen` en `NULL`, así que el catálogo se ve con
   placeholder. Es un problema de datos, no de código: se resuelve cargando
   imágenes de producto, no tocando las plantillas.
4. Los cambios en el backend están **sin comitear** en la rama `integration`, y
   ese repositorio es de un compañero (`abelmendozaanthony`). Falta decidir si
   se comitean ahí o se le consultan primero.
5. ~~`static/js/main.js` llama a tres rutas que no existen en `nubia-web`~~ —
   **resuelto** el 2026-09-22. Ver "T7" abajo.

## T7 — Eliminación de los `fetch` muertos (2026-09-22)

- [x] El carrusel "Los más virales" dejó de pedir `/api/productos` al
      navegador. `inicio.html` embebe los productos que la vista ya recibió
      por SSR en un bloque `<script type="application/json"
      id="datos-productos">{{ productos|tojson }}</script>`, y
      `cargarProductos()` lo lee de ahí. Conserva el `try/catch`: si el bloque
      falta o el JSON es inválido, el carrusel degrada con su mensaje de error
      en vez de romper la página.
- [x] `crearTarjeta()` adaptada al contrato real de la API: usa `producto.precio`
      (antes `precio_actual`) y `producto.id` (antes `id_producto`). Ese
      segundo desajuste era un bug latente: el enlace de detalle apuntaba a
      `/producto/undefined`.
- [x] Corregido el mismo bug de imagen nula que tumba el home del monolito.
      Antes: `` `/static/img/productos/${producto.imagen}` `` sin guarda, que
      con `null` produce `/static/img/productos/null`. Ahora usa un ternario
      con el mismo `placeholder-producto.svg` que las plantillas.
- [x] Quitados `fetch('/api/carrito/obtener')` y `fetch('/api/carrito/agregar')`
      junto con todo el código que solo existía para servirlos: las secciones
      de sincronización, variables globales y apertura/cierre del carrito
      lateral, que manipulaban `#carritoLateral` y `#overlay` — elementos que
      ninguna plantilla define. `main.js` pasó de 401 a 222 líneas.

El botón `#btnAbrirCarrito` de `base.html` queda como elemento visual sin
comportamiento, con su comentario de fuera-de-alcance. Es deliberado.

### Corrección posterior: la verificación de T7 fue incompleta

La verificación original buscó `fetch(` **solo en `main.js`**, y dio limpio.
Pero `templates/inicio.html:440` también carga `static/js/slider-productos.js`,
que tenía `fetch("/api/carrito/agregar")` en su línea 100. El usuario lo vio en
la pestaña Network: `POST http://localhost:5001/api/carrito/agregar` → **404**,
con el toast "Error de conexión al agregar el producto" en cada click.

Resuelto: el botón "Agregar al carrito" ya no llama a la red. Muestra "El
carrito estará disponible próximamente", que es lo que realmente pasa. No se
simula un éxito que no ocurre ni se deja un error de red que confunde.

**Lección**: verificar por comportamiento, no por archivo. La pregunta correcta
no es "¿`main.js` tiene `fetch`?" sino "¿algún JS que las plantillas carguen
tiene `fetch`?".

### Archivos JS huérfanos en `static/js/`

Verificado: solo `main.js` y `slider-productos.js` son cargados por alguna
plantilla. Estos cinco no los carga nadie, y tienen llamadas muertas a rutas
del monolito:

```
static/js/carrito/carrito.js
static/js/carrito/paso2.js
static/js/carrito/exito.js
static/js/categorias/maquillaje.js
static/js/categorias/categoriasgenerales.js
```

Los cinco tienen copia **byte a byte idéntica** en `legacy/static/js/`, así que
borrarlos de `static/` no pierde nada: la referencia queda preservada donde
corresponde. No causan errores hoy porque nadie los carga, pero son código
muerto dentro de la carpeta de la aplicación que sí corre. Pendiente de
decisión del usuario.

### Verificación de T7

```
rg "fetch\(" static/js/main.js        → sin coincidencias
/              HTTP 200   bloque JSON con 1 producto real embebido
/producto/1    HTTP 200
/producto/999  HTTP 404
```

Ninguna función eliminada quedó referenciada desde las plantillas.
