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

Tienda con el diseño de Abel (rama `abel-nuevo` del backend) portado a este
stack. Todas las páginas extienden `templates/base.html`.

| Página | Ruta | Datos de la API |
|---|---|---|
| Home (carrusel, virales, más vendidos, categorías, puntos) | `/` | `GET /public/productos`, `GET /public/categorias` |
| Búsqueda | `/buscar?q=&marca=` | `GET /public/productos?q=&marca=`, categorías y marcas |
| Catálogo por categoría | `/categoria/<id>?marca=` | `GET /public/productos?categoria=&marca=` |
| Detalle de producto | `/producto/<id>` | `GET /public/productos/<id>` |
| Login / registro / logout | `/login`, `/registro`, `/logout` | `POST /auth/cliente/login`, `POST /auth/cliente/registro` |
| Perfil (datos, direcciones, puntos) | `/perfil` | `GET /cliente/perfil` |
| Mis pedidos | `/mis-pedidos` | `GET /cliente/ordenes` |
| Checkout paso 1 (carrito) y paso 2 (datos, entrega, pago simulado) | `/checkout`, `/checkout/pago` | `GET /cliente/carrito`, `GET /cliente/perfil` |
| Boleta | `/checkout/boleta/<id>` | `GET /cliente/ordenes/<id>` |
| Magenta Points | `/puntos` | `GET /cliente/perfil` (si hay sesión) |
| Libro de reclamaciones | `/libro-reclamaciones` | `POST /public/reclamaciones`; PDF por `/libro-reclamaciones/<codigo>/pdf` → `GET /public/reclamaciones/<codigo>/pdf` |

Notas:

- El pago es simulado: no hay pasarela y los datos de tarjeta no salen del
  navegador. El total lo calcula la API (subtotal + 18 % de IGV); el envío
  (gratis desde S/ 150, si no S/ 10) solo se informa.
- Si la API no responde, cada página muestra un mensaje legible con estado
  503; si la sesión vence (401), se cierra y se pide iniciar sesión.
- Fase 2 pendiente: chat con IA y probador virtual. Sus puntos de entrada
  están ocultos (comentarios en `base.html` e `inicio.html`).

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
