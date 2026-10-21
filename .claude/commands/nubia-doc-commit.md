# Documentación al día — tienda

Revisa los commits de una rama y deja `docs/` al día con lo que cambió en el código, incluidas
las capturas. Se corre antes de abrir un PR (ver "Antes de abrir un PR" en `CLAUDE.md`).

## Parámetros

- **Rango:** $ARGUMENTS (opcional). Hash, rango (`abc123..def456`) o rama. Sin argumento:
  `main..HEAD`, es decir, los commits propios de la rama actual.

## Instrucciones

1. **Ver qué commits ya están documentados.** Leer `docs/commits-documentados.md` y separar los
   commits del rango que ya figuran ahí. Si todos figuran, avisar y terminar. Si algunos sí,
   decir cuáles y seguir solo con los demás.

2. **Leer los cambios.**
   ```bash
   git log --oneline <rango>
   git diff --stat <rango>
   git diff <rango> -- app.py api.py formularios.py templates static .env.example requirements.txt
   ```

3. **Clasificar cada cambio con esta tabla.** Si ningún archivo del rango aparece en la columna
   de la izquierda, informar "Estos commits no cambian nada documentado" y terminar.

   | Cambio en el código | Documento afectado |
   |---|---|
   | Página o ruta nueva o modificada en `app.py` | `docs/paginas.md` (tabla "Páginas" o "Rutas que llama el navegador") |
   | Llamada nueva o distinta a la API en `api.py` | `docs/paginas.md` (columna "Endpoints") |
   | Regla de la compra, del carrito o de un formulario (`formularios.py`) | `docs/paginas.md` ("Reglas de la compra") |
   | Cómo se comporta una pantalla (botones, mensajes, pasos) | `docs/recorridos.md` y su recorrido en `pruebas/` |
   | Cambio visible en una plantilla o en el CSS de una página | Captura nueva en `docs/assets/paginas/` (ver "Capturas" en `docs/README.md`) |
   | `static/css/tokens.css`, `componentes.css` o un partial reutilizable | `docs/diseno.md` y la misma edición en `nubia-admin/docs/diseno.md` |
   | Sesión, token o manejo de errores de la API | `docs/README.md` ("Sesión del cliente") |
   | Variable nueva en `.env.example` | `README.md` (variables de entorno) |
   | Arreglo de algo listado en pendientes, o hallazgo nuevo sin arreglar | `docs/pendientes.md` |
   | Nueva convención de trabajo | `CLAUDE.md` |

   Un mismo commit puede tocar varios documentos.

4. **Si cambió algo visible, regenerar las capturas** y revisar el diff de imágenes:
   ```powershell
   $env:NUBIA_CAPTURAS="1"; $env:NUBIA_PANTALLA="escritorio"; .\.venv\Scripts\python.exe -m pytest pruebas -k capturas; Remove-Item Env:NUBIA_CAPTURAS, Env:NUBIA_PANTALLA
   ```
   Si la página es nueva, agregarla primero a `pruebas/recorridos/test_capturas_docs.py` y
   referenciar su imagen desde `docs/paginas.md`.

5. **Si el cambio depende de un endpoint nuevo del backend**, verificar que figure en
   `Integrador-software-Sistema-ecommerce/docs/api.md` y avisarlo en el reporte si falta.

6. **Leer cada documento afectado** y ubicar la sección exacta que cambia.

7. **Presentar el reporte y esperar confirmación** antes de editar:

   ```markdown
   ## Documentación — `<rango>`

   ### Cambios de código relevantes
   - `archivo` — qué cambió

   ### Documentación a actualizar
   1. `docs/paginas.md` — fila "<página>": qué cambia
   2. `docs/assets/paginas/NN-<pagina>.png` — captura nueva
   3. ...

   ### Otros repos
   - `nubia-admin/docs/diseno.md` o `docs/api.md` del backend — qué revisar (o "ninguno")

   ¿Procedo con los cambios?
   ```

8. **Con la confirmación, editar** cada documento. Los documentos describen cómo funciona la
   tienda hoy, en español neutro y sin fechas del tipo "el día X se cambió": la historia está
   en git.

9. **Registrar los commits** en `docs/commits-documentados.md`, una fila por rama o grupo:
   `| AAAA-MM-DD | hashes cortos (rama) | resumen del cambio | documentos actualizados |`.
   Si el rango no requirió cambios, no se registra.

10. **Commitear la documentación como último commit propio de la rama**
    (`docs: actualiza la documentación de <tema>`), antes de integrar la base.

## Ejemplos

```
/nubia-doc-commit
/nubia-doc-commit HEAD~3..HEAD
/nubia-doc-commit abc1234
```
