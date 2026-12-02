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

## Pruebas de recorridos

Recorridos de cliente con Playwright para Python: presionan botones, escriben en el buscador,
abren el carrito, compran, etc., y guardan una captura de cada paso. Qué hace cada recorrido, en
lenguaje de cliente, está en [`docs/recorridos.md`](docs/recorridos.md); el código, en `pruebas/`.

No usan la base de desarrollo ni el backend de `:5050`: cada corrida aplica las migraciones,
vacía y vuelve a sembrar `aruma_db_test` (`flask seed`), y levanta su propio backend en `:5070`
y la tienda en `:5071`. Requiere el repositorio del backend al lado de este, con su `.venv` y su
`.env` (usuario de MySQL con permisos sobre `aruma_db_test`).

Instalación, una sola vez:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m playwright install chromium
```

Modo rápido (sin ventana, sin pausas; todos los recorridos en escritorio y celular):

```powershell
.\.venv\Scripts\python.exe -m pytest pruebas
```

Modo demostración (navegador visible, despacio, tecleo letra por letra y video):

```powershell
$env:NUBIA_MODO="demo"; .\.venv\Scripts\python.exe -m pytest pruebas -k "r1_ or r6_" ; Remove-Item Env:NUBIA_MODO
```

Opciones: `-k r7_` corre un solo recorrido (con el guion bajo, `r1_` no incluye a `r10`); `$env:NUBIA_PANTALLA="escritorio"` (o `"celular"`)
limita la pantalla; `$env:NUBIA_VIDEO="1"` graba video también en modo rápido.

Cada corrida deja su carpeta en `pruebas/resultados/<AAAAMMDD-HHMM>/` (ignorada por git):
`reporte.html` con cada recorrido, sus pasos y capturas, el video y si pasó o falló; además
`capturas/`, `videos/`, `descargas/` y los logs de los servidores en `servidores/`.

Para mirar la tienda a mano con los mismos datos de prueba:
`.\.venv\Scripts\python.exe pruebas\preparar_entorno.py` deja el backend y la tienda corriendo
hasta Ctrl+C. Con esos servidores arriba, `$env:NUBIA_USAR_SERVIDORES="1"` hace que los
recorridos los usen en vez de levantar los suyos (sin volver a sembrar la base).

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
