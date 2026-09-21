/**
 * Aruma · carrito.js
 * Toda la interacción del carrito habla con el backend Flask (/api/carrito/*)
 * y el backend responde con el resumen recalculado; este archivo solo pinta.
 */
(function () {
  "use strict";

  const listaProductos = document.getElementById("lista-productos");
  const carritoVacio = document.getElementById("carrito-vacio");
  const botonFinalizar = document.getElementById("boton-finalizar");
  const lineaProgreso = document.querySelector(".aruma-pasos__linea-activa");

  // Barra de progreso del paso 1 (decorativa, sensación de "avance")
  requestAnimationFrame(() => {
    if (lineaProgreso) lineaProgreso.style.width = "10%";
  });

  // ---------------------------------------------------------------
  // Utilidad: animar un número desde su valor actual hasta uno nuevo
  // ---------------------------------------------------------------
  function animarCifra(elemento, valorNuevo, prefijo = "S/ ") {
    if (!elemento) return;
    const valorActual = parseFloat(elemento.dataset.valor || "0");
    const destino = parseFloat(valorNuevo);
    const duracion = 420;
    const inicio = performance.now();

    elemento.dataset.valor = destino;
    elemento.classList.add("aruma-cifra--actualizando");

    function paso(ahora) {
      const avance = Math.min((ahora - inicio) / duracion, 1);
      const facilitado = 1 - Math.pow(1 - avance, 3);
      const valorIntermedio = valorActual + (destino - valorActual) * facilitado;
      elemento.textContent = prefijo + valorIntermedio.toFixed(2);
      if (avance < 1) requestAnimationFrame(paso);
      else {
        elemento.textContent = prefijo + destino.toFixed(2);
        setTimeout(() => elemento.classList.remove("aruma-cifra--actualizando"), 200);
      }
    }
    requestAnimationFrame(paso);
  }

  // ---------------------------------------------------------------
  // Pinta el resumen (subtotal, descuento, envío, total) devuelto por la API
  // ---------------------------------------------------------------
  function pintarResumen(resumen) {
    animarCifra(document.getElementById("cifra-subtotal"), resumen.subtotal);
    animarCifra(document.getElementById("cifra-total"), resumen.total);

    const lineaDescuento = document.getElementById("linea-descuento");
    const cifraDescuento = document.getElementById("cifra-descuento");
    if (resumen.descuento > 0) {
      lineaDescuento.hidden = false;
      cifraDescuento.dataset.valor = resumen.descuento;
      cifraDescuento.textContent = "-S/ " + resumen.descuento.toFixed(2);
    } else {
      lineaDescuento.hidden = true;
    }

    const cifraEnvio = document.getElementById("cifra-envio");
    cifraEnvio.textContent = resumen.envio_gratis ? "Gratis" : "a Calcular";

    const avisoEnvio = document.getElementById("aviso-envio-gratis");
    if (resumen.falta_para_envio_gratis > 0) {
      avisoEnvio.hidden = false;
      avisoEnvio.querySelector("strong").textContent = "S/ " + resumen.falta_para_envio_gratis.toFixed(2);
    } else {
      avisoEnvio.hidden = true;
    }

    if (carritoVacio) carritoVacio.hidden = resumen.cantidad_items > 0;
    if (listaProductos) listaProductos.hidden = resumen.cantidad_items === 0;
    
    if (botonFinalizar) {
      const contenedorResumen = botonFinalizar.closest(".aruma-resumen-compra");
      if (contenedorResumen) contenedorResumen.style.opacity = resumen.cantidad_items === 0 ? "0.55" : "1";
      botonFinalizar.disabled = resumen.cantidad_items === 0;
    }
  }

  // ---------------------------------------------------------------
  // Acciones de cada fila: sumar / restar / eliminar
  // ---------------------------------------------------------------
  async function llamarApi(ruta) {
    const respuesta = await fetch(ruta, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    return respuesta.json();
  }

  if (listaProductos) {
    listaProductos.addEventListener("click", async (evento) => {
      const boton = evento.target.closest("button[data-accion]");
      if (!boton) return;

      const fila = boton.closest(".aruma-fila-producto");
      const idProducto = fila.dataset.productoId;
      const accion = boton.dataset.accion;

      if (accion === "sumar" || accion === "restar") {
        const valorCantidad = fila.querySelector(".aruma-selector-cantidad__valor");
        boton.disabled = true;
        const resumen = await llamarApi(`/api/carrito/${accion}/${idProducto}`);
        const item = resumen.productos.find((i) => i.id === idProducto);

        if (item) {
          valorCantidad.textContent = item.cantidad;
          valorCantidad.classList.remove("aruma-selector-cantidad__valor--rebote");
          void valorCantidad.offsetWidth; // reinicia la animación
          valorCantidad.classList.add("aruma-selector-cantidad__valor--rebote");

          const precioActual = fila.querySelector(".aruma-precio-actual");
          precioActual.textContent = "S/ " + item.importe.toFixed(2);
        }
        boton.disabled = false;
        pintarResumen(resumen);
      }

      if (accion === "eliminar") {
        fila.classList.add("aruma-fila-producto--saliendo");
        const resumen = await llamarApi(`/api/carrito/eliminar/${idProducto}`);
        fila.addEventListener("transitionend", () => fila.remove(), { once: true });
        setTimeout(() => fila.isConnected && fila.remove(), 400);
        pintarResumen(resumen);
      }
    });
  }

  // ---------------------------------------------------------------
  // Cupón: abrir/cerrar caja + aplicar código
  // ---------------------------------------------------------------
  const botonCupon = document.getElementById("boton-cupon");
  const cuerpoCupon = document.getElementById("cuerpo-cupon");
  const formularioCupon = document.getElementById("formulario-cupon");
  const entradaCupon = document.getElementById("entrada-cupon");
  const mensajeCupon = document.getElementById("mensaje-cupon");

  if (botonCupon && cuerpoCupon) {
    botonCupon.addEventListener("click", () => {
      const abierta = cuerpoCupon.classList.toggle("aruma-caja-cupon__cuerpo--abierto");
      botonCupon.setAttribute("aria-expanded", abierta ? "true" : "false");
      if (abierta && entradaCupon) setTimeout(() => entradaCupon.focus(), 220);
    });
  }

  if (formularioCupon && entradaCupon) {
    formularioCupon.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const codigo = entradaCupon.value.trim();
      if (!codigo) return;

      const botonAplicar = formularioCupon.querySelector(".aruma-formulario-cupon__boton");
      if (botonAplicar) botonAplicar.disabled = true;
      if (mensajeCupon) {
        mensajeCupon.textContent = "";
        mensajeCupon.className = "aruma-formulario-cupon__mensaje";
      }

      try {
        const respuesta = await fetch("/api/carrito/cupon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codigo }),
        });
        const resumen = await respuesta.json();

        if (!respuesta.ok || resumen.cupon_valido === false) {
          if (mensajeCupon) {
            mensajeCupon.textContent = resumen.error_cupon || "Cupón inválido";
            mensajeCupon.classList.add("aruma-formulario-cupon__mensaje--error");
          }
        } else {
          if (mensajeCupon) {
            mensajeCupon.textContent = resumen.mensaje_cupon || "Cupón aplicado";
            mensajeCupon.classList.add("aruma-formulario-cupon__mensaje--exito");
          }
          pintarResumen(resumen);
        }
      } catch (error) {
        if (mensajeCupon) {
          mensajeCupon.textContent = "No pudimos validar el cupón, intenta de nuevo";
          mensajeCupon.classList.add("aruma-formulario-cupon__mensaje--error");
        }
      } finally {
        if (botonAplicar) botonAplicar.disabled = false;
      }
    });
  }

  // ---------------------------------------------------------------
  // Botón "Finalizar Compra" (Avanzar al Paso 2 / Siguiente Vista)
  // ---------------------------------------------------------------
  if (botonFinalizar) {
    botonFinalizar.addEventListener("click", async () => {
      if (botonFinalizar.disabled) return;
     // ---------------------------------------------------------------
  // Forzar salto a la vista del Paso 2
  // ---------------------------------------------------------------
  document.addEventListener("click", (evento) => {
    const btn = evento.target.closest("#boton-finalizar");
    if (!btn) return;
    
    evento.preventDefault();
    btn.classList.add("aruma-boton-finalizar--cargando");
    
    if (lineaProgreso) lineaProgreso.style.width = "100%";

    // Salto directo a la ruta de tu vista separada en Flask
    setTimeout(() => {
      window.location.href = "/checkout/paso2";
    }, 200);
  });
      botonFinalizar.disabled = true;

      // Recopilamos datos básicos por si el formulario está en esta vista
      const datosEnvio = {
        correo: document.getElementById("correo")?.value || "",
        nombre: document.getElementById("nombre")?.value || "",
        apellidos: document.getElementById("apellidos")?.value || "",
        telefono: document.getElementById("telefono")?.value || "",
        direccion: document.getElementById("direccion")?.value || "",
        distrito: document.getElementById("distrito")?.value || "",
        metodo_pago: document.querySelector("input[name='metodo_pago']:checked")?.value || "tarjeta"
      };

     try {
        const respuesta = await fetch("/api/checkout/siguiente", { 
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datosEnvio)
        });
        
        // Aunque el fetch responda o no, forzamos la redirección a tu ruta de Flask para el paso 2
        if (lineaProgreso) lineaProgreso.style.width = "100%";
        setTimeout(() => { 
          window.location.href = "/checkout/paso2"; 
        }, 260);

      } catch (error) {
        console.error("Error:", error);
        // Aun si falla la red por cualquier detalle, permitimos que avance a la vista del paso 2
        window.location.href = "/checkout/paso2";
      }
    });
  }
})();