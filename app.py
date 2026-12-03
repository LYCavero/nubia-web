"""Aplicación Flask del frontend público de Nubia.

Patrón C: el propio proceso Flask llama a la API del backend con la
librería ``requests`` desde el lado del servidor (ver ``api.py``) y pasa
los datos ya resueltos al contexto de las plantillas Jinja (SSR). El
navegador solo usa ``fetch`` contra rutas de este mismo servidor para el
carrito, el autocompletado del buscador y la confirmación del pedido; esas
rutas son proxies que agregan el JWT del cliente, guardado en la sesión de
Flask (cookie firmada y ``HttpOnly``), de modo que el token nunca llega al
JavaScript.
"""

import os
from datetime import date
import re
import secrets
import unicodedata
import warnings
from functools import wraps

from dotenv import load_dotenv
from flask import (
    Flask,
    Response,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)

import formularios
from api import MENSAJE_NO_DISPONIBLE, consultar_api, descargar_api, llamar_api

load_dotenv()

app = Flask(__name__)

_clave = os.environ.get("SECRET_KEY", "")
if not _clave:
    # Sin SECRET_KEY la sesión no puede firmarse. Para no romper el arranque
    # en desarrollo se usa una clave aleatoria temporal: las sesiones se
    # pierden al reiniciar. En cualquier despliegue SECRET_KEY va en el .env.
    warnings.warn("SECRET_KEY no está definida en .env: se usa una clave temporal.")
    _clave = secrets.token_hex(32)

app.config.update(
    SECRET_KEY=_clave,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
)

MENSAJE_PRODUCTO_NO_ENCONTRADO = "No encontramos el producto que buscas."
MENSAJE_CATEGORIA_NO_ENCONTRADA = "No encontramos la categoría que buscas."
MENSAJE_SESION_VENCIDA = "Tu sesión expiró. Vuelve a iniciar sesión."
MENSAJE_INICIA_SESION = "Inicia sesión para continuar."

# Regla de envío de Abel, solo informativa en la interfaz: el backend no
# cobra envío y el total del pedido lo calcula la API (subtotal + IGV).
ENVIO_GRATIS_DESDE = 150.0
COSTO_ENVIO = 10.0
TASA_IGV = 0.18

# Imágenes de las categorías del diseño de Abel; se asignan en orden.
IMAGENES_CATEGORIAS = [
    f"img/categorias/maquillaje/categorias_generales/imagen_{n}_categoria.png"
    for n in range(1, 7)
]
# Categorías de respaldo si la API todavía no expone /public/categorias:
# siguen siendo clicables (OBS-06) y llevan a la búsqueda por nombre.
CATEGORIAS_RESPALDO = [
    "Maquillaje",
    "Cuidado Facial",
    "Cabello",
    "Accesorios",
    "Fragancias",
    "Cuidado Corporal",
]

PATRON_CODIGO_RECLAMO = re.compile(r"^[A-Za-z0-9-]{1,40}$")


# ---------------------------------------------------------------------------
# Utilidades de presentación
# ---------------------------------------------------------------------------


def _numero(valor):
    try:
        return float(valor)
    except (TypeError, ValueError):
        return 0.0


@app.template_filter("soles")
def filtro_soles(valor):
    """Formatea un monto como ``S/ 12.30``; tolera ``None`` y textos numéricos."""
    return f"S/ {_numero(valor):.2f}"


def url_imagen_producto(producto):
    """URL de la imagen de un producto, con placeholder si no tiene.

    Usa ``imagen_url``, que la API ya resuelve (Cloudinary o estático del
    backend). Si falta pero ``imagen`` es un nombre de archivo legacy, usa
    la copia local de ``static/img/productos``. Nunca concatena ``None``.
    """
    producto = producto or {}
    if producto.get("imagen_url"):
        return producto["imagen_url"]
    imagen = producto.get("imagen")
    if imagen and "/" not in imagen and "\\" not in imagen:
        return url_for("static", filename=f"img/productos/{imagen}")
    return url_for("static", filename="img/placeholder-producto.svg")


