# Nubia — Frontend Público (`nubia-web`)

Tienda online del proyecto Nubia: catálogo, detalle de producto y carrito de
compra para clientes finales. Consume la API del backend; no accede a la
base de datos directamente.

## Relación con los otros repos

Nubia se compone de tres repositorios independientes, sin repo raíz que los
una:

| Repositorio | Rol | Remoto |
|---|---|---|
| `Integrador-software-Sistema-ecommerce` | Backend: API JSON + MySQL. Única pieza que habla con la base de datos. | `git@github-personal:abelmendozaanthony/Integrador-software-Sistema-ecommerce.git` |
| `nubia-web` | Este repo. Frontend público: catálogo y compra. | `git@github-personal:LYCavero/nubia-web.git` (privado) |
| `nubia-admin` | Frontend admin: panel interno. | `git@github-personal:LYCavero/nubia-admin.git` (privado) |

Orden de arranque (nada funciona sin la capa anterior):

```
MySQL (aruma_db)  →  backend :5050  →  nubia-web :5001
                                    →  nubia-admin :5002
```

Los puertos 5001/5002 son una convención para fijar el puerto por defecto
de Flask (5000) en cada frontend con `flask run --port=...`.

## Patrón de renderizado: C (híbrido, con SSR para el contenido)

Decidido en `../CLAUDE.md` raíz de Nubia (2026-09-16). El propio proceso
Flask de `nubia-web` llama a la API con la librería `requests` (todo pasa
por `api.py`, con tiempo de espera) y entrega las páginas ya renderizadas:
home, búsqueda, categorías, detalle, checkout, boleta, perfil y pedidos.

El navegador usa `fetch` solo contra rutas de este mismo servidor, que
actúan como proxy y agregan el JWT del cliente guardado en la sesión de
Flask (cookie firmada, `HttpOnly`, `SameSite=Lax`). El token nunca llega al
JavaScript y no hace falta CORS.

| `fetch` del navegador | Ruta de nubia-web | Endpoint de la API |
|---|---|---|
| Autocompletado del buscador | `GET /buscar/sugerencias?q=` | `GET /public/productos?q=` |
| Carrito lateral | `GET /carrito/datos` | `GET /cliente/carrito` (+ `GET /public/productos` para las imágenes) |
| Agregar al carrito | `POST /carrito/items` | `POST /cliente/carrito` |
| Cambiar cantidad | `PUT /carrito/items/<id>` | `PUT /cliente/carrito/items/<id>` |
| Quitar del carrito | `DELETE /carrito/items/<id>` | `DELETE /cliente/carrito/items/<id>` |
| Confirmar pedido | `POST /checkout/confirmar` | `POST /cliente/ordenes` |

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

Tienda con el diseño de Abel portado a este stack. La lista de páginas, las rutas y los
endpoints que usa cada una están en [`docs/paginas.md`](docs/paginas.md); lo que falta, en
[`docs/pendientes.md`](docs/pendientes.md).

## Puesta en marcha

Guía paso a paso completa (MySQL, backend, los tres `.env`) en
`../docs/Guia de instalacion - Nubia.md`. Resumen para quien ya tiene el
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
| `SECRET_KEY` | Firma la cookie de sesión de Flask, donde se guarda el JWT del cliente. Obligatoria fuera de desarrollo |
| `API_BASE_URL` | URL base del backend, p. ej. `http://localhost:5050/api/v1` |

## Convenciones

- Los secretos y credenciales nunca se versionan: usar `.env` a partir de
  `.env.example`.
- Herencia de plantillas Jinja obligatoria (`{% extends %}` / `{% block %}`)
  con un único `base.html`.
- `nubia-web` nunca accede a MySQL: todo dato pasa por la API.
