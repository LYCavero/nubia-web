/* Slider "Lo más vendido" del home (tarjetas renderizadas por el servidor).
   Sin llamadas de red: "Agregar al carrito" lo maneja static/js/carrito.js
   mediante el atributo data-agregar-carrito de cada botón. */
document.addEventListener("DOMContentLoaded", () => {
  const pista = document.getElementById("sliderPista");
  const flechaIzq = document.getElementById("flechaIzq");
  const flechaDer = document.getElementById("flechaDer");
  const contenedorPuntos = document.getElementById("sliderPuntos");
  if (!pista || !flechaIzq || !flechaDer || !contenedorPuntos) return;

  Array.from(pista.querySelectorAll(".tarjeta")).slice(10).forEach((t) => t.remove());
  const tarjetas = Array.from(pista.querySelectorAll(".tarjeta"));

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
    totalPaginas = Math.max(1, Math.ceil(tarjetas.length / tarjetasVisibles));
    for (let i = 0; i < totalPaginas; i++) {
      const punto = document.createElement("span");
      punto.className = "punto";
      punto.addEventListener("click", () => irAPagina(i));
      contenedorPuntos.appendChild(punto);
    }
  }

  function moverSlider() {
    const tarjeta = tarjetas[0];
    if (!tarjeta) return;
    const gap = parseFloat(getComputedStyle(pista).gap) || 0;
    const anchoTarjeta = tarjeta.getBoundingClientRect().width;
    // La última página se alinea al final para no dejar huecos.
    const maximoInicio = Math.max(tarjetas.length - tarjetasVisibles, 0);
    const inicio = Math.min(paginaActual * tarjetasVisibles, maximoInicio);
    pista.style.transform = `translateX(-${(anchoTarjeta + gap) * inicio}px)`;
    flechaIzq.disabled = paginaActual === 0;
    flechaDer.disabled = paginaActual >= totalPaginas - 1;
    contenedorPuntos.querySelectorAll(".punto").forEach((p, i) => p.classList.toggle("activo", i === paginaActual));
  }

  function irAPagina(pagina) {
    paginaActual = Math.min(Math.max(pagina, 0), totalPaginas - 1);
    moverSlider();
  }

  flechaDer.addEventListener("click", () => irAPagina(paginaActual + 1));
  flechaIzq.addEventListener("click", () => irAPagina(paginaActual - 1));

  window.addEventListener("resize", () => {
    const nuevas = calcularTarjetasVisibles();
    if (nuevas !== tarjetasVisibles) {
      tarjetasVisibles = nuevas;
      crearPuntos();
    }
    irAPagina(paginaActual);
  });

  tarjetasVisibles = calcularTarjetasVisibles();
  crearPuntos();
  moverSlider();
});