@app.context_processor
def contexto_global():
    usuario = None
    if session.get("token"):
        usuario = {
            "nombre": session.get("nombre") or "cliente",
            "puntos": session.get("puntos"),
        }
    return {
        "usuario": usuario,
        "url_imagen_producto": url_imagen_producto,
        "ENVIO_GRATIS_DESDE": ENVIO_GRATIS_DESDE,
    }


def _sin_tildes(texto):
    normal = unicodedata.normalize("NFKD", texto or "")
    return "".join(c for c in normal if not unicodedata.combining(c)).lower()


def _filtrar_por_texto(productos, texto):
    """Filtro defensivo por nombre o marca.

    El contrato dice que ``GET /public/productos?q=`` ya filtra; si el
    backend todavía ignora el parámetro, esto evita mostrar el catálogo
    entero como "resultado".
    """
    buscado = _sin_tildes(texto)
    return [
        p
        for p in productos
        if buscado in _sin_tildes(p.get("nombre")) or buscado in _sin_tildes(p.get("marca"))
    ]


def _id_de(registro, *claves):
    for clave in claves:
        if isinstance(registro, dict) and registro.get(clave) is not None:
            return registro.get(clave)
    return None


def _normalizar_lista(datos, *claves_id):
    """Lista de ``{id, nombre}`` a partir de categorías o marcas de la API."""
    lista = []
    for registro in datos or []:
        identificador = _id_de(registro, *claves_id)
        if identificador is None:
            continue
        lista.append({"id": identificador, "nombre": registro.get("nombre") or ""})
    return lista


def _categorias():
    datos, error, _ = consultar_api("/public/categorias")
    if error:
        return None
    return _normalizar_lista(datos, "id", "id_categoria")


def _marcas():
    datos, error, _ = consultar_api("/public/marcas")
    if error:
        return []
    return _normalizar_lista(datos, "id", "id_marca")


def _destino_seguro(destino):
    """Solo rutas internas: evita redirecciones abiertas con ``?siguiente=``."""
    if destino and destino.startswith("/") and not destino.startswith("//"):
        return destino
    return url_for("inicio")


# ---------------------------------------------------------------------------
# Sesión del cliente
# ---------------------------------------------------------------------------


def _token():
    return session.get("token")


def _cerrar_sesion_vencida():
    session.clear()
    flash(MENSAJE_SESION_VENCIDA, "info")
    return redirect(url_for("login", siguiente=request.path))


def requiere_login(vista):
    """Página que necesita sesión de cliente: si no la hay, va al login."""

    @wraps(vista)
    def envoltura(*args, **kwargs):
        if not _token():
            flash(MENSAJE_INICIA_SESION, "info")
            return redirect(url_for("login", siguiente=request.full_path.rstrip("?")))
        return vista(*args, **kwargs)

    return envoltura


def _json_sin_sesion(mensaje=MENSAJE_INICIA_SESION):
    return (
        jsonify(ok=False, mensaje=mensaje, login_url=url_for("login", siguiente=request.referrer and _ruta_de(request.referrer))),
        401,
    )


def _ruta_de(url):
    """Ruta interna (path + query) de una URL del propio sitio, o ``None``."""
    if not url or not url.startswith(request.host_url):
        return None
    return "/" + url[len(request.host_url):]


def requiere_login_json(vista):
    """Ruta proxy llamada por ``fetch``: sin sesión responde 401 en JSON."""

    @wraps(vista)
    def envoltura(*args, **kwargs):
        if not _token():
            return _json_sin_sesion()
        return vista(*args, **kwargs)

    return envoltura


def _refrescar_datos_usuario(perfil=None):
    """Actualiza nombre y puntos de la sesión desde ``GET /cliente/perfil``."""
    if perfil is None:
        resultado = llamar_api("GET", "/cliente/perfil", token=_token())
        if resultado.no_autorizado:
            session.clear()
            return None
        perfil = resultado.datos if resultado.ok else None
    if isinstance(perfil, dict):
        if perfil.get("nombre"):
            session["nombre"] = perfil["nombre"]
        if perfil.get("puntos_fidelidad") is not None:
            session["puntos"] = perfil["puntos_fidelidad"]
    return perfil


