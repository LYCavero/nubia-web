# CLAUDE.md — Tienda (`nubia-web`)

Tienda en línea de Nubia en Flask + Jinja2. Cómo funciona, sus páginas y sus pendientes están en
[`docs/`](docs/README.md). Este archivo solo tiene las reglas para trabajar en el código.

## Dónde va cada cosa

- **Convenciones y reglas de trabajo**: este archivo.
- **Cómo funciona la tienda** (páginas, endpoints que usa, sesión): `docs/`. Si un cambio agrega o
  cambia una página o una ruta, se actualiza `docs/paginas.md` en el mismo commit.
- **Planes y tareas en curso**: `odd/tasks/`.
- **Instalación y variables de entorno**: `README.md`.

## Arquitectura (obligatoria)

- **La tienda nunca accede a la base de datos.** Todo dato sale de la API del backend por
  `api.py`, que es el único cliente HTTP. Nada de `pymysql` ni SQLAlchemy en este repo.
- **El contenido se arma en el servidor.** Las páginas piden sus datos a la API con `requests`
  antes de renderizar la plantilla.
- **El navegador solo usa `fetch` contra rutas de esta tienda**, nunca directo contra la API. El
  token JWT del cliente vive en la sesión de Flask y nunca llega al JavaScript.
- Toda llamada a la API tiene tiempo máximo de espera. Si la API falla, la página muestra un
  mensaje legible, nunca un error técnico.
- `formularios.py` convierte los formularios en el cuerpo JSON que espera la API.

## Diseño (obligatorio)

Antes de crear, cambiar o revisar una pantalla, lee [`docs/diseno.md`](docs/diseno.md): fuentes
(solo Sora y Fraunces), colores (un solo magenta), variables de `static/css/tokens.css`, logo y
componentes. Ningún CSS declara un nombre de fuente ni un color de marca directamente: siempre
`var(--...)`. La guía es la misma que la de `nubia-admin`.

## Plantillas

- Herencia obligatoria: todas las páginas hacen `{% extends "base.html" %}`. No se duplica el
  encabezado, el pie ni el layout; las piezas repetidas van en `templates/partials/`.
- Ningún `url_for` puede apuntar a una ruta que no existe en esta app (rompe la página entera).
- Una imagen de producto puede venir vacía: se usa siempre el marcador de posición, nunca se arma
  la ruta a mano. Se muestra `imagen_url`, que ya viene resuelta por la API.
- Los textos visibles dicen "Nubia", nunca "Aruma".
- Cada pantalla se revisa también a 390 px de ancho (celular), sin scroll horizontal.

## `legacy/`

Copia de las pantallas originales del monolito. Es solo referencia visual y funcional: no se
modifica ni se ejecuta.

## Verificación

No hay runner de tests en este repo. Antes de un commit se revisan las rutas tocadas con
`app.test_client()` (código de estado, sin errores en la plantilla) y la pantalla con Playwright,
en escritorio y en celular, sin errores en la consola ni archivos que respondan 404. Se verifica
por comportamiento: cualquier JS que cargue una plantilla debe llamar solo a rutas que existen.

## Secretos

Nunca se versionan: van en `.env`, y toda variable nueva se agrega a `.env.example` sin su valor.

## Idioma del proyecto

Todo lo que se escribe para el proyecto va en **español neutro**, tuteando ("tú", nunca voseo):

- **Commits**: prefijo de Conventional Commits en inglés (`feat:`, `fix:`, `docs:`, `refactor:`,
  `style:`, `chore:`) y descripción en español, corta. Ejemplo: `feat: agrega el registro de citas`.
- Títulos y descripciones de pull requests, README, documentación, tareas, comentarios del código
  y textos de la interfaz: en español.
- Los identificadores siguen la convención del repo: nombres en español como `cargarProductos`.
- Los commits anteriores al 24/09/2026 están en inglés y no se reescriben.
