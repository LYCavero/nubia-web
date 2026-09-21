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
    imagen.src = `/static/img/productos/${producto.imagen}`;
    imagen.alt = producto.nombre;

    tarjeta.querySelector("[data-marca]").textContent = producto.marca;
    tarjeta.querySelector("[data-nombre]").textContent = producto.nombre;
    tarjeta.querySelector("[data-precio-actual]").textContent = formatearPrecio(producto.precio_actual);

    const elPrecioAnterior = tarjeta.querySelector("[data-precio-anterior]");
    elPrecioAnterior.textContent = producto.precio_anterior ? formatearPrecio(producto.precio_anterior) : "";

    const elDescuento = tarjeta.querySelector("[data-descuento]");
    elDescuento.textContent = producto.descuento ? producto.descuento : "";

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

    // Botón Agregar al Carrito Dinámico
    const botonAgregar = tarjeta.querySelector(".btn-agregar-carrito");
    if (botonAgregar) {
      botonAgregar.addEventListener("click", (e) => {
        e.stopPropagation(); 

        fetch('/api/carrito/agregar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id_producto: producto.id_producto,
            cantidad: 1
          })
        })
        .then(response => response.json())
        .then(data => {
          if (data.status === 'success') {
            const index = carritoItems.findIndex(item => item.id_producto === producto.id_producto);
            if (index !== -1) {
              carritoItems[index].cantidad += 1;
            } else {
              carritoItems.push({
                id_producto: producto.id_producto,
                nombre: producto.nombre,
                precio: producto.precio_actual,
                imagen: producto.imagen,
                cantidad: 1
              });
            }

            actualizarCarritoUI();

            const carritoLat = document.getElementById('carritoLateral');
            const overlayLat = document.getElementById('overlay');
            if (carritoLat) carritoLat.classList.add('abierto');
            if (overlayLat) overlayLat.classList.add('activo');
          }
        })
        .catch(error => console.error('Error al guardar en la BD:', error));
      });
    }

    // Redirección al hacer clic en toda la tarjeta
    tarjeta.addEventListener("click", () => {
      window.location.href = `/producto/${producto.id_producto}`;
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

  async function cargarProductos() {
    if (!pistaSlider) return;
    try {
      const respuesta = await fetch("/api/productos");
      if (!respuesta.ok) {
        throw new Error("No se pudo obtener la lista de productos");
      }
      const datos = await respuesta.json();
      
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

  // ==========================================
  // 6. SINCRONIZACIÓN INICIAL DEL CARRITO
  // ==========================================
fetch('/api/carrito/obtener')
    .then(res => res.json())
    .then(data => {
      carritoItems = Array.isArray(data) ? data : [];
      actualizarCarritoUI();
      
      // Forzar que el carrito nazca cerrado tras sincronizar
      const carrito = document.getElementById('carritoLateral');
      const overlay = document.getElementById('overlay');
      if (carrito) carrito.classList.remove('abierto');
      if (overlay) overlay.classList.remove('activo');
    })
    .catch(error => console.error("Error al sincronizar el carrito:", error));
});

// ==========================================
// 7. VARIABLES Y FUNCIONES GLOBALES DEL CARRITO
// ==========================================
carritoItems = [];

function actualizarCarritoUI() {
  const contadorCarrito = document.querySelector("#cart-count");
  if (contadorCarrito) {
    let totalItems = carritoItems.reduce((acc, item) => acc + item.cantidad, 0);
    contadorCarrito.textContent = totalItems;
  }

  // Buscamos o creamos un contenedor específico para los productos dentro del body del carrito
  const carritoBody = document.querySelector(".carrito-body");
  if (carritoBody) {
    // Si el carrito está vacío
    if (carritoItems.length === 0) {
      carritoBody.innerHTML = `
        <div class="carrito-vacio">
          <div class="icono-bolsa">🛍️</div>
          <p class="txt-mi-carrito">Tu bolsa está vacía</p>
          <p class="txt-aviso">¿No sabes qué elegir?</p>
          <small>Explora nuestras categorías y descubre tus favoritos.</small>
          <button class="btn-ir-compras" onclick="cerrarCarrito()">Ir a comprar</button>
        </div>
      `;
    } else {
      let htmlProductos = '';
      carritoItems.forEach(item => {
        htmlProductos += `
          <div class="carrito-item" style="display: flex; align-items: flex-start; gap: 12px; margin-bottom: 20px; border-bottom: 1px solid #f0f0f0; padding-bottom: 15px; width: 100%; position: relative;">
            <img src="/static/img/productos/${item.imagen}" alt="${item.nombre}" style="width: 75px; height: 75px; object-fit: contain; background: #f9f9f9; border-radius: 6px; padding: 4px; flex-shrink: 0;">
            <div style="flex-grow: 1; text-align: left; padding-right: 15px;">
              <p style="font-size: 13px; font-weight: 500; margin: 0 0 6px 0; color: #222; line-height: 1.3;">${item.nombre}</p>
              <p style="font-size: 14px; font-weight: 700; color: #111; margin: 0 0 10px 0;">S/ ${Number(item.precio).toFixed(2)}</p>
              <div style="display: inline-flex; align-items: center; border: 1px solid #ddd; border-radius: 4px; overflow: hidden;">
                <button type="button" onclick="cambiarCantidad(${item.id_producto}, -1)" style="background:#fff; border:none; width:26px; height:26px; cursor:pointer; font-weight:600; font-size:14px; color:#555;">−</button>
                <span style="font-size: 13px; padding: 0 10px; font-weight: 600; color: #333;">${item.cantidad}</span>
                <button type="button" onclick="cambiarCantidad(${item.id_producto}, 1)" style="background:#fff; border:none; width:26px; height:26px; cursor:pointer; font-weight:600; font-size:14px; color:#555;">+</button>
              </div>
            </div>
            <button type="button" onclick="eliminarProducto(${item.id_producto})" style="background:none; border:none; font-size:18px; cursor:pointer; color:#888; position: absolute; top: 0; right: 0; padding: 0; line-height: 1;">&times;</button>
          </div>
        `;
      });
      carritoBody.innerHTML = htmlProductos;
    }
  }

  // Actualizar resumen de precios
  const resumen = document.getElementById('carritoResumen');
  if (resumen) {
    let subtotal = carritoItems.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
    resumen.style.display = carritoItems.length > 0 ? 'block' : 'none';
    resumen.innerHTML = `
      <div class="fila-resumen"><span>Subtotal:</span> <span>S/ ${subtotal.toFixed(2)}</span></div>
      <div class="fila-resumen"><span>Descuentos:</span> <span>-S/ 0.00</span></div>
      <div class="fila-resumen total"><span>Total:</span> <span>S/ ${subtotal.toFixed(2)}</span></div>
    `;
  }
}

// Función auxiliar para cerrar el carrito por código si se necesita
function cerrarCarrito() {
  const carrito = document.getElementById('carritoLateral');
  const overlay = document.getElementById('overlay');
  if (carrito) carrito.classList.remove('abierto');
  if (overlay) overlay.classList.remove('activo');
}

function cambiarCantidad(id, cambio) {
  const item = carritoItems.find(i => i.id_producto === id);
  if (item) {
    item.cantidad += cambio;
    if (item.cantidad <= 0) {
      carritoItems = carritoItems.filter(i => i.id_producto !== id);
    }
    actualizarCarritoUI();
  }
}

function eliminarProducto(id) {
  carritoItems = carritoItems.filter(i => i.id_producto !== id);
  actualizarCarritoUI();
}

function agregarAlCarritoEstatico(id, nombre, precio, imagen) {
  const index = carritoItems.findIndex(item => item.id_producto === id);
  
  if (index !== -1) {
    carritoItems[index].cantidad += 1;
  } else {
    carritoItems.push({
      id_producto: id,
      nombre: nombre,
      precio: precio,
      imagen: imagen,
      cantidad: 1
    });
  }
  
  actualizarCarritoUI();

  const carrito = document.getElementById('carritoLateral');
  const overlay = document.getElementById('overlay');
  if (carrito) carrito.classList.add('abierto');
  if (overlay) overlay.classList.add('activo');
}

// ==========================================
// 8. APERTURA Y CIERRE GLOBAL DEL CARRITO LATERAL
// ==========================================
document.addEventListener('click', function(event) {
  const btnAbrir = event.target.closest('#btnAbrirCarrito');
  const btnCerrar = event.target.closest('#btnCerrarCarrito') || event.target.closest('.btn-cerrar');
  const overlay = document.getElementById('overlay');
  const carrito = document.getElementById('carritoLateral');

  if (btnAbrir) {
    event.preventDefault();
    if (carrito) carrito.classList.add('abierto');
    if (overlay) overlay.classList.add('activo');
  }

  if (btnCerrar || event.target === overlay) {
    if (carrito) carrito.classList.remove('abierto');
    if (overlay) overlay.classList.remove('activo');
  }
});

// Asegurar que el carrito inicie cerrado al cargar la página
document.addEventListener("DOMContentLoaded", () => {
  const carrito = document.getElementById('carritoLateral');
  const overlay = document.getElementById('overlay');
  if (carrito) carrito.classList.remove('abierto');
  if (overlay) overlay.classList.remove('activo');
});