# Recorridos de la tienda

Un recorrido es lo que hace una clienta en la tienda, contado paso a paso, con lo que debe ver
después de cada paso. Este archivo es la fuente: el código de `pruebas/recorridos/` repite estos
mismos pasos con Playwright, presionando botones y escribiendo como lo haría una persona, y guarda
una captura de cada paso.

Cada recorrido corre en escritorio (1440 px) y en celular (390 px), salvo que diga lo contrario.
En todos, además de lo que se indica, la página no debe mostrar errores en la consola ni pedir
archivos que respondan 4xx o 5xx, y a 390 px no debe tener scroll horizontal.

Los datos salen de la base de prueba sembrada con `flask seed`: la categoría **Cuidado Capilar**,
la marca **L'Oreal** y el producto **Crema Facial Hidratante** (S/ 55.00, SKU `SKU-002`). Cada
recorrido que necesita sesión crea su propia clienta nueva desde el formulario de registro.

## R1. Buscar un producto

1. Entro al inicio. → Veo el buscador "Buscar producto".
2. Escribo "crema", letra por letra. → Aparecen sugerencias con "Crema Facial Hidratante", su marca
   y su precio, y la opción "Ver todos los resultados de "crema"".
3. Elijo la sugerencia "Crema Facial Hidratante". → Llego al detalle del producto, con su nombre
   como título.
4. Escribo "crema" en el buscador y presiono Enter. → Llego a "Resultados para: "crema"", dice
   "1 resultado" y aparece "Crema Facial Hidratante".

## R2. Ver una categoría y filtrar por marca

1. Entro al inicio y bajo hasta "Compra por categoría". → Veo la categoría "Cuidado Capilar".
2. Elijo "Cuidado Capilar". → Llego al catálogo con el título "Cuidado Capilar", la categoría
   marcada en los filtros y "1 resultado".
3. En "Marcas" elijo "L'Oreal". → La marca queda marcada, la dirección incluye la marca elegida y
   sigue "Crema Facial Hidratante" en la lista.
4. Elijo "Todas". → Vuelvo a ver todas las marcas de la categoría.

## R3. Mover el carrusel principal

1. Entro al inicio. → Veo el primer slide, "Cuida tu piel todos los días".
2. Paso el mouse por el carrusel (en escritorio las flechas aparecen así) y presiono la flecha
   "siguiente". → Veo "Una rutina hecha para ti", sin bordes del slide vecino a los costados.
3. Presiono la flecha "anterior". → Vuelvo a "Cuida tu piel todos los días".
4. Presiono el tercer punto. → Veo "Tu belleza, tu momento".
5. Presiono el botón del slide. → Llego al catálogo de la categoría que anuncia.

## R4. Crear una cuenta

1. Desde el inicio entro a "inicia sesión" y luego a "Regístrate gratis". → Veo el formulario
   "¿Aún no tienes cuenta?".
2. Lo completo, pero la confirmación de la contraseña no coincide, y presiono "Crear mi cuenta".
   → No me deja enviar: el campo de confirmación avisa "Las contraseñas no coinciden.".
3. Corrijo la contraseña, pero uso un correo que ya tiene cuenta, y envío. → Sigo en el registro
   y veo "Ese correo ya está registrado. Inicia sesión o usa otro correo.". Mis datos siguen
   escritos.
4. Cambio a un correo nuevo, escribo de nuevo las contraseñas y envío. → Llego al inicio de sesión
   con el mensaje "¡Tu cuenta fue creada! Ya puedes iniciar sesión.".

## R5. Iniciar sesión

1. Con una cuenta recién creada, entro a iniciar sesión. → Veo el formulario de ingreso.
2. Escribo mi correo y una contraseña equivocada. → Veo "Correo o contraseña incorrectos." y mi
   correo sigue escrito.
3. Escribo la contraseña correcta. → Vuelvo al inicio con "¡Hola, <nombre>! Iniciaste sesión.".
4. Miro mi cuenta en el encabezado (en celular, abriendo el menú). → Dice "Hola," con mi nombre y
   mis puntos: "0 pts".

## R6. Usar el carrito lateral

1. Con sesión iniciada, entro al detalle de "Crema Facial Hidratante". → Veo el botón "Agregar al
   carrito".
2. Presiono "Agregar al carrito". → Aparece el aviso "Agregaste "Crema Facial Hidratante" a tu
   carrito ✓", se abre el carrito lateral con el producto y el contador del carrito dice 1.
