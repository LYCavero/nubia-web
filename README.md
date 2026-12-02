# Nubia — Frontend Público (`nubia-web`)

Tienda online del proyecto Nubia: catálogo, detalle de producto y carrito de
compra para clientes finales. Consume la API del backend; no accede a la
base de datos directamente.

## Relación con los otros repos

Nubia se compone de tres repositorios independientes, sin repo raíz que los
una:

| Repositorio | Rol | Remoto |
|---|---|---|
| `Integrador-software-Sistema-ecommerce` | Backend: API JSON + MySQL. Única pieza que habla con la base de datos. | `https://github.com/abelmendozaanthony/Integrador-software-Sistema-ecommerce.git` |
| `nubia-web` | Este repo. Frontend público: catálogo y compra. | `https://github.com/LYCavero/nubia-web.git` (privado) |
| `nubia-admin` | Frontend admin: panel interno. | `https://github.com/LYCavero/nubia-admin.git` (privado) |

Orden de arranque (nada funciona sin la capa anterior):

```
MySQL (aruma_db)  →  backend :5050  →  nubia-web :5001
                                    →  nubia-admin :5002
```

Los puertos 5001/5002 son una convención para fijar el puerto por defecto
de Flask (5000) en cada frontend con `flask run --port=...`.

## Patrón de renderizado: C (híbrido, con SSR para el contenido)

Decidido en `../CLAUDE.md` raíz de Nubia (2026-09-16). Este frontend
**no** habla con la API solo desde el navegador: el propio proceso Flask de
`nubia-web` llama a `/api/v1/public/...` con la librería `requests` y pasa
los datos al contexto de la plantilla Jinja. Eso permite que el contenido
sea indexable por buscadores y genere previsualizaciones correctas al
compartir un producto. Hoy esto cubre el home y el detalle de producto (ver
"Estado actual" abajo); catálogo por categorías queda para cuando el
backend exponga ese endpoint.

El patrón reserva el `fetch` del navegador para interacciones que no deben
recargar la página (agregar al carrito, cambiar cantidades, carrito
lateral), pero esas llamadas no existen todavía: el carrito está fuera de
alcance por ahora (ver "Estado actual").

Consecuencia: las llamadas a la API server-to-server (home, detalle) no
cruzan el navegador y no requieren CORS.

## Qué depende de qué para arrancar

1. MySQL con el esquema `aruma_db` (lo levanta el backend).
2. El backend (`Integrador-software-Sistema-ecommerce`) corriendo en
   `:5050` y exponiendo `/api/v1/public/...`.
3. Recién entonces esta aplicación puede arrancar en `:5001`.

## Prerrequisitos

- Python 3.11
- Backend del proyecto corriendo y accesible (ver su propio README para
  levantarlo)
- Node/npm: no aplica, este frontend es Flask + Jinja2, no SPA

## Estado actual

Ya existe una aplicación Flask funcional (`app.py`, `api.py`), con dos
páginas:

| Página | Ruta | Qué hace |
|---|---|---|
| Home | `/` | Lista el catálogo, con datos traídos server-side de `GET /api/v1/public/productos` |
| Detalle de producto | `/producto/<id_producto>` | Ficha de un producto, con datos de `GET /api/v1/public/productos/<id_producto>` |

`api.py` centraliza las llamadas a la API (`requests`, con manejo de
errores de conexión y de respuesta) para que las vistas de `app.py` nunca
llamen a `requests` directamente. El diseño de ambas pantallas viene de
las vistas originales de Abel: `templates/` y `static/` son un port de
`legacy/` (ver `legacy/README.md`) a este stack, con la fuente de datos
cambiada de una consulta directa a la base de datos por una llamada a la
API pública.

El botón "Agregar al carrito" está **deshabilitado a propósito**: el
carrito queda fuera del alcance de este frontend por ahora (no hay rutas
ni estado de servidor para sostenerlo), así que el botón se conserva por
diseño pero solo muestra un aviso ("El carrito estará disponible
próximamente") en vez de simular una acción que no existe. Ver
`static/js/slider-productos.js`.

## Puesta en marcha

Guía paso a paso completa (MySQL, backend, los tres `.env`) en
`../docs/Guia de instalacion - Nubia.html` (la misma guía viene dentro del ZIP `../docs/Nubia - Proyecto para instalar.zip`). Resumen para quien ya tiene el
backend corriendo:

```powershell
# 1. Crear y activar el entorno virtual
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Instalar dependencias
pip install -r requirements.txt

# 3. Configurar variables de entorno
Copy-Item .env.example .env
# completar SECRET_KEY y API_BASE_URL en .env

# 4. Levantar el servidor en el puerto de convención (5001)
flask run --port=5001
```

Requiere el backend corriendo en `:5050` antes del paso 4; si no, cualquier
llamada de `requests` desde este proceso fallará y la página se sirve con
un mensaje de error en vez del catálogo.

## Variables de entorno

Ver `.env.example`. Definidas hasta ahora:

| Variable | Uso |
|---|---|
| `SECRET_KEY` | Firma las cookies de sesión de Flask |
| `API_BASE_URL` | URL base del backend, p. ej. `http://localhost:5050/api/v1` |

## Convenciones

- Los secretos y credenciales nunca se versionan: usar `.env` a partir de
  `.env.example`.
- Herencia de plantillas Jinja obligatoria (`{% extends %}` / `{% block %}`)
  con un único `base.html` cuando se reconstruyan las pantallas.