# ---------------------------------------------------------------------------
# Catálogo (SSR)
# ---------------------------------------------------------------------------


def _tarjetas_categorias(categorias):
    if categorias is None:
        return [
            {
                "nombre": nombre,
                "url": url_for("buscar", q=nombre),
                "imagen": IMAGENES_CATEGORIAS[i % len(IMAGENES_CATEGORIAS)],
            }
            for i, nombre in enumerate(CATEGORIAS_RESPALDO)
        ]
    return [
        {
            "nombre": cat["nombre"],
            "url": url_for("categoria", id_categoria=cat["id"]),
            "imagen": IMAGENES_CATEGORIAS[i % len(IMAGENES_CATEGORIAS)],
        }
        for i, cat in enumerate(categorias)
    ]


def _tarjeta_json(producto):
    """Datos mínimos de un producto para las tarjetas que arma el JavaScript."""
    return {
        "id": producto.get("id"),
        "nombre": producto.get("nombre"),
        "marca": producto.get("marca"),
        "precio": _numero(producto.get("precio")),
        "imagen": url_imagen_producto(producto),
        "url": url_for("producto", id_producto=producto.get("id")),
    }


@app.route("/")
def inicio():
    """Home: slider, productos virales y categorías traídos de la API."""
    productos, error, estado = consultar_api("/public/productos")
    categorias = _categorias()
    productos = productos or []
    pagina = render_template(
        "inicio.html",
        productos=productos,
        productos_json=[_tarjeta_json(p) for p in productos if p.get("id") is not None],
        error=error,
        categorias=_tarjetas_categorias(categorias),
    )
    return pagina, estado


@app.route("/buscar")
def buscar():
    """Resultados de búsqueda por nombre, con filtro opcional de marca."""
    texto = request.args.get("q", "").strip()
    marca = request.args.get("marca", type=int)
    productos, error, estado = [], None, 200
    if texto or marca:
        parametros = {"q": texto} if texto else {}
        if marca:
            parametros["marca"] = marca
        datos, error, estado = consultar_api("/public/productos", params=parametros)
        productos = _filtrar_por_texto(datos or [], texto) if texto else (datos or [])
    pagina = render_template(
        "catalogo.html",
        modo="busqueda",
        titulo=f'Resultados para: "{texto}"' if texto else "Buscar productos",
        texto=texto,
        productos=productos,
        error=error,
        categorias=_categorias() or [],
        marcas=_marcas(),
        marca_activa=marca,
        categoria_activa=None,
    )
    return pagina, estado


@app.route("/buscar/sugerencias")
def sugerencias_busqueda():
    """Autocompletado del buscador del encabezado (``fetch`` del navegador)."""
    texto = request.args.get("q", "").strip()
    if len(texto) < 2:
        return jsonify([])
    datos, error, _ = consultar_api("/public/productos", params={"q": texto})
    if error:
        return jsonify([]), 503
    sugerencias = [
        _tarjeta_json(p)
        for p in _filtrar_por_texto(datos or [], texto)[:6]
        if p.get("id") is not None
    ]
    return jsonify(sugerencias)


@app.route("/categoria/<int:id_categoria>")
def categoria(id_categoria):
    """Catálogo de una categoría, con filtro opcional por marca (HU09)."""
    marca = request.args.get("marca", type=int)
    categorias = _categorias()
    actual = None
    if categorias is not None:
        actual = next((c for c in categorias if str(c["id"]) == str(id_categoria)), None)
        if actual is None:
            pagina = render_template(
                "catalogo.html",
                modo="categoria",
                titulo="Categoría no encontrada",
                productos=[],
                error=MENSAJE_CATEGORIA_NO_ENCONTRADA,
                categorias=categorias,
                marcas=[],
                marca_activa=None,
                categoria_activa=None,
            )
            return pagina, 404

    parametros = {"categoria": id_categoria}
    if marca:
        parametros["marca"] = marca
    productos, error, estado = consultar_api("/public/productos", params=parametros)
    productos = productos or []
    # Filtro defensivo: si la API trae la categoría de cada producto, se
    # respeta aunque el backend todavía ignore el parámetro ?categoria=.
    if productos and any("id_categoria" in p for p in productos):
        productos = [p for p in productos if str(p.get("id_categoria")) == str(id_categoria)]

    pagina = render_template(
        "catalogo.html",
        modo="categoria",
        titulo=actual["nombre"] if actual else "Catálogo",
        productos=productos,
        error=error,
        categorias=categorias or [],
        marcas=_marcas(),
        marca_activa=marca,
        categoria_activa=id_categoria,
    )
    return pagina, estado