3. Presiono "+". → La cantidad pasa a 2 y el subtotal a S/ 110.00.
4. Presiono "−". → La cantidad vuelve a 1 y el subtotal a S/ 55.00.
5. Presiono la "×" del producto. → Veo "Tu bolsa está vacía" y el contador vuelve a 0.
6. Cierro el carrito. → El carrito lateral se oculta.

## R7. Comprar de principio a fin

1. Con sesión iniciada, agrego "Crema Facial Hidratante" desde su detalle. → Se abre el carrito
   lateral con el producto.
2. Presiono "Ir al checkout". → Veo el paso 1 con el producto y el resumen: subtotal S/ 55.00,
   IGV S/ 9.90 y total S/ 64.90.
3. Presiono "Continuar con la compra". → Veo "Datos personales y de facturación" con mis datos ya
   escritos.
4. Presiono "Continuar". → Se abre "Domicilio y entrega" con mi dirección del registro.
5. Presiono "Continuar". → Se abre "Pago".
6. Elijo "Contraentrega". → Veo que pagaré al recibir el pedido y desaparecen los datos de tarjeta.
7. Presiono "Confirmar pedido". → Veo la boleta: "BOLETA DE VENTA", un número de pedido `NUB-…`,
   la hora, el SKU `SKU-002`, el total S/ 64.90 y "Ganaste 21 Magenta Points con esta compra.".
8. Entro a "Mis pedidos". → El pedido `NUB-…` aparece con su total y "Ver boleta".
9. Entro a mi perfil. → "Tus Magenta Points" muestra los 21 puntos ganados.

## R8. Dejar un reclamo

1. Desde el pie de página entro a "Libro de reclamaciones". → Veo el formulario.
2. Presiono "Enviar reclamo" sin escribir nada. → No me deja enviar: los campos obligatorios
   avisan que faltan datos.
3. Completo el formulario y lo envío. → Veo "Tu reclamo fue registrado" y un código `LR-AAAA-NNNNNN`.
4. Presiono "Descargar PDF". → Se descarga la constancia en PDF.

## R9. Menú del celular (solo 390 px)

1. Entro al inicio. → Veo el botón de menú (tres líneas).
2. Lo presiono. → Se abre el menú con "Inicia sesión / Regístrate", Magenta Points, Categorías y
   Libro de reclamaciones.
3. Lo presiono de nuevo. → El menú se cierra.
4. Lo abro y elijo "Magenta Points". → Llego a la página de Magenta Points y el menú se cierra.

## R10. Cerrar sesión

1. Con sesión iniciada, abro mi cuenta (en escritorio, el "Hola, <nombre>" del encabezado; en
   celular, el menú). → Veo "Cerrar sesión".
2. Presiono "Cerrar sesión". → Vuelvo al inicio con "Cerraste sesión. ¡Vuelve pronto!" y la cuenta
   vuelve a decir "inicia sesión".
3. Intento entrar a mi perfil. → Me lleva al inicio de sesión con "Inicia sesión para continuar.".

## Cómo correrlos

Ver la sección "Pruebas de recorridos" del [README](../README.md). En resumen: el modo rápido
corre sin ventana y en segundos; el modo demo abre el navegador, va despacio, teclea letra por
letra y graba video. Cada corrida deja `pruebas/resultados/<AAAAMMDD-HHMM>/reporte.html` con los
pasos, sus capturas y los videos.

## Cómo mantenerlos

- **Primero este archivo, después el código.** Si una pantalla cambia (un botón se renombra, un
  paso se agrega o se quita), corrige aquí el recorrido en lenguaje de cliente y luego el test en
  `pruebas/recorridos/`.
- **Los elementos se buscan como los ve la clienta**: por su rol y su texto visible ("botón
  Agregar al carrito", "campo Correo electrónico"), nunca por clases CSS. Todos están en un solo
  lugar, un archivo por pantalla en `pruebas/paginas/`: si cambia un texto, se cambia ahí una vez.
- Solo cuando un elemento no tiene nombre visible (un contenedor, un número suelto) se le agrega
  `data-prueba="..."` en la plantilla o en el JavaScript, y se busca con `get_by_test_id`.
- **Un recorrido que falla después de quitar o cambiar un componente es una señal útil**: o el
  cambio rompió algo que la clienta usaba, o el recorrido quedó desactualizado. En los dos casos
  se decide aquí, en este archivo, cuál es el comportamiento correcto.
- Si un cambio de otra persona (por ejemplo, de su rama) llega a la tienda, corre los recorridos
  en modo rápido antes de integrarlo y revisa el reporte.
