# Nubia — Documentación de la tienda

`nubia-web` es la tienda en línea que ve el cliente: catálogo, búsqueda, carrito, compra, cuenta,
puntos y libro de reclamaciones. No tiene base de datos propia: todo lo pide a la API del backend
(`Integrador-software-Sistema-ecommerce`, ver su carpeta `docs/`).

## Cómo obtiene los datos

| Qué | Quién llama a la API | Por qué |
|---|---|---|
| Páginas (home, catálogo, detalle, perfil, boleta…) | El servidor Flask de la tienda, con `requests`, antes de armar el HTML | Para que buscadores y redes sociales vean el contenido de los productos |
| Carrito, sugerencias del buscador, confirmar pedido | El navegador, con `fetch`, pero contra rutas de **esta** tienda que reenvían a la API | Para no recargar la página y sin exponer el token |

## Sesión del cliente

1. El cliente inicia sesión en `/login`. La tienda llama a `POST /api/v1/auth/cliente/login` y
   guarda el token JWT en la sesión de Flask (cookie firmada con `SECRET_KEY`, `HttpOnly`,
   `SameSite=Lax`).
2. El JavaScript nunca ve el token. Cuando el navegador necesita algo del carrito, llama a una ruta
   de la tienda (`/carrito/...`) y es el servidor el que agrega el token y llama a la API.
3. Si la API responde 401 o 422 (token vencido o inválido), la tienda borra la sesión y manda al
   login.
4. Cada llamada a la API espera como máximo 5 segundos. Si la API no responde, la página muestra
   un mensaje legible con estado 503.

## Capturas

Cada página tiene su captura en `docs/assets/paginas/NN-descripcion.png`, numerada en el orden
en que la recorre un usuario y referenciada desde [paginas.md](paginas.md) ("Cómo se ve"). Sirven para saber
cómo se ve hoy sin levantar los servidores y como referencia de diseño junto a [diseno.md](diseno.md).

- Las genera `pruebas/recorridos/test_capturas_docs.py` con los mismos servidores y datos de los
  recorridos: `$env:NUBIA_CAPTURAS="1"` y `pytest pruebas -k capturas` (comando completo en el
  paso 4 de `.claude/commands/nubia-doc-commit.md`).
- Toda captura nueva se referencia desde un documento en el mismo commit; una imagen sin
  referencia no se sube.
- Si un cambio modifica lo que se ve, la captura se regenera en el mismo PR.

## Índice

| Documento | Contenido |
|---|---|
| [paginas.md](paginas.md) | Cada página, su ruta y los endpoints que usa |
| [diseno.md](diseno.md) | Fuentes, colores, logo y componentes (igual para la tienda y el admin) |
| [recorridos.md](recorridos.md) | Recorridos de cliente que se prueban con Playwright (`pruebas/`) |
| [pendientes.md](pendientes.md) | Lo que falta implementar o corregir |
| [commits-documentados.md](commits-documentados.md) | Ramas cuya documentación ya se revisó con `/nubia-doc-commit` |

Instalación y variables de entorno: [README del repositorio](../README.md). Convenciones de código:
[CLAUDE.md](../CLAUDE.md). Planes de trabajo: `odd/tasks/`.