@app.route("/producto/<int:id_producto>")
def producto(id_producto):
    """Ficha de detalle de un producto traído de la API."""
    datos, error, estado = consultar_api(
        f"/public/productos/{id_producto}",
        mensaje_no_encontrado=MENSAJE_PRODUCTO_NO_ENCONTRADO,
    )
    if not error and not datos:
        error, estado = MENSAJE_PRODUCTO_NO_ENCONTRADO, 404
    pagina = render_template("producto.html", producto=datos, error=error)
    return pagina, estado


# ---------------------------------------------------------------------------
# Cuenta del cliente
# ---------------------------------------------------------------------------


@app.route("/login", methods=["GET", "POST"])
def login():
    siguiente = request.values.get("siguiente", "")
    if request.method == "GET":
        if _token():
            return redirect(_destino_seguro(siguiente))
        return render_template("login.html", siguiente=siguiente, correo="")

    correo = (request.form.get("usuario") or "").strip().lower()
    contrasena = request.form.get("contrasena") or ""
    if not correo or not contrasena:
        flash("Ingresa tu correo y tu contraseña.", "danger")
        return render_template("login.html", siguiente=siguiente, correo=correo), 400

    resultado = llamar_api(
        "POST", "/auth/cliente/login", json={"email": correo, "password": contrasena}
    )
    token = (resultado.datos or {}).get("access_token") if resultado.ok else None
    if not token:
        if resultado.estado in (400, 401, 403):
            flash("Correo o contraseña incorrectos.", "danger")
            estado = 401
        else:
            flash(resultado.mensaje, "danger")
            estado = resultado.estado if resultado.estado >= 500 else 502
        return render_template("login.html", siguiente=siguiente, correo=correo), estado

    session.clear()
    session["token"] = token
    session["email"] = correo
    perfil = _refrescar_datos_usuario()
    if perfil is None and _token():
        # /cliente/perfil todavía no disponible: el nombre sale de /auth/me.
        yo = llamar_api("GET", "/auth/me", token=token)
        if yo.ok and isinstance(yo.datos, dict):
            session["nombre"] = yo.datos.get("nombre")
    flash(f"¡Hola, {session.get('nombre') or 'bienvenida'}! Iniciaste sesión.", "success")
    return redirect(_destino_seguro(siguiente))


@app.route("/registro", methods=["GET", "POST"])
def registro():
    if request.method == "GET":
        return render_template("registro.html", valores={})

    valores = {k: v for k, v in request.form.items() if "password" not in k}
    error = formularios.validar_registro(request.form)
    if error:
        flash(error, "danger")
        return render_template("registro.html", valores=valores), 400

    resultado = llamar_api(
        "POST", "/auth/cliente/registro", json=formularios.payload_registro(request.form)
    )
    if resultado.ok:
        flash("¡Tu cuenta fue creada! Ya puedes iniciar sesión.", "success")
        return redirect(url_for("login"))
    if resultado.estado == 409:
        flash("Ese correo ya está registrado. Inicia sesión o usa otro correo.", "danger")
        return render_template("registro.html", valores=valores), 409
    flash(resultado.mensaje, "danger")
    estado = resultado.estado if 400 <= resultado.estado < 600 else 502
    return render_template("registro.html", valores=valores), estado


@app.route("/logout")
def logout():
    session.clear()
    flash("Cerraste sesión. ¡Vuelve pronto!", "success")
    return redirect(url_for("inicio"))


