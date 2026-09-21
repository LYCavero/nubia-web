/**
 * Aruma · exito.js
 * Pequeña animación de confeti en <canvas> al llegar a la vista de éxito,
 * y el botón para reiniciar el carrito de demostración.
 */
(function () {
  "use strict";

  const lienzo = document.getElementById("lienzo-confeti");
  const contexto = lienzo.getContext("2d");
  const coloresConfeti = ["#EC0C7C", "#F783BB", "#FFD166", "#17A567", "#2B2A31"];
  let particulas = [];
  let anchoLienzo, altoLienzo;

  function ajustarTamano() {
    anchoLienzo = lienzo.width = window.innerWidth;
    altoLienzo = lienzo.height = window.innerHeight;
  }
  window.addEventListener("resize", ajustarTamano);
  ajustarTamano();

  function crearParticulas(cantidad) {
    const nuevas = [];
    for (let i = 0; i < cantidad; i++) {
      nuevas.push({
        x: Math.random() * anchoLienzo,
        y: -20 - Math.random() * altoLienzo * 0.4,
        tamano: 5 + Math.random() * 6,
        color: coloresConfeti[Math.floor(Math.random() * coloresConfeti.length)],
        velocidadY: 2 + Math.random() * 2.6,
        velocidadX: -1.4 + Math.random() * 2.8,
        rotacion: Math.random() * 360,
        velocidadRotacion: -8 + Math.random() * 16,
        forma: Math.random() > 0.5 ? "cuadro" : "circulo",
      });
    }
    return nuevas;
  }

  function dibujar() {
    contexto.clearRect(0, 0, anchoLienzo, altoLienzo);

    particulas.forEach((p) => {
      p.x += p.velocidadX;
      p.y += p.velocidadY;
      p.rotacion += p.velocidadRotacion;

      contexto.save();
      contexto.translate(p.x, p.y);
      contexto.rotate((p.rotacion * Math.PI) / 180);
      contexto.fillStyle = p.color;

      if (p.forma === "cuadro") {
        contexto.fillRect(-p.tamano / 2, -p.tamano / 2, p.tamano, p.tamano * 0.5);
      } else {
        contexto.beginPath();
        contexto.arc(0, 0, p.tamano / 2, 0, Math.PI * 2);
        contexto.fill();
      }
      contexto.restore();
    });

    particulas = particulas.filter((p) => p.y < altoLienzo + 30);

    if (particulas.length > 0) {
      requestAnimationFrame(dibujar);
    } else {
      contexto.clearRect(0, 0, anchoLienzo, altoLienzo);
    }
  }

  const prefiereMenosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefiereMenosMovimiento) {
    particulas = crearParticulas(140);
    requestAnimationFrame(dibujar);
  }

  // Botón "Volver a la tienda": reinicia el carrito de demo en el backend
  const botonComprarDeNuevo = document.getElementById("boton-comprar-de-nuevo");
  botonComprarDeNuevo.addEventListener("click", async () => {
    botonComprarDeNuevo.disabled = true;
    try {
      await fetch("/api/carrito/reiniciar", { method: "POST" });
    } finally {
      window.location.href = "/carrito";
    }
  });
})();