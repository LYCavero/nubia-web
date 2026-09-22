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

  // El carrito esta fuera del alcance de este frontend: nubia-web no tiene
  // rutas de carrito ni estado de servidor para sostenerlo. Ver
  // odd/tasks/port-diseno-tienda.md.
  //
  // Este boton llamaba a POST /api/carrito/agregar, una ruta del monolito que
  // aqui no existe y devolvia 404, mostrando "Error de conexion al agregar el
  // producto" en cada click. El boton se conserva porque forma parte del
  // diseno, pero avisa lo que realmente pasa en vez de simular un error de red
  // o, peor, un exito que no ocurrio.
  document.querySelectorAll(".btn-agregar").forEach((boton) => {
    boton.addEventListener("click", () => {
      mostrarToast("El carrito estara disponible proximamente.");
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