/* Comportamientos comunes del layout de la tienda (base.html).
   Este archivo no hace ninguna llamada de red: el contenido llega por SSR. */
document.addEventListener("DOMContentLoaded", () => {

  // ==========================================
  // 1. MENÚ MÓVIL
  // ==========================================
  const iconoMenuMovil = document.getElementById("iconoMenuMovil");
  const menuPrincipal = document.getElementById("menuPrincipal");

  function alternarMenuMovil() {
    const abierto = menuPrincipal.classList.toggle("abierto");
    iconoMenuMovil.classList.toggle("activo", abierto);
    iconoMenuMovil.setAttribute("aria-expanded", abierto ? "true" : "false");
  }

  if (iconoMenuMovil && menuPrincipal) {
    iconoMenuMovil.addEventListener("click", alternarMenuMovil);
    iconoMenuMovil.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        alternarMenuMovil();
      }
    });
    menuPrincipal.querySelectorAll("a").forEach((enlace) => {
      enlace.addEventListener("click", () => {
        iconoMenuMovil.classList.remove("activo");
        menuPrincipal.classList.remove("abierto");
      });
    });
  }

  // ==========================================
  // 2. MENÚ DESPLEGABLE DE LA CUENTA
  // ==========================================
  const botonMenuUsuario = document.getElementById("botonMenuUsuario");
  const menuDesplegable = document.getElementById("menuDesplegable");
  if (botonMenuUsuario && menuDesplegable) {
    botonMenuUsuario.addEventListener("click", (e) => {
      e.preventDefault();
      const abrir = menuDesplegable.hidden;
      menuDesplegable.hidden = !abrir;
      botonMenuUsuario.setAttribute("aria-expanded", abrir ? "true" : "false");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".usuario-dropdown-container")) {
        menuDesplegable.hidden = true;
        botonMenuUsuario.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ==========================================
  // 3. REVELAR AL HACER SCROLL
  // ==========================================
  if ("IntersectionObserver" in window) {
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) entrada.target.classList.add("visible");
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".revelar").forEach((el) => observador.observe(el));
  } else {
    document.querySelectorAll(".revelar").forEach((el) => el.classList.add("visible"));
  }

  // ==========================================
  // 4. BOTÓN VOLVER ARRIBA
  // ==========================================
  const botonArriba = document.getElementById("botonArriba");
  if (botonArriba) {
    window.addEventListener("scroll", () => {
      botonArriba.classList.toggle("visible", window.scrollY > 600);
    });
    botonArriba.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  // ==========================================
  // 5. CARRUSEL AUTOMÁTICO "DESCUBRE LO ÚLTIMO EN BEAUTY"
  // ==========================================
  const carrusel = document.querySelector(".carrusel-tarjetas");
  if (carrusel) {
    setInterval(() => {
      if (carrusel.scrollLeft + carrusel.clientWidth >= carrusel.scrollWidth - 2) {
        carrusel.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        carrusel.scrollBy({ left: 250, behavior: "smooth" });
      }
    }, 3000);
  }

  // ==========================================
  // 6. SLIDER "LOS MÁS VIRALES"
  // ==========================================
  const pistaSlider = document.getElementById("pistaSlider");
  const mensajeCargando = document.getElementById("mensajeCargando");
  const btnAnterior = document.getElementById("btnAnterior");
  const btnSiguiente = document.getElementById("btnSiguiente");
  const plantillaTarjeta = document.getElementById("plantillaTarjeta");

  if (!pistaSlider || !plantillaTarjeta) return;

  let productos = [];
  let indiceActual = 0;
  let tarjetasVisibles = 3;

  function calcularTarjetasVisibles() {
    const ancho = window.innerWidth;
    if (ancho <= 600) return 1;
    if (ancho <= 992) return 2;
    return 3;
  }

  function formatearPrecio(valor) {
    return "S/ " + Number(valor || 0).toFixed(2);
  }

  function crearTarjeta(producto) {
    const nodo = plantillaTarjeta.content.cloneNode(true);
    const tarjeta = nodo.querySelector(".tarjeta-producto");

    // La URL de la imagen ya viene resuelta por el servidor (imagen_url o
    // placeholder); si aun así falla la carga, se cae al placeholder.
    const imagen = tarjeta.querySelector("[data-img]");
    const placeholder = imagen.getAttribute("src");
    imagen.addEventListener("error", () => { imagen.src = placeholder; }, { once: true });
    if (producto.imagen) imagen.src = producto.imagen;
    imagen.alt = producto.nombre || "";

    tarjeta.querySelector("[data-enlace]").href = producto.url;
    tarjeta.querySelector("[data-marca]").textContent = producto.marca || "";
    tarjeta.querySelector("[data-nombre]").textContent = producto.nombre || "";
    tarjeta.querySelector("[data-precio-actual]").textContent = formatearPrecio(producto.precio);
    tarjeta.querySelector("[data-agregar-carrito]").dataset.agregarCarrito = producto.id;

    // Clic en la tarjeta (fuera del botón) lleva al detalle del producto.
    tarjeta.addEventListener("click", (e) => {
      if (e.target.closest("[data-agregar-carrito]")) return;
      window.location.href = producto.url;
    });
    return tarjeta;
  }

  function actualizarPosicionSlider() {
    const tarjeta = pistaSlider.querySelector(".tarjeta-producto");
    if (!tarjeta) return;
    const anchoTarjeta = tarjeta.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(pistaSlider).gap) || 0;
    pistaSlider.style.transform = `translateX(-${indiceActual * (anchoTarjeta + gap)}px)`;
    if (btnAnterior) btnAnterior.disabled = indiceActual <= 0;
    if (btnSiguiente) btnSiguiente.disabled = indiceActual + tarjetasVisibles >= productos.length;
  }

  function mover(paso) {
    const indiceMaximo = Math.max(productos.length - tarjetasVisibles, 0);
    indiceActual = Math.min(Math.max(indiceActual + paso, 0), indiceMaximo);
    actualizarPosicionSlider();
  }

  try {
    // Patrón C (SSR): los productos llegan en el bloque JSON `datos-productos`.
    const bloqueDatos = document.getElementById("datos-productos");
    productos = JSON.parse(bloqueDatos ? bloqueDatos.textContent : "[]").slice(0, 6);
    if (mensajeCargando) {
      if (productos.length) mensajeCargando.remove();
      else mensajeCargando.textContent = "Pronto tendremos productos virales para ti.";
    }
    productos.forEach((p) => pistaSlider.appendChild(crearTarjeta(p)));
    tarjetasVisibles = calcularTarjetasVisibles();
    actualizarPosicionSlider();
  } catch (error) {
    if (mensajeCargando) mensajeCargando.textContent = "Ocurrió un error al cargar los productos.";
  }

  if (btnSiguiente) btnSiguiente.addEventListener("click", () => mover(tarjetasVisibles));
  if (btnAnterior) btnAnterior.addEventListener("click", () => mover(-tarjetasVisibles));
  window.addEventListener("resize", () => {
    tarjetasVisibles = calcularTarjetasVisibles();
    mover(0);
  });
});
