# Pendientes de la tienda

Revisado el 21/10/2026.

## Funciones

- **Fase 2**: chat con IA y probador virtual, que Abel armó en la rama `abel-nuevo` del backend.
  Sus puntos de entrada están ocultos en `base.html` e `inicio.html` con un comentario. Necesitan
  endpoints nuevos en la API y claves propias (la clave de Gemini de esa rama está expuesta y no se
  reutiliza).
- Citas con especialistas (Sprint 4).
- Sucursales (HU18): falta el endpoint en la API y la página.
- Carrusel administrable: hoy las imágenes del carrusel son fijas.
- Pago con pasarela real y envío sumado al total.

## Correcciones

- El libro de reclamaciones de Abel pedía datos que la API no guarda por separado (fecha del
  incidente, canal, apoderado). Hoy van dentro del texto del detalle. Tampoco se pueden adjuntar
  archivos.
- Las imágenes de las categorías del inicio se asignan en orden, no según la categoría.
- Quedan clases CSS y nombres de imagen con "aruma" (no se ven en pantalla) y la palabra
  `chekout` en clases de las plantillas del checkout.
- `static/css/tienda.css` ya no lo carga ninguna página: se puede borrar.
