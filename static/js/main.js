document.addEventListener("DOMContentLoaded", () => {

  // ==========================================
  // 1. MENÚ MÓVIL
  // ==========================================
  const iconoMenuMovil = document.getElementById('iconoMenuMovil');
  const menuPrincipal = document.getElementById('menuPrincipal');
  
  if (iconoMenuMovil && menuPrincipal) {
    iconoMenuMovil.addEventListener('click', () => {
      iconoMenuMovil.classList.toggle('activo');
      menuPrincipal.classList.toggle('abierto');
    });
    
    menuPrincipal.querySelectorAll('a').forEach(enlace => {
      enlace.addEventListener('click', () => {
        iconoMenuMovil.classList.remove('activo');
        menuPrincipal.classList.remove('abierto');
      });
    });
  }

  // ==========================================
  // 2. REVELAR AL HACER SCROLL
  // ==========================================
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(entrada => {
      if (entrada.isIntersecting) entrada.target.classList.add('visible');
    });
  }, {
    threshold: .15
  });
  
  document.querySelectorAll('.revelar').forEach(el => observador.observe(el));

  // ==========================================
  // 3. BOTÓN VOLVER ARRIBA
  // ==========================================
  const botonArriba = document.getElementById('botonArriba');
  if (botonArriba) {
    window.addEventListener('scroll', () => {
      botonArriba.classList.toggle('visible', window.scrollY > 600);
    });
    botonArriba.addEventListener('click', () => window.scrollTo({
      top: 0,
      behavior: 'smooth'
    }));
  }

  // ==========================================
  // 4. CARRUSEL AUTOMÁTICO
  // ==========================================
  const carrusel = document.querySelector('.carrusel-tarjetas');
  if (carrusel) {
    setInterval(() => {
      if (carrusel.scrollLeft + carrusel.clientWidth >= carrusel.scrollWidth) {
        carrusel.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        carrusel.scrollBy({ left: 250, behavior: 'smooth' });
      }
    }, 3000);
  }

  // ==========================================
  // 5. SLIDER DE PRODUCTOS DINÁMICOS
  // ==========================================
  const pistaSlider = document.getElementById("pistaSlider");
  const mensajeCargando = document.getElementById("mensajeCargando");
  const btnAnterior = document.getElementById("btnAnterior");
  const btnSiguiente = document.getElementById("btnSiguiente");
  const plantillaTarjeta = document.getElementById("plantillaTarjeta");

  let productos = [];
  let indiceActual = 0;
  let tarjetasVisibles = 3;
  const tarjetasAvance = 3;

  function calcularTarjetasVisibles() {
    const ancho = window.innerWidth;
    if (ancho <= 600) return 1;
    if (ancho <= 992) return 2;
    return 3;
  }

  function formatearPrecio(valor) {
    return "S/ " + Number(valor).toFixed(2);
  }

  function crearTarjeta(producto) {
    const nodo = plantillaTarjeta.content.cloneNode(true);
    const tarjeta = nodo.querySelector(".tarjeta-producto");

    const imagen = tarjeta.querySelector("[data-img]");
    imagen.src = producto.imagen
      ? `/static/img/productos/${producto.imagen}`
      : "/static/img/placeholder-producto.svg";
    imagen.alt = producto.nombre;

    tarjeta.querySelector("[data-marca]").textContent = producto.marca;
    tarjeta.querySelector("[data-nombre]").textContent = producto.nombre;
    tarjeta.querySelector("[data-precio-actual]").textContent = formatearPrecio(producto.precio);

    // `precio_anterior` y `descuento` no existen en el contrato de la API
    // (ver odd/tasks/port-diseno-tienda.md): quedan vacíos a propósito.
    const elPrecioAnterior = tarjeta.querySelector("[data-precio-anterior]");
    elPrecioAnterior.textContent = producto.precio_anterior ? formatearPrecio(producto.precio_anterior) : "";

    const elDescuento = tarjeta.querySelector("[data-descuento]");
    elDescuento.textContent = producto.descuento ? producto.descuento : "";

    // `es_viral` tampoco existe en el contrato: el badge queda siempre oculto.
    const badgeViral = tarjeta.querySelector("[data-badge-viral]");
    if (!producto.es_viral && badgeViral) {
      badgeViral.classList.add("oculto");
    }

    // Botón Favorito
    const botonFavorito = tarjeta.querySelector(".boton-favorito");
    if (botonFavorito) {
      botonFavorito.addEventListener("click", (e) => {
        e.stopPropagation();
        botonFavorito.classList.toggle("activo");
      });
    }

    // Botón Agregar al Carrito: es solo visual. El carrito está fuera de
    // alcance de este frontend (ver "Alcance autorizado" en
    // odd/tasks/port-diseno-tienda.md); solo evita que el clic dispare la
    // redirección de la tarjeta hacia el detalle del producto.
    const botonAgregar = tarjeta.querySelector(".btn-agregar-carrito");
    if (botonAgregar) {
      botonAgregar.addEventListener("click", (e) => {
        e.stopPropagation();
      });
    }

    // Redirección al hacer clic en toda la tarjeta
    tarjeta.addEventListener("click", () => {
      window.location.href = `/producto/${producto.id}`;
    });

    return tarjeta;
  }

  function renderizarProductos() {
    if (!pistaSlider) return;
    pistaSlider.innerHTML = "";
    productos.forEach((producto) => {
      const tarjeta = crearTarjeta(producto);
      pistaSlider.appendChild(tarjeta);
    });
  }

  function actualizarPosicionSlider() {
    if (!pistaSlider) return;
    const tarjeta = pistaSlider.querySelector(".tarjeta-producto");
    if (!tarjeta) return;

    const anchoTarjeta = tarjeta.getBoundingClientRect().width;
    const estiloGap = parseFloat(getComputedStyle(pistaSlider).gap) || 0;
    const desplazamiento = indiceActual * (anchoTarjeta + estiloGap);

    pistaSlider.style.transform = `translateX(-${desplazamiento}px)`;
    actualizarEstadoBotones();
  }

  function actualizarEstadoBotones() {
    if (btnAnterior) btnAnterior.disabled = indiceActual <= 0;
    if (btnSiguiente) btnSiguiente.disabled = indiceActual + tarjetasVisibles >= productos.length;
  }

  function irSiguiente() {
    const indiceMaximo = Math.max(productos.length - tarjetasVisibles, 0);
    indiceActual = Math.min(indiceActual + tarjetasAvance, indiceMaximo);
    actualizarPosicionSlider();
  }

  function irAnterior() {
    indiceActual = Math.max(indiceActual - tarjetasAvance, 0);
    actualizarPosicionSlider();
  }

  function manejarResize() {
    tarjetasVisibles = calcularTarjetasVisibles();
    const indiceMaximo = Math.max(productos.length - tarjetasVisibles, 0);
    if (indiceActual > indiceMaximo) {
      indiceActual = indiceMaximo;
    }
    actualizarPosicionSlider();
  }

  function cargarProductos() {
    if (!pistaSlider) return;
    try {
      // Patrón C (SSR): los productos ya llegaron renderizados por el
      // servidor en templates/inicio.html (bloque JSON `datos-productos`).
      // Antes esta función pedía /api/productos por fetch, una ruta que no
      // existe en este frontend (ver odd/tasks/port-diseno-tienda.md,
      // deuda abierta punto 5).
      const bloqueDatos = document.getElementById("datos-productos");
      if (!bloqueDatos) {
        throw new Error("No se encontró el bloque de datos de productos");
      }
      const datos = JSON.parse(bloqueDatos.textContent);

      productos = datos.slice(0, 4);

      if (mensajeCargando) mensajeCargando.remove();
      tarjetasVisibles = calcularTarjetasVisibles();
      renderizarProductos();
      actualizarPosicionSlider();
    } catch (error) {
      if (mensajeCargando) mensajeCargando.textContent = "Ocurrió un error al cargar los productos.";
      console.error(error);
    }
  }

  if (btnSiguiente) btnSiguiente.addEventListener("click", irSiguiente);
  if (btnAnterior) btnAnterior.addEventListener("click", irAnterior);
  window.addEventListener("resize", manejarResize);

  cargarProductos();
});