@app.route("/perfil")
@requiere_login
def perfil():
    resultado = llamar_api("GET", "/cliente/perfil", token=_token())
    if resultado.no_autorizado:
        return _cerrar_sesion_vencida()
    perfil_datos = _refrescar_datos_usuario(resultado.datos) if resultado.ok else None
    estado = 200 if resultado.ok else (resultado.estado if resultado.estado >= 500 else 503)
    return (
        render_template(
            "perfil.html",
            perfil=perfil_datos,
            error=None if resultado.ok else resultado.mensaje,
        ),
        estado,
    )


@app.route("/mis-pedidos")
@requiere_login
def mis_pedidos():
    resultado = llamar_api("GET", "/cliente/ordenes", token=_token())
    if resultado.no_autorizado:
        return _cerrar_sesion_vencida()
    ordenes = resultado.datos if resultado.ok else []
    if isinstance(ordenes, dict):
        ordenes = ordenes.get("ordenes") or ordenes.get("items") or []
    estado = 200 if resultado.ok else (resultado.estado if resultado.estado >= 500 else 503)
    return (
        render_template(
            "mis_pedidos.html",
            ordenes=ordenes or [],
            error=None if resultado.ok else resultado.mensaje,
        ),
        estado,
    )


@app.route("/puntos")
def puntos():
    if _token():
        _refrescar_datos_usuario()
    return render_template("puntos.html")


# ---------------------------------------------------------------------------
# Citas con especialistas (RF07, UC08, HU12)
# ---------------------------------------------------------------------------


def _lista_api(ruta, token=None):
    resultado = llamar_api("GET", ruta, token=token)
    return resultado.datos if resultado.ok and isinstance(resultado.datos, list) else []


@app.route("/citas")
def citas():
    """Agenda: elegir servicio, sede, fecha (y especialista opcional) y ver
    los horarios libres. El formulario es GET para que la búsqueda quede en
    la URL; la reserva es un POST aparte."""
    servicios = _lista_api("/public/servicios")
    sucursales = _lista_api("/public/sucursales")
    especialistas = _lista_api("/public/especialistas")
    eleccion = {
        "servicio": request.args.get("servicio", type=int),
        "sucursal": request.args.get("sucursal", type=int),
        "especialista": request.args.get("especialista", type=int),
        "fecha": request.args.get("fecha", ""),
    }
    hora = request.args.get("hora", "")
    horarios = None
    confirmar = None
    if eleccion["servicio"] and eleccion["sucursal"] and eleccion["fecha"]:
        parametros = {k: v for k, v in eleccion.items() if v}
        resultado = llamar_api("GET", "/public/disponibilidad", params=parametros)
        if resultado.ok:
            horarios = (resultado.datos or {}).get("horarios", [])
        else:
            flash(resultado.mensaje, "danger")
        if hora and horarios is not None:
            if hora in horarios:
                # Paso 3: resumen para que el cliente revise y recién confirme.
                por_id = lambda lista, ident: next((x for x in lista if x.get("id") == ident), None)  # noqa: E731
                confirmar = {
                    "hora": hora,
                    "servicio": por_id(servicios, eleccion["servicio"]),
                    "sucursal": por_id(sucursales, eleccion["sucursal"]),
                    "especialista": por_id(especialistas, eleccion["especialista"]) if eleccion["especialista"] else None,
                }
            else:
                flash("Ese horario ya no está disponible. Elige otro.", "danger")

    mis_citas = []
    if _token():
        resultado = llamar_api("GET", "/cliente/citas", token=_token())
        if resultado.no_autorizado:
            return _cerrar_sesion_vencida()
        mis_citas = resultado.datos if resultado.ok else []
    return render_template(
        "citas.html",
        servicios=servicios,
        sucursales=sucursales,
        especialistas=especialistas,
        eleccion=eleccion,
        horarios=horarios,
        confirmar=confirmar,
        mis_citas=mis_citas,
        hoy=date.today().isoformat(),
    )


