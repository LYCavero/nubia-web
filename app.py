"""Aplicación Flask del frontend público de Nubia.

Patrón C: el propio proceso Flask llama a la API del backend con la
librería ``requests`` desde el lado del servidor (ver ``api.py``) y pasa
los datos ya resueltos al contexto de las plantillas Jinja. El navegador
no llama a la API directamente para este alcance (home y detalle de
producto); el ``fetch`` del lado del cliente queda reservado para el
carrito, fuera de este trabajo.
"""

import os

from dotenv import load_dotenv
from flask import Flask, render_template

from api import consultar_api

load_dotenv()

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "")

MENSAJE_PRODUCTO_NO_ENCONTRADO = "No encontramos el producto que buscas."


@app.route("/")
def inicio():
    """Home: lista los productos del catálogo traídos de la API."""
    productos, error, estado = consultar_api("/public/productos")
    pagina = render_template("inicio.html", productos=productos or [], error=error)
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


if __name__ == "__main__":
    app.run(port=5001, debug=True)
