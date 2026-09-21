document.addEventListener("DOMContentLoaded", () => {
  dibujarBrochas();
  document.querySelectorAll(".acordeon__cabecera").forEach((boton) => {
    boton.addEventListener("click", () => {
      boton.closest(".acordeon__item").classList.toggle("abierto");
    });
  });
  const sidebar = document.querySelector(".sidebar");
  const fondoOscuro = document.createElement("div");
  fondoOscuro.className = "fondo-oscuro";
  document.body.appendChild(fondoOscuro);

  const botonMovil = document.createElement("button");
  botonMovil.className = "btn-filtros-movil";
  botonMovil.innerHTML = "&#9776; Filtrar por";
  document.querySelector(".encabezado-pagina").insertAdjacentElement("afterend", botonMovil);

  function abrirSidebar() {
    sidebar.classList.add("visible");
    fondoOscuro.classList.add("visible");
  }
  function cerrarSidebar() {
    sidebar.classList.remove("visible");
    fondoOscuro.classList.remove("visible");
  }
  botonMovil.addEventListener("click", abrirSidebar);
  fondoOscuro.addEventListener("click", cerrarSidebar);

  const listaCategorias = document.getElementById("lista-categorias");

  listaCategorias.addEventListener("submit", async (e) => {
    const form = e.target.closest(".form-agregar-opcion");
    if (!form) return;
    e.preventDefault();

    const catId = form.dataset.cat;
    const input = form.querySelector(".input-nueva-opcion");
    const opcion = input.value.trim();
    if (!opcion) return;

    const resp = await fetch(`/api/categorias/${catId}/opciones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opcion }),
    });

    if (resp.ok) {
      agregarOpcionAlDOM(catId, opcion);
      input.value = "";
    }
  });

  listaCategorias.addEventListener("click", async (e) => {
    const boton = e.target.closest(".btn-quitar-opcion");
    if (!boton) return;

    const catId = boton.dataset.cat;
    const opcion = boton.dataset.opcion;

    const resp = await fetch(
      `/api/categorias/${catId}/opciones/${encodeURIComponent(opcion)}`,
      { method: "DELETE" }
    );

    if (resp.ok) {
      boton.closest("li").remove();
      aplicarFiltros(); // por si esa opción estaba marcada
    }
  });

  function agregarOpcionAlDOM(catId, opcion) {
    const item = listaCategorias.querySelector(`.acordeon__item[data-cat-id="${catId}"]`);
    const ul = item.querySelector(".lista-opciones");

    const li = document.createElement("li");
    li.innerHTML = `
      <label>
        <input type="checkbox" class="chk-filtro" data-cat="${catId}" value="${opcion}">
        <span>${opcion}</span>
      </label>
      <button class="btn-quitar-opcion" title="Eliminar esta opción" data-cat="${catId}" data-opcion="${opcion}">&times;</button>
    `;
    ul.appendChild(li);
  }


  document.getElementById("form-nueva-categoria").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("input-nueva-categoria");
    const nombre = input.value.trim();
    if (!nombre) return;

    const resp = await fetch("/api/categorias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre }),
    });

    if (resp.ok) {
      const cat = await resp.json();
      const div = document.createElement("div");
      div.className = "acordeon__item abierto";
      div.dataset.catId = cat.id;
      div.innerHTML = `
        <button class="acordeon__cabecera" type="button">
          <span>${cat.nombre}</span>
          <svg class="acordeon__flecha" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="acordeon__contenido">
          <ul class="lista-opciones"></ul>
          <form class="form-agregar-opcion" data-cat="${cat.id}">
            <input type="text" placeholder="Agregar opción…" class="input-nueva-opcion" maxlength="40">
            <button type="submit" class="btn-agregar-opcion" title="Agregar opción">+</button>
          </form>
        </div>
      `;
      div.querySelector(".acordeon__cabecera").addEventListener("click", () => {
        div.classList.toggle("abierto");
      });
      listaCategorias.appendChild(div);
      input.value = "";
    }
  });

 
  const grilla = document.getElementById("grilla-productos");
  const contador = document.getElementById("contador-resultados");
  const sinResultados = document.getElementById("sin-resultados");
  const ordenSelect = document.getElementById("orden-select");
  const buscador = document.getElementById("buscador");
  const btnBuscar = document.getElementById("btn-buscar");
  const btnLimpiar = document.getElementById("btn-limpiar");

  let temporizadorBusqueda = null;

  listaCategorias.addEventListener("change", (e) => {
    if (e.target.classList.contains("chk-filtro")) aplicarFiltros();
  });
  ordenSelect.addEventListener("change", aplicarFiltros);
  btnBuscar.addEventListener("click", aplicarFiltros);
  buscador.addEventListener("input", () => {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(aplicarFiltros, 350);
  });
  btnLimpiar.addEventListener("click", () => {
    document.querySelectorAll(".chk-filtro:checked").forEach((c) => (c.checked = false));
    buscador.value = "";
    ordenSelect.value = "relevancia";
    aplicarFiltros();
  });

  async function aplicarFiltros() {
    const params = new URLSearchParams();

    document
      .querySelectorAll('.chk-filtro[data-cat="marca"]:checked')
      .forEach((chk) => params.append("marca", chk.value));

    const ofertasMarcadas = document.querySelector('.chk-filtro[data-cat="ofertas"][value="En descuento"]');
    if (ofertasMarcadas && ofertasMarcadas.checked) params.append("ofertas", "1");

    if (buscador.value.trim()) params.append("q", buscador.value.trim());
    params.append("orden", ordenSelect.value);

    grilla.classList.add("cargando");
    const resp = await fetch(`/api/productos?${params.toString()}`);
    const data = await resp.json();
    renderizarProductos(data.productos);
    contador.textContent = data.total;
    sinResultados.classList.toggle("oculto", data.total !== 0);
  }

  function renderizarProductos(productos) {
    grilla.innerHTML = "";
    productos.forEach((p) => {
      const art = document.createElement("article");
      art.className = "tarjeta";
      art.dataset.marca = p.marca;
      art.dataset.precio = p.precio;

      const etiqueta = p.etiqueta
        ? `<span class="tarjeta__etiqueta">${p.etiqueta}</span>`
        : "";
      const anterior = p.precio_anterior
        ? `<span class="precio-anterior">S/ ${p.precio_anterior.toFixed(2)}</span>
           <span class="precio-descuento">-${p.descuento}%</span>`
        : "";

      art.innerHTML = `
        <div class="tarjeta__imagen" style="--color-producto: ${p.color};">
          ${etiqueta}
          <button class="tarjeta__favorito" aria-label="Agregar a favoritos">
            <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.7 4.5c2 0 3.4 1 4.3 2.3.9-1.3 2.3-2.3 4.3-2.3 3.7 0 5.3 3.8 3.7 7.3C19.5 16.4 12 21 12 21z"/></svg>
          </button>
          <div class="tarjeta__icono icono-${p.icono}"></div>
        </div>
        <div class="tarjeta__info">
          <p class="tarjeta__marca">${p.marca}</p>
          <p class="tarjeta__nombre">${p.nombre}</p>
          <div class="tarjeta__precios">
            <span class="precio-actual">S/ ${p.precio.toFixed(2)}</span>
            ${anterior}
          </div>
          <button class="btn-anadir">
            <svg viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 2h3l2.6 12.6a2 2 0 0 0 2 1.4h8.8a2 2 0 0 0 2-1.6L22 6H6"/></svg>
            Añadir
          </button>
        </div>
      `;
      grilla.appendChild(art);
    });
  }


  document.body.addEventListener("click", (e) => {
    const fav = e.target.closest(".tarjeta__favorito");
    if (fav) {
      fav.classList.toggle("activo");
      return;
    }
    const anadir = e.target.closest(".btn-anadir");
    if (anadir) {
      const original = anadir.innerHTML;
      anadir.classList.add("agregado");
      anadir.innerHTML = "✓ Añadido";
      setTimeout(() => {
        anadir.classList.remove("agregado");
        anadir.innerHTML = original;
      }, 1200);
    }
  });

  
  function dibujarBrochas() {
    const grupo = document.getElementById("brochas");
    if (!grupo) return;
    const NS = "http://www.w3.org/2000/svg";
    const colores = ["#e0176c", "#e8437f", "#f06f92", "#f89ba6", "#ff8fb3"];

    colores.forEach((color, i) => {
      const x = 120 + i * 70;
      const angulo = -18 + i * 9;

      const g = document.createElementNS(NS, "g");
      g.setAttribute("transform", `translate(${x} 190) rotate(${angulo})`);

      const mango = document.createElementNS(NS, "rect");
      mango.setAttribute("x", -9);
      mango.setAttribute("y", -10);
      mango.setAttribute("width", 18);
      mango.setAttribute("height", 130);
      mango.setAttribute("rx", 9);
      mango.setAttribute("fill", color);
      g.appendChild(mango);

      const pelo = document.createElementNS(NS, "ellipse");
      pelo.setAttribute("cx", 0);
      pelo.setAttribute("cy", -40);
      pelo.setAttribute("rx", 20);
      pelo.setAttribute("ry", 46);
      pelo.setAttribute("fill", "#d9d9d9");
      g.appendChild(pelo);

      const punta = document.createElementNS(NS, "ellipse");
      punta.setAttribute("cx", 0);
      punta.setAttribute("cy", -66);
      punta.setAttribute("rx", 13);
      punta.setAttribute("ry", 22);
      punta.setAttribute("fill", "#bdbdbd");
      g.appendChild(punta);

      grupo.appendChild(g);
    });
  }
});