@app.route("/citas", methods=["POST"])
@requiere_login
def reservar_cita():
    cuerpo = {
        "id_servicio": _id_valido(request.form.get("servicio")),
        "id_sucursal": _id_valido(request.form.get("sucursal")),
        "fecha_hora": f"{request.form.get('fecha', '')}T{request.form.get('hora', '')}",
    }
    especialista = _id_valido(request.form.get("especialista"))
    if especialista:
        cuerpo["id_especialista"] = especialista
    resultado = llamar_api("POST", "/cliente/citas", token=_token(), json=cuerpo)
    if resultado.no_autorizado:
        return _cerrar_sesion_vencida()
    if resultado.ok:
        cita = resultado.datos or {}
        fecha_hora = str(cita.get("fecha_hora", "")).replace("T", " a las ")
        flash(f"¡Listo! Tu cita de {cita.get('servicio', {}).get('nombre', '')} quedó reservada para el {fecha_hora}.", "success")
    else:
        flash(resultado.mensaje, "danger")
    return redirect(url_for("citas") + "#mis-citas")


@app.route("/citas/<int:id_cita>/cancelar", methods=["POST"])
@requiere_login
def cancelar_cita(id_cita):
    resultado = llamar_api("PATCH", f"/cliente/citas/{id_cita}/cancelar", token=_token())
    if resultado.no_autorizado:
        return _cerrar_sesion_vencida()
    flash("Cita cancelada." if resultado.ok else resultado.mensaje, "success" if resultado.ok else "danger")
    return redirect(url_for("citas") + "#mis-citas")


# ---------------------------------------------------------------------------
# Libro de reclamaciones
# ---------------------------------------------------------------------------


@app.route("/libro-reclamaciones", methods=["GET", "POST"])
def libro_reclamaciones():
    if request.method == "GET":
        return render_template("libro_reclamaciones.html", valores={})

    valores = request.form.to_dict()
    error = formularios.validar_reclamo(request.form)
    if error:
        flash(error, "danger")
        return render_template("libro_reclamaciones.html", valores=valores), 400

    resultado = llamar_api(
        "POST", "/public/reclamaciones", json=formularios.payload_reclamo(request.form)
    )
    if not resultado.ok:
        flash(resultado.mensaje, "danger")
        estado = resultado.estado if 400 <= resultado.estado < 600 else 502
        return render_template("libro_reclamaciones.html", valores=valores), estado

    datos = resultado.datos if isinstance(resultado.datos, dict) else {}
    codigo = str(datos.get("codigo") or "")
    return render_template(
        "reclamo_enviado.html",
        codigo=codigo,
        codigo_valido=bool(PATRON_CODIGO_RECLAMO.match(codigo)),
        correo=valores.get("correo"),
    )


@app.route("/libro-reclamaciones/<codigo>/pdf")
def reclamo_pdf(codigo):
    """Proxy del PDF del reclamo: el navegador nunca llama al backend directo."""
    if not PATRON_CODIGO_RECLAMO.match(codigo):
        return render_template("error.html", mensaje="El código de reclamo no es válido."), 404
    contenido, tipo, estado = descargar_api(f"/public/reclamaciones/{codigo}/pdf")
    if contenido is None:
        mensaje = (
            "No encontramos el PDF de ese reclamo."
            if estado == 404
            else "No pudimos obtener el PDF del reclamo. Intenta nuevamente en unos minutos."
        )
        return render_template("error.html", mensaje=mensaje), estado
    return Response(
        contenido,
        mimetype=tipo or "application/pdf",
        headers={"Content-Disposition": f'attachment; filename="reclamo-{codigo}.pdf"'},
    )


# ---------------------------------------------------------------------------
# Carrito: rutas proxy para fetch (S5)
# ---------------------------------------------------------------------------


