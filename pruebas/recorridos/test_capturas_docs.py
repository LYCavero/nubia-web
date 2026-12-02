"""Capturas de la documentación (`docs/assets/`).

No es un recorrido: recorre cada página y guarda la imagen que referencia `docs/paginas.md`.
Solo corre si se pide (`NUBIA_CAPTURAS=1`), para no pisar las imágenes en cada verificación.
Ver la sección "Capturas" de `docs/README.md`.
"""

import os
import re
from pathlib import Path

import pytest
from playwright.sync_api import expect

from paginas.carrito_lateral import CarritoLateral
from paginas.compra import Boleta, CheckoutCarrito, CheckoutPago
from paginas.cuenta import Login, Registro
from paginas.inicio import Inicio
from paginas.producto import Producto

PRODUCTO = "Crema Facial Hidratante"
CATEGORIA = "Cuidado Capilar"
ASSETS = Path(__file__).resolve().parents[2] / "docs" / "assets"

pytestmark = pytest.mark.skipif(
    os.environ.get("NUBIA_CAPTURAS") != "1",
    reason="Solo con NUBIA_CAPTURAS=1: regenera docs/assets/",
)


def _guardar(page, nombre, pagina_completa=False):
    if pagina_completa:
        # Las secciones del inicio aparecen al hacer scroll: se recorre la página antes.
        alto = page.evaluate("document.body.scrollHeight")
        for y in range(0, alto, 400):
            page.mouse.wheel(0, 400)
            page.wait_for_timeout(60)
        page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(400)
    destino = ASSETS / "paginas" / f"{nombre}.png"
    destino.parent.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(destino), full_page=pagina_completa)


def test_capturas_docs_tienda(pagina, pantalla, cliente_con_sesion):
    """Capturas de la documentación de la tienda"""
    if pantalla != "escritorio":
        pytest.skip("Las capturas de la documentación son de escritorio (1440 px)")

    pagina.goto("/")
    _guardar(pagina, "01-inicio", pagina_completa=True)

    pagina.goto("/buscar?q=crema")
    _guardar(pagina, "02-busqueda")

    inicio = Inicio(pagina)
    inicio.abrir()
    inicio.categoria(CATEGORIA).click()
    expect(pagina).to_have_url(re.compile(r"/categoria/\d+$"))
    _guardar(pagina, "03-catalogo-categoria")

    producto = Producto(pagina)
    producto.abrir(PRODUCTO)
    _guardar(pagina, "04-detalle-producto")

    producto.agregar.click()
    carrito = CarritoLateral(pagina)
    expect(carrito.producto(PRODUCTO)).to_be_visible()
    _guardar(pagina, "05-carrito-lateral")

    carrito.ir_checkout.click()
    expect(pagina).to_have_url(re.compile(r"/checkout$"))
    _guardar(pagina, "06-compra-paso-1-carrito")

    CheckoutCarrito(pagina).continuar.click()
    pago = CheckoutPago(pagina)
    expect(pagina).to_have_url(re.compile(r"/checkout/pago$"))
    _guardar(pagina, "07-compra-paso-2-datos")
    pago.continuar(pago.paso_datos).click()
    pago.continuar(pago.paso_entrega).click()
    pago.contraentrega.click()
    pago.confirmar.click()
    expect(Boleta(pagina).numero).to_be_visible()
    _guardar(pagina, "08-boleta")

    pagina.goto("/perfil")
    _guardar(pagina, "09-perfil")
    pagina.goto("/mis-pedidos")
    _guardar(pagina, "10-mis-pedidos")
    pagina.goto("/puntos")
    _guardar(pagina, "11-magenta-points")
    pagina.goto("/libro-reclamaciones")
    _guardar(pagina, "12-libro-reclamaciones")

    pagina.goto("/logout")
    Login(pagina).abrir()
    _guardar(pagina, "13-login")
    Registro(pagina).abrir()
    _guardar(pagina, "14-registro")
