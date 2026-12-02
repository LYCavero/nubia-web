/* Carrito lateral y botones "Agregar al carrito".

   Todas las llamadas van a rutas proxy de nubia-web (mismo origen), que
   agregan el JWT guardado en la sesión de Flask. El token nunca llega a
   este archivo.

     GET    /carrito/datos             -> GET    /api/v1/cliente/carrito
     POST   /carrito/items             -> POST   /api/v1/cliente/carrito
     PUT    /carrito/items/<id>        -> PUT    /api/v1/cliente/carrito/items/<id>
     DELETE /carrito/items/<id>        -> DELETE /api/v1/cliente/carrito/items/<id>

   Si no hay sesión, las rutas responden 401 con `login_url` y se lleva al
   cliente a iniciar sesión. */
(function () {
  const ENVIO_GRATIS_DESDE = 150;

  const estado = { carrito: null, cargando: false };

  function el(id) { return document.getElementById(id); }

  function botonCarrito() { return el("btnAbrirCarrito"); }

  function haySesion() {
    const boton = botonCarrito();
    return boton && boton.dataset.conSesion === "si";
  }

  function urlLogin() {
    const boton = botonCarrito();
    const base = (boton && boton.dataset.loginUrl) || "/login";
    return `${base}?siguiente=${encodeURIComponent(location.pathname + location.search)}`;
  }

  function soles(valor) { return "S/ " + Number(valor || 0).toFixed(2); }

  // ---------------------------------------------------------------- avisos
  let temporizadorAviso = null;
  function avisar(mensaje, tipo = "exito") {
    const aviso = el("avisoFlotante");
    if (!aviso) return;
    aviso.textContent = mensaje;
    aviso.className = `aviso-flotante visible aviso-flotante--${tipo}`;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => { aviso.className = "aviso-flotante"; }, 3000);
  }

  function pedirLogin(mensaje) {
    avisar(mensaje || "Inicia sesión para usar tu carrito.", "info");
    setTimeout(() => { location.href = urlLogin(); }, 1200);
  }

  // ----------------------------------------------------------------- red
  async function llamar(metodo, url, cuerpo) {
    const opciones = { method: metodo, headers: { Accept: "application/json" }, credentials: "same-origin" };
    if (cuerpo !== undefined) {
      opciones.headers["Content-Type"] = "application/json";
      opciones.body = JSON.stringify(cuerpo);
    }
    let respuesta;
    try {
      respuesta = await fetch(url, opciones);
    } catch (e) {
      return { ok: false, mensaje: "No pudimos conectar con la tienda. Revisa tu conexión." };
    }
    let datos = {};
    try { datos = await respuesta.json(); } catch (e) { datos = {}; }
    if (respuesta.status === 401) {
      return { ok: false, sinSesion: true, mensaje: datos.mensaje };
    }
    if (!respuesta.ok || !datos.ok) {
      return { ok: false, mensaje: datos.mensaje || "No pudimos actualizar tu carrito. Intenta nuevamente." };
    }
    return datos;
  }

  // -------------------------------------------------------------- dibujo
  function actualizarContador(carrito) {
    const contador = el("cart-count");
    if (contador) contador.textContent = carrito ? carrito.cantidad_total : 0;
  }

  function dibujarVacio(cuerpo, texto, enlace) {
    cuerpo.innerHTML = "";
    const caja = document.createElement("div");
    caja.className = "carrito-vacio";
    caja.innerHTML = '<div class="icono-bolsa">🛍️</div><p class="txt-mi-carrito">Tu bolsa está vacía</p>';
    const aviso = document.createElement("p");
    aviso.className = "txt-aviso";
    aviso.textContent = texto;
    caja.appendChild(aviso);
    if (enlace) {
      const a = document.createElement("a");
      a.className = "btn-ir-compras";
      a.href = enlace.href;
      a.textContent = enlace.texto;
      caja.appendChild(a);
    }
    cuerpo.appendChild(caja);
  }

  function crearFila(item) {
    const fila = document.createElement("div");
    fila.className = "carrito-item";
    fila.dataset.idProducto = item.id_producto;

    const imagen = document.createElement("img");
    imagen.className = "carrito-item__imagen";
    imagen.src = item.imagen;
    imagen.alt = item.nombre;
    imagen.addEventListener("error", () => { imagen.src = "/static/img/placeholder-producto.svg"; }, { once: true });

    const info = document.createElement("div");
    info.className = "carrito-item__info";
    const nombre = document.createElement("a");
    nombre.className = "carrito-item__nombre";
    nombre.href = item.url;
    nombre.textContent = item.nombre;
    const precio = document.createElement("p");
    precio.className = "carrito-item__precio";
    precio.textContent = soles(item.precio);

    const selector = document.createElement("div");
    selector.className = "carrito-item__cantidad";
    const menos = document.createElement("button");
    menos.type = "button";
    menos.textContent = "−";
    menos.setAttribute("aria-label", "Quitar una unidad");
    menos.dataset.accionCarrito = "restar";
    const valor = document.createElement("span");
    valor.textContent = item.cantidad;
    valor.dataset.prueba = "cantidad-carrito";
    const mas = document.createElement("button");
    mas.type = "button";
    mas.textContent = "+";
    mas.setAttribute("aria-label", "Agregar una unidad");
    mas.dataset.accionCarrito = "sumar";
    selector.append(menos, valor, mas);

    info.append(nombre, precio, selector);

    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.className = "carrito-item__quitar";
    quitar.innerHTML = "&times;";
    quitar.setAttribute("aria-label", `Eliminar ${item.nombre}`);
    quitar.dataset.accionCarrito = "eliminar";

    fila.append(imagen, info, quitar);
    return fila;
  }

  function dibujar() {
    const cuerpo = el("carritoBody");
    const resumen = el("carritoResumen");
    const botonCheckout = el("btnCheckout");
    const carrito = estado.carrito;
    actualizarContador(carrito);
    if (!cuerpo) return;

    if (!haySesion()) {
      dibujarVacio(cuerpo, "Inicia sesión para ver y guardar tu carrito.", { href: urlLogin(), texto: "Iniciar sesión" });
      if (resumen) resumen.hidden = true;
      if (botonCheckout) botonCheckout.hidden = true;
      return;
    }
    if (!carrito || !carrito.items.length) {
      dibujarVacio(cuerpo, "Explora nuestras categorías y descubre tus favoritos.", { href: "/#categorias", texto: "Ir a comprar" });
      if (resumen) resumen.hidden = true;
      if (botonCheckout) botonCheckout.hidden = true;
      actualizarEnvio(0);
      return;
    }

    cuerpo.innerHTML = "";
    carrito.items.forEach((item) => cuerpo.appendChild(crearFila(item)));
    if (resumen) {
      resumen.hidden = false;
      resumen.innerHTML = "";
      const fila = document.createElement("div");
      fila.className = "fila-resumen total";
      fila.innerHTML = "<span>Subtotal:</span>";
      const monto = document.createElement("span");
      monto.textContent = soles(carrito.subtotal);
      fila.appendChild(monto);
      const nota = document.createElement("p");
      nota.className = "nota-resumen";
      nota.textContent = "El IGV se calcula en el checkout.";
      resumen.append(fila, nota);
    }
    if (botonCheckout) botonCheckout.hidden = false;
    actualizarEnvio(carrito.subtotal);
  }

  function actualizarEnvio(subtotal) {
    const barra = el("progresoEnvio");
    const texto = el("textoEnvioGratis");
    if (barra) barra.style.width = Math.min(100, (subtotal / ENVIO_GRATIS_DESDE) * 100) + "%";
    if (texto) {
      texto.textContent = subtotal >= ENVIO_GRATIS_DESDE
        ? "¡Tienes envío gratis!"
        : `Te faltan ${soles(ENVIO_GRATIS_DESDE - subtotal)} para el envío gratis`;
    }
  }

  // ---------------------------------------------------------- acciones
  async function cargar() {
    if (!haySesion()) { dibujar(); return; }
    estado.cargando = true;
    const datos = await llamar("GET", "/carrito/datos");
    estado.cargando = false;
    if (datos.sinSesion) { estado.carrito = null; dibujar(); return; }
    if (!datos.ok) {
      const cuerpo = el("carritoBody");
      if (cuerpo) dibujarVacio(cuerpo, datos.mensaje, null);
      return;
    }
    estado.carrito = datos.carrito;
    dibujar();
  }

  function aplicar(datos, mensajeExito) {
    if (datos.sinSesion) { pedirLogin(datos.mensaje); return false; }
    if (!datos.ok) { avisar(datos.mensaje, "error"); return false; }
    if (datos.carrito) estado.carrito = datos.carrito;
    dibujar();
    document.dispatchEvent(new CustomEvent("nubia:carrito-actualizado", { detail: estado.carrito }));
    if (mensajeExito) avisar(mensajeExito, "exito");
    return true;
  }

  async function agregar(idProducto, cantidad = 1, boton = null) {
    if (!haySesion()) { pedirLogin("Inicia sesión para agregar productos a tu carrito."); return false; }
    if (boton) { boton.disabled = true; boton.classList.add("cargando"); }
    const datos = await llamar("POST", "/carrito/items", { id_producto: Number(idProducto), cantidad: Number(cantidad) });
    if (boton) { boton.disabled = false; boton.classList.remove("cargando"); }
    const ok = aplicar(datos, null);
    if (ok) {
      const item = (estado.carrito && estado.carrito.items || []).find((i) => String(i.id_producto) === String(idProducto));
      avisar(item ? `Agregaste "${item.nombre}" a tu carrito ✓` : "Producto agregado a tu carrito ✓", "exito");
      if (boton) {
        const original = boton.dataset.textoOriginal || boton.innerHTML;
        boton.dataset.textoOriginal = original;
        boton.classList.add("agregado");
        boton.textContent = "¡Agregado! ✓";
        setTimeout(() => { boton.innerHTML = original; boton.classList.remove("agregado"); }, 1800);
      }
      abrir();
    }
    return ok;
  }

  async function actualizar(idProducto, cantidad) {
    if (cantidad < 1) return eliminar(idProducto);
    return aplicar(await llamar("PUT", `/carrito/items/${idProducto}`, { cantidad }), null);
  }

  async function eliminar(idProducto) {
    return aplicar(await llamar("DELETE", `/carrito/items/${idProducto}`), "Producto eliminado del carrito.");
  }

  function abrir() {
    const lateral = el("carritoLateral");
    const overlay = el("overlay");
    if (!lateral) return;
    lateral.classList.add("abierto");
    lateral.setAttribute("aria-hidden", "false");
    if (overlay) overlay.classList.add("activo");
    document.body.style.overflow = "hidden";
  }

  function cerrar() {
    const lateral = el("carritoLateral");
    const overlay = el("overlay");
    if (!lateral) return;
    lateral.classList.remove("abierto");
    lateral.setAttribute("aria-hidden", "true");
    if (overlay) overlay.classList.remove("activo");
    document.body.style.overflow = "";
  }

  // --------------------------------------------------------- eventos
  document.addEventListener("click", (e) => {
    const botonAgregar = e.target.closest("[data-agregar-carrito]");
    if (botonAgregar) {
      e.preventDefault();
      e.stopPropagation();
      let cantidad = 1;
      const origen = botonAgregar.dataset.cantidadDesde && document.querySelector(botonAgregar.dataset.cantidadDesde);
      if (origen) cantidad = parseInt(origen.textContent || origen.value, 10) || 1;
      agregar(botonAgregar.dataset.agregarCarrito, cantidad, botonAgregar);
      return;
    }

    if (e.target.closest("#btnAbrirCarrito")) {
      // Sin JavaScript el enlace lleva al checkout; con JavaScript abre el lateral.
      if (el("carritoLateral")) {
        e.preventDefault();
        abrir();
        cargar();
      }
      return;
    }

    if (e.target.closest("#btnCerrarCarrito") || e.target === el("overlay")) {
      cerrar();
      return;
    }

    const accion = e.target.closest("[data-accion-carrito]");
    if (accion) {
      const fila = accion.closest("[data-id-producto]");
      if (!fila || !estado.carrito) return;
      const id = fila.dataset.idProducto;
      const item = estado.carrito.items.find((i) => String(i.id_producto) === String(id));
      if (!item) return;
      if (accion.dataset.accionCarrito === "sumar") actualizar(id, item.cantidad + 1);
      else if (accion.dataset.accionCarrito === "restar") actualizar(id, item.cantidad - 1);
      else eliminar(id);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrar();
  });

  document.addEventListener("DOMContentLoaded", () => {
    cerrar();
    if (haySesion()) cargar(); else dibujar();
  });

  window.NubiaCarrito = { agregar, actualizar, eliminar, cargar, abrir, cerrar, avisar, pedirLogin };
})();