def _carrito(token):
    """Carrito del cliente con la imagen y la marca de cada producto.

    ``GET /cliente/carrito`` no trae imágenes: se completan con el listado
    público (una llamada más, con su propio tiempo de espera). Si esa
    segunda llamada falla, el carrito se muestra igual, con placeholder.
    """
    resultado = llamar_api("GET", "/cliente/carrito", token=token)
    if not resultado.ok:
        return resultado, None
    datos = resultado.datos if isinstance(resultado.datos, dict) else {}
    catalogo, _, _ = consultar_api("/public/productos")
    por_id = {str(p.get("id")): p for p in (catalogo or [])}
    items = []
    for item in datos.get("items") or []:
        producto_api = por_id.get(str(item.get("id_producto")), {})
        cantidad = int(_numero(item.get("cantidad")))
        precio = _numero(item.get("precio_unitario"))
        items.append(
            {
                "id_producto": item.get("id_producto"),
                "nombre": item.get("nombre_producto") or producto_api.get("nombre") or "Producto",
                "marca": producto_api.get("marca"),
                "precio": precio,
                "cantidad": cantidad,
                "subtotal": _numero(item.get("subtotal")) or precio * cantidad,
                "imagen": url_imagen_producto(producto_api),
                "url": url_for("producto", id_producto=item.get("id_producto")),
            }
        )
    subtotal = _numero(datos.get("total_general")) or sum(i["subtotal"] for i in items)
    return resultado, {
        "items": items,
        "cantidad_total": sum(i["cantidad"] for i in items),
        "subtotal": round(subtotal, 2),
    }


def _respuesta_carrito(resultado, extra_mensaje=None):
    if resultado.no_autorizado:
        session.clear()
        return _json_sin_sesion(MENSAJE_SESION_VENCIDA)
    if not resultado.ok:
        return jsonify(ok=False, mensaje=resultado.mensaje), resultado.estado
    _, carrito = _carrito(_token())
    if carrito is None:
        return jsonify(ok=True, mensaje=extra_mensaje, carrito=None)
    return jsonify(ok=True, mensaje=extra_mensaje, carrito=carrito)


@app.route("/carrito/datos")
@requiere_login_json
def carrito_datos():
    resultado, carrito = _carrito(_token())
    if resultado.no_autorizado:
        session.clear()
        return _json_sin_sesion(MENSAJE_SESION_VENCIDA)
    if not resultado.ok:
        return jsonify(ok=False, mensaje=resultado.mensaje), resultado.estado
    return jsonify(ok=True, carrito=carrito)


def _cantidad_valida(valor, minimo):
    try:
        cantidad = int(valor)
    except (TypeError, ValueError):
        return None
    return cantidad if minimo <= cantidad <= 99 else None


def _id_valido(valor):
    """Un id de producto es cualquier entero positivo (sin tope, a diferencia de la cantidad)."""
    try:
        identificador = int(valor)
    except (TypeError, ValueError):
        return None
    return identificador if identificador >= 1 else None


@app.route("/carrito/items", methods=["POST"])
@requiere_login_json
def carrito_agregar():
    datos = request.get_json(silent=True) or {}
    id_producto = _id_valido(datos.get("id_producto"))
    cantidad = _cantidad_valida(datos.get("cantidad", 1), 1)
    if id_producto is None or cantidad is None:
        return jsonify(ok=False, mensaje="Datos de producto no válidos."), 400
    resultado = llamar_api(
        "POST",
        "/cliente/carrito",
        token=_token(),
        json={"id_producto": id_producto, "cantidad": cantidad},
    )
    return _respuesta_carrito(resultado, "Producto agregado a tu carrito.")


@app.route("/carrito/items/<int:id_producto>", methods=["PUT"])
@requiere_login_json
def carrito_actualizar(id_producto):
    datos = request.get_json(silent=True) or {}
    cantidad = _cantidad_valida(datos.get("cantidad"), 1)
    if cantidad is None:
        return jsonify(ok=False, mensaje="La cantidad debe estar entre 1 y 99."), 400
    resultado = llamar_api(
        "PUT",
        f"/cliente/carrito/items/{id_producto}",
        token=_token(),
        json={"cantidad": cantidad},
    )
    return _respuesta_carrito(resultado)


@app.route("/carrito/items/<int:id_producto>", methods=["DELETE"])
@requiere_login_json
def carrito_eliminar(id_producto):
    resultado = llamar_api("DELETE", f"/cliente/carrito/items/{id_producto}", token=_token())
    return _respuesta_carrito(resultado, "Producto eliminado del carrito.")


