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

### Componentes nuevos

Antes de crear un componente (un tipo de botón, tarjeta, barra, aviso, panel, etc.):

1. **Busca si ya existe** en `docs/diseno.md` (sección 6) o en `templates/partials/`. Si existe,
   úsalo; no hagas una variante parecida.
2. **Si no existe, defínelo primero en la guía**: agrega su descripción a la sección 6 de
   `docs/diseno.md` (tamaños, colores, bordes y estados usando las variables) y copia el mismo
   cambio a `nubia-admin/docs/diseno.md`, para que las dos webs lo compartan.
3. **Después impleméntalo** solo con las variables de `static/css/tokens.css`. Si se repite en más
   de una página, va como partial en `templates/partials/`.
4. Si necesitas un valor que no está en las variables (un color, un radio, una sombra), agrégalo
   primero a `tokens.css` y a la sección 1 de la guía; no lo escribas suelto en el CSS.

Lo mismo vale al integrar pantallas hechas fuera de este repositorio: pasan por la revisión de la
sección 9 de la guía antes de entrar.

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

Los **recorridos de cliente** (`pruebas/`, descritos en `docs/recorridos.md`) prueban la tienda
como la usaría una persona: escribir en el buscador, presionar botones, usar el carrito, comprar,
en escritorio y en celular. Corren contra la base de prueba (`aruma_db_test`), nunca contra la de
desarrollo. Los comandos están en el `README.md`.

- Antes de un commit que toque páginas, plantillas, CSS o JS, corre los recorridos en modo rápido.
  Si cambias cómo se comporta una pantalla, **primero** actualiza su caso de uso en
  `docs/recorridos.md` y después el código del recorrido.
- Los recorridos buscan los elementos por su texto o su función (`pruebas/paginas/`), no por
  clases CSS: si cambias el nombre visible de un botón o campo, corrígelo en ese archivo.
- Para **ver** cómo se comporta una pantalla (animaciones, sugerencias, carrito), usa el modo
  demostración, que va más lento, con la ventana visible y graba video.
- Se verifica por comportamiento: cualquier JS que cargue una plantilla debe llamar solo a rutas
  que existen, sin errores en la consola ni archivos que respondan 404.

## Antes de abrir un PR

1. Corre `/nubia-doc-commit` (`.claude/commands/nubia-doc-commit.md`) sobre los commits de la
   rama. Deja `docs/` al día y registra la rama en `docs/commits-documentados.md`. Esa
   actualización va como último commit propio de la rama.
2. Corre los recorridos en modo rápido y, si cambió algo visible, regenera las capturas (paso 4 del comando).
3. Publica la rama e integra la base con un merge explícito, nunca con rebase:

   ```bash
   git push -u origin <rama>
   git pull --no-ff origin main
   git push
   ```

   Publicar primero deja el merge como commit propio en el PR: muestra que la rama se puso al
   día con `main`. Si hay conflictos, se resuelven, se commitea el merge y se vuelve a publicar.
4. Abre el PR hacia `main` con un título en Conventional Commits y la descripción en español:
   qué cambia, cómo se probó y capturas si cambió algo visible. El merge lo decide el equipo.

## Secretos

Nunca se versionan: van en `.env`, y toda variable nueva se agrega a `.env.example` sin su valor.

## Idioma del proyecto

Todo lo que se escribe para el proyecto va en **español neutro**, tuteando ("tú", nunca voseo):

- **Commits**: prefijo de Conventional Commits en inglés (`feat:`, `fix:`, `docs:`, `refactor:`,
  `style:`, `chore:`) y descripción en español, corta. Ejemplo: `feat: agrega el registro de citas`.
- Títulos y descripciones de pull requests, README, documentación, tareas, comentarios del código
  y textos de la interfaz: en español.
- Los identificadores siguen la convención del repo: nombres en español como `cargarProductos`.
- Los commits antiguos que están en inglés no se reescriben.
