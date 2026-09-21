document.addEventListener("DOMContentLoaded", () => {
  const viewport = document.getElementById("sliderViewport");
  const pista = document.getElementById("sliderPista");
  const flechaIzq = document.getElementById("flechaIzq");
  const flechaDer = document.getElementById("flechaDer");
  const contenedorPuntos = document.getElementById("sliderPuntos");
  const toast = document.getElementById("toast");

  const tarjetasOriginales = Array.from(pista.children);
  tarjetasOriginales.slice(10).forEach(tarjeta => tarjeta.remove());
  const tarjetas = Array.from(pista.children);

  const TARJETAS_POR_MOVIMIENTO = 5; 
  let paginaActual = 0;
  let tarjetasVisibles = 5;
  let totalPaginas = 1;


  function calcularTarjetasVisibles() {
    const ancho = window.innerWidth;
    if (ancho <= 460) return 1;
    if (ancho <= 720) return 2;
    if (ancho <= 1100) return 3;
    return 5;
  }

  function crearPuntos() {
    contenedorPuntos.innerHTML = "";
    totalPaginas = Math.ceil(tarjetas.length / TARJETAS_POR_MOVIMIENTO);
    for (let i = 0; i < totalPaginas; i++) {
      const punto = document.createElement("span");
      punto.className = "punto";
      punto.addEventListener("click", () => irAPagina(i));
      contenedorPuntos.appendChild(punto);
    }
    actualizarPuntos();
  }

  function actualizarPuntos() {
    const puntos = contenedorPuntos.querySelectorAll(".punto");
    puntos.forEach((p, i) => p.classList.toggle("activo", i === paginaActual));
  }

  function moverSlider() {
    const tarjeta = tarjetas[0];
    if (!tarjeta) return; 

    const estilo = getComputedStyle(pista);
    const gap = parseFloat(estilo.gap) || 0;
    const anchoTarjeta = tarjeta.getBoundingClientRect().width;
    const desplazamiento =
      (anchoTarjeta + gap) * TARJETAS_POR_MOVIMIENTO * paginaActual;

    pista.style.transform = `translateX(-${desplazamiento}px)`;
    actualizarFlechas();
    actualizarPuntos();
  }

  function actualizarFlechas() {
    flechaIzq.disabled = paginaActual === 0;
    flechaDer.disabled = paginaActual >= totalPaginas - 1;
  }

  function irAPagina(pagina) {
    const maxPagina = totalPaginas - 1;
    paginaActual = Math.min(Math.max(pagina, 0), maxPagina);
    moverSlider();
  }

  flechaDer.addEventListener("click", () => irAPagina(paginaActual + 1));
  flechaIzq.addEventListener("click", () => irAPagina(paginaActual - 1));

  window.addEventListener("resize", () => {
    const nuevasVisibles = calcularTarjetasVisibles();
    if (nuevasVisibles !== tarjetasVisibles) {
      tarjetasVisibles = nuevasVisibles;
    }

    totalPaginas = Math.ceil(tarjetas.length / TARJETAS_POR_MOVIMIENTO);
    if (paginaActual > totalPaginas - 1) {
      paginaActual = totalPaginas - 1;
    }
    moverSlider();
  });

  let toastTimeout;
  function mostrarToast(mensaje) {
    toast.textContent = mensaje;
    toast.classList.add("mostrar");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("mostrar"), 2200);
  }

  document.querySelectorAll(".btn-agregar").forEach((boton) => {
    boton.addEventListener("click", async () => {
      const id = boton.dataset.id;
      boton.disabled = true;

      try {
        const respuesta = await fetch("/api/carrito/agregar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id_producto: id,
            cantidad: 1,
          }),
        });
        const datos = await respuesta.json();

        if (datos.ok) {
          const textoOriginal = boton.textContent;
          boton.textContent = "¡Agregado! ✓";
          boton.classList.add("agregado");
          mostrarToast(datos.mensaje);

          setTimeout(() => {
            boton.textContent = textoOriginal;
            boton.classList.remove("agregado");
            boton.disabled = false;
          }, 1500);
        } else {
          mostrarToast(datos.mensaje || "No se pudo agregar el producto");
          boton.disabled = false;
        }
      } catch (error) {
        mostrarToast("Error de conexión al agregar el producto");
        boton.disabled = false;
      }
    });
  });


  document.querySelectorAll(".tarjeta-favorito").forEach((boton) => {
    boton.addEventListener("click", () => {
      boton.classList.toggle("activo");
      boton.style.color = boton.classList.contains("activo") ? "#e6007e" : "";
    });
  });


  tarjetasVisibles = calcularTarjetasVisibles();
  crearPuntos();
  moverSlider();
});