# ---------------------------------------------------------------------------
# Checkout y boleta
# ---------------------------------------------------------------------------


def _resumen(subtotal):
    """Montos que se muestran antes de confirmar.

    Siguen la misma fórmula que ``POST /cliente/ordenes`` (subtotal + 18 %
    de IGV). El envío es la regla de Abel y es solo informativo.
    """
    igv = round(subtotal * TASA_IGV, 2)
    return {
        "subtotal": subtotal,
        "igv": igv,
        "total": round(subtotal + igv, 2),
        "envio": 0.0 if subtotal >= ENVIO_GRATIS_DESDE else COSTO_ENVIO,
    }


def _pagina_checkout(plantilla, **extra):
    resultado, carrito = _carrito(_token())
    if resultado.no_autorizado:
        return _cerrar_sesion_vencida()
    if not resultado.ok:
        estado = resultado.estado if resultado.estado >= 500 else 503
        return render_template(plantilla, carrito=None, resumen=None, error=resultado.mensaje, **extra), estado
    return render_template(
        plantilla, carrito=carrito, resumen=_resumen(carrito["subtotal"]), error=None, **extra
    )


@app.route("/checkout")
@requiere_login
def checkout():
    """Paso 1: revisión del carrito y resumen de montos."""
    return _pagina_checkout("checkout.html")


@app.route("/checkout/pago")
@requiere_login
def checkout_pago():
    """Paso 2: datos, entrega y método de pago (simulado)."""
    perfil = None
    resultado = llamar_api("GET", "/cliente/perfil", token=_token())
    if resultado.ok and isinstance(resultado.datos, dict):
        perfil = resultado.datos
    return _pagina_checkout(
        "checkout_pago.html", perfil=perfil or {}, email=session.get("email", "")
    )


@app.route("/checkout/confirmar", methods=["POST"])
@requiere_login_json
def checkout_confirmar():
    """Confirma el pedido: ``POST /cliente/ordenes`` con el JWT de la sesión."""
    datos = request.get_json(silent=True) or {}
    resultado = llamar_api(
        "POST", "/cliente/ordenes", token=_token(), json=formularios.payload_orden(datos)
    )
    if resultado.no_autorizado:
        session.clear()
        return _json_sin_sesion(MENSAJE_SESION_VENCIDA)
    if not resultado.ok:
        return jsonify(ok=False, mensaje=resultado.mensaje), resultado.estado
    orden = resultado.datos if isinstance(resultado.datos, dict) else {}
    id_orden = orden.get("id_orden") or orden.get("id")
    if not id_orden:
        return jsonify(ok=False, mensaje="El pedido se registró, pero no recibimos su número."), 502
    _refrescar_datos_usuario()
    return jsonify(ok=True, id_orden=id_orden, url=url_for("boleta", id_orden=id_orden))


@app.route("/checkout/boleta/<int:id_orden>")
@requiere_login
def boleta(id_orden):
    """Boleta de un pedido del cliente, desde ``GET /cliente/ordenes/<id>``."""
    resultado = llamar_api("GET", f"/cliente/ordenes/{id_orden}", token=_token())
    if resultado.no_autorizado:
        return _cerrar_sesion_vencida()
    if not resultado.ok:
        if resultado.estado in (403, 404) and resultado.mensaje != MENSAJE_NO_DISPONIBLE:
            return render_template("boleta.html", orden=None, error="No encontramos ese pedido en tu cuenta."), 404
        estado = resultado.estado if resultado.estado >= 500 else 503
        return render_template("boleta.html", orden=None, error=resultado.mensaje), estado
    orden = resultado.datos if isinstance(resultado.datos, dict) else {}
    return render_template("boleta.html", orden=orden, error=None, id_orden=id_orden)


@app.errorhandler(404)
def no_encontrado(_error):
    return render_template("error.html", mensaje="La página que buscas no existe."), 404


if __name__ == "__main__":
    app.run(port=5001, debug=True)
