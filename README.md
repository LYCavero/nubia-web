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
MySQL (aruma_db)  →  backend :5000  →  nubia-web :5001
                                    →  nubia-admin :5002
```

Los puertos 5001/5002 son una convención para fijar el puerto por defecto
de Flask (5000) en cada frontend con `flask run --port=...`.

## Patrón de renderizado: C (híbrido, con SSR para el contenido)

Decidido en `../CLAUDE.md` raíz de Nubia (2026-09-16). Este frontend
**no** habla con la API solo desde el navegador: el propio proceso Flask de
`nubia-web` llama a `/api/v1/public/...` con la librería `requests` y pasa
los datos al contexto de la plantilla Jinja para renderizar home, catálogo,
categorías y detalle de producto. Eso permite que el contenido sea
indexable por buscadores y genere previsualizaciones correctas al
compartir un producto.

El navegador solo usa `fetch` para interacciones que no deben recargar la
página: agregar al carrito, cambiar cantidades, carrito lateral.

Consecuencia: las llamadas a la API server-to-server (home, catálogo,
detalle) no cruzan el navegador y no requieren CORS. Las llamadas de
carrito por `fetch` sí salen del navegador del cliente hacia el backend.

## Qué depende de qué para arrancar

1. MySQL con el esquema `aruma_db` (lo levanta el backend).
2. El backend (`Integrador-software-Sistema-ecommerce`) corriendo en
   `:5000` y exponiendo `/api/v1/public/...`.
3. Recién entonces esta aplicación puede arrancar en `:5001`.

## Prerrequisitos

- Python 3.11
- Backend del proyecto corriendo y accesible (ver su propio README para
  levantarlo)
- Node/npm: no aplica, este frontend es Flask + Jinja2, no SPA

## Estado actual

No existe todavía ninguna aplicación Flask en este repositorio. Lo único
que hay es:

- `legacy/`: copia fiel de las plantillas HTML/CSS/JS de la tienda,
  tomadas del backend. Ver `legacy/README.md` para el mapa completo.
- `.gitignore` (Python/Flask).

No hay `app/`, `run.py`, `requirements.txt` ni `config.py`. Nada de lo que
sigue en "Puesta en marcha" se puede ejecutar hoy.

## Puesta en marcha (cuando exista la aplicación)

Los comandos siguientes describen el procedimiento previsto una vez que se
escriba la aplicación Flask sobre `legacy/`. Hoy no son ejecutables.

```powershell
# 1. Crear y activar el entorno virtual
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Instalar dependencias (requirements.txt todavía no existe)
pip install -r requirements.txt

# 3. Configurar variables de entorno
Copy-Item .env.example .env
# completar SECRET_KEY y API_BASE_URL en .env

# 4. Levantar el servidor en el puerto de convención (5001)
flask run --port=5001
```

Requiere el backend corriendo en `:5000` antes del paso 4; si no, cualquier
llamada de `requests` desde este proceso fallará.

## Variables de entorno

Ver `.env.example`. Definidas hasta ahora:

| Variable | Uso |
|---|---|
| `SECRET_KEY` | Firma las cookies de sesión de Flask |
| `API_BASE_URL` | URL base del backend, p. ej. `http://localhost:5000/api/v1` |

## Convenciones

- Los secretos y credenciales nunca se versionan: usar `.env` a partir de
  `.env.example`.
- Herencia de plantillas Jinja obligatoria (`{% extends %}` / `{% block %}`)
  con un único `base.html` cuando se reconstruyan las pantallas.
