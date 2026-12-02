"""R1 de docs/recorridos.md."""

import re

from playwright.sync_api import expect

from apoyo import escribir, paso
from paginas.catalogo import Catalogo
from paginas.encabezado import Encabezado
from paginas.inicio import Inicio
from paginas.producto import Producto

PRODUCTO = "Crema Facial Hidratante"


def test_r1_buscar_con_sugerencias(pagina):
    """Buscar un producto"""
    encabezado = Encabezado(pagina)

    Inicio(pagina).abrir()
    expect(encabezado.buscador).to_be_visible()
    paso(pagina, 'Entro al inicio y veo el buscador "Buscar producto"')

    escribir(encabezado.buscador, "crema")
    expect(encabezado.sugerencia(PRODUCTO)).to_be_visible()
    expect(encabezado.sugerencia(PRODUCTO)).to_contain_text("L'Oreal")
    expect(encabezado.sugerencia(PRODUCTO)).to_contain_text("S/ 55.00")
    expect(encabezado.ver_todos("crema")).to_be_visible()
    paso(pagina, 'Escribo "crema" letra por letra y aparecen las sugerencias')

    encabezado.sugerencia(PRODUCTO).click()
    expect(pagina).to_have_url(re.compile(r"/producto/\d+$"))
    expect(Producto(pagina).titulo).to_have_text(PRODUCTO)
    paso(pagina, "Elijo la sugerencia y llego al detalle del producto")

    escribir(encabezado.buscador, "crema")
    encabezado.buscador.press("Enter")
    catalogo = Catalogo(pagina)
    expect(pagina).to_have_url(re.compile(r"/buscar\?q=crema$"))
    expect(catalogo.titulo).to_have_text('Resultados para: "crema"')
    expect(catalogo.contador).to_have_text("1 resultado")
    expect(catalogo.producto(PRODUCTO)).to_be_visible()
    paso(pagina, 'Busco "crema" con Enter y veo la página de resultados')
