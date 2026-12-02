/* Buscador del encabezado: autocompletado y búsqueda por voz.
   Única llamada de red: GET /buscar/sugerencias?q=, una ruta de nubia-web
   que consulta GET /api/v1/public/productos?q= desde el servidor. */
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("inputBuscadorGlobal");
  const caja = document.getElementById("sugerenciasBuscador");
  if (!input || !caja) return;

  let temporizador = null;
  let ultimaConsulta = "";
  let controlador = null;

  function ocultar() {
    caja.hidden = true;
    caja.innerHTML = "";
  }

  function crearItem(producto) {
    const enlace = document.createElement("a");
    enlace.className = "sugerencia-item";
    enlace.href = producto.url;
    enlace.setAttribute("role", "option");

    const imagen = document.createElement("img");
    imagen.src = producto.imagen;
    imagen.alt = "";
    imagen.loading = "lazy";

    const textos = document.createElement("span");
    textos.className = "sugerencia-textos";
    const nombre = document.createElement("span");
    nombre.className = "sugerencia-nombre";
    nombre.textContent = producto.nombre;
    const detalle = document.createElement("span");
    detalle.className = "sugerencia-detalle";
    detalle.textContent = [producto.marca, "S/ " + Number(producto.precio || 0).toFixed(2)]
      .filter(Boolean).join(" · ");
    textos.append(nombre, detalle);

    enlace.append(imagen, textos);
    return enlace;
  }

  async function sugerir(texto) {
    if (controlador) controlador.abort();
    controlador = new AbortController();
    try {
      const respuesta = await fetch(`/buscar/sugerencias?q=${encodeURIComponent(texto)}`, {
        signal: controlador.signal,
        headers: { Accept: "application/json" },
      });
      const productos = respuesta.ok ? await respuesta.json() : [];
      if (texto !== ultimaConsulta) return;
      caja.innerHTML = "";
      if (!productos.length) {
        const vacio = document.createElement("p");
        vacio.className = "sugerencia-vacia";
        vacio.textContent = respuesta.ok
          ? `Sin coincidencias para "${texto}"`
          : "El buscador no está disponible en este momento.";
        caja.appendChild(vacio);
      } else {
        productos.forEach((p) => caja.appendChild(crearItem(p)));
        const verTodo = document.createElement("a");
        verTodo.className = "sugerencia-ver-todo";
        verTodo.href = `/buscar?q=${encodeURIComponent(texto)}`;
        verTodo.textContent = `Ver todos los resultados de "${texto}"`;
        caja.appendChild(verTodo);
      }
      caja.hidden = false;
    } catch (error) {
      if (error.name !== "AbortError") ocultar();
    }
  }

  input.addEventListener("input", () => {
    const texto = input.value.trim();
    ultimaConsulta = texto;
    clearTimeout(temporizador);
    if (texto.length < 2) {
      ocultar();
      return;
    }
    temporizador = setTimeout(() => sugerir(texto), 220);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") ocultar();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".buscador")) ocultar();
  });

  // Búsqueda por voz (solo navegadores con Web Speech API).
  const microfono = document.getElementById("mic-buscador");
  const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (microfono && Reconocimiento) {
    microfono.hidden = false;
    const reconocimiento = new Reconocimiento();
    reconocimiento.lang = "es-PE";
    reconocimiento.interimResults = false;
    reconocimiento.maxAlternatives = 1;

    microfono.addEventListener("click", () => {
      try { reconocimiento.start(); } catch (e) { /* ya estaba escuchando */ }
    });
    reconocimiento.onstart = () => {
      microfono.classList.add("escuchando");
      input.placeholder = "Escuchando...";
    };
    reconocimiento.onend = () => {
      microfono.classList.remove("escuchando");
      input.placeholder = "Buscar producto";
    };
    reconocimiento.onresult = (evento) => {
      const texto = evento.results[0][0].transcript.trim();
      if (texto) {
        input.value = texto;
        input.form.submit();
      }
    };
  }
});
