/* Checkout, paso 1: cambiar cantidades y eliminar productos (HU10).
   Usa las rutas proxy de nubia-web (PUT/DELETE /carrito/items/<id>) y luego
   recarga la página para que los montos vuelvan a calcularse en el servidor. */
document.addEventListener("DOMContentLoaded", () => {
  const lista = document.getElementById("lista-productos");
  const aviso = document.getElementById("avisoCheckout");
  if (!lista) return;

  function avisar(mensaje) {
    if (!aviso) return;
    aviso.textContent = mensaje;
    aviso.className = "aviso-flotante visible aviso-flotante--error";
    setTimeout(() => { aviso.className = "aviso-flotante"; }, 3200);
  }

  async function enviar(metodo, idProducto, cuerpo) {
    const opciones = { method: metodo, headers: { Accept: "application/json" }, credentials: "same-origin" };
    if (cuerpo) {
      opciones.headers["Content-Type"] = "application/json";
      opciones.body = JSON.stringify(cuerpo);
    }
    try {
      const respuesta = await fetch(`/carrito/items/${idProducto}`, opciones);
      const datos = await respuesta.json().catch(() => ({}));
      if (respuesta.status === 401) {
        location.href = datos.login_url || "/login";
        return;
      }
      if (!respuesta.ok || !datos.ok) {
        avisar(datos.mensaje || "No pudimos actualizar tu carrito.");
        return;
      }
      location.reload();
    } catch (e) {
      avisar("No pudimos conectar con la tienda. Revisa tu conexión.");
    }
  }

  lista.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-accion]");
    if (!boton) return;
    const fila = boton.closest("[data-producto-id]");
    const id = fila.dataset.productoId;
    const cantidad = parseInt(fila.dataset.cantidad, 10) || 1;
    fila.style.opacity = "0.5";
    if (boton.dataset.accion === "sumar") enviar("PUT", id, { cantidad: cantidad + 1 });
    else if (boton.dataset.accion === "restar" && cantidad > 1) enviar("PUT", id, { cantidad: cantidad - 1 });
    else enviar("DELETE", id);
  });
});
