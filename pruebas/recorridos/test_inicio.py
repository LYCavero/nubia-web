"""R2 y R3 de docs/recorridos.md."""

import re

from playwright.sync_api import expect

from apoyo import paso
from paginas.catalogo import Catalogo
from paginas.inicio import Inicio

CATEGORIA = "Cuidado Capilar"
MARCA = "L'Oreal"
PRODUCTO = "Crema Facial Hidratante"


def test_r2_categoria_y_filtro_de_marca(pagina):
    """Ver una categoría y filtrar por marca"""
    inicio = Inicio(pagina)
    catalogo = Catalogo(pagina)

    inicio.abrir()
    inicio.categoria(CATEGORIA).scroll_into_view_if_needed()
    expect(inicio.categoria(CATEGORIA)).to_be_in_viewport()
    paso(pagina, 'Bajo hasta "Compra por categoría" y veo "Cuidado Capilar"')

    inicio.categoria(CATEGORIA).click()
    expect(pagina).to_have_url(re.compile(r"/categoria/\d+$"))
    expect(catalogo.titulo).to_have_text(CATEGORIA)
    expect(catalogo.categoria(CATEGORIA)).to_have_attribute("aria-current", "page")
    expect(catalogo.contador).to_have_text("1 resultado")
    paso(pagina, "Elijo la categoría y veo su catálogo")

    catalogo.marca(MARCA).click()
    expect(pagina).to_have_url(re.compile(r"/categoria/\d+\?marca=\d+$"))
    expect(catalogo.marca(MARCA)).to_have_attribute("aria-current", "page")
    expect(catalogo.producto(PRODUCTO)).to_be_visible()
    expect(catalogo.contador).to_have_text("1 resultado")
    paso(pagina, "Filtro por la marca L'Oreal")

    catalogo.marca("Todas").click()
    expect(pagina).to_have_url(re.compile(r"/categoria/\d+$"))
    expect(catalogo.marca("Todas")).to_have_attribute("aria-current", "page")
    expect(catalogo.marca(MARCA)).not_to_have_attribute("aria-current", "page")
    paso(pagina, 'Elijo "Todas" y se quita el filtro de marca')


def test_r3_carrusel_principal(pagina):
    """Mover el carrusel principal"""
    inicio = Inicio(pagina)
    primero, segundo, tercero = "Cuida tu piel todos los días", "Una rutina hecha para ti", "Tu belleza, tu momento"

    inicio.abrir()
    expect(inicio.titulo_slide(primero)).to_be_in_viewport(ratio=0.9)
    paso(pagina, f'Entro al inicio y veo el primer slide, "{primero}"')

    inicio.pasar_mouse()
    inicio.flecha_siguiente.click()
    expect(inicio.titulo_slide(segundo)).to_be_in_viewport(ratio=0.9)
    expect(inicio.titulo_slide(primero)).not_to_be_in_viewport()
    paso(pagina, f'Presiono la flecha siguiente y veo "{segundo}"')

    inicio.flecha_anterior.click()
    expect(inicio.titulo_slide(primero)).to_be_in_viewport(ratio=0.9)
    expect(inicio.titulo_slide(segundo)).not_to_be_in_viewport()
    paso(pagina, f'Presiono la flecha anterior y vuelvo a "{primero}"')

    inicio.punto(3).click()
    expect(inicio.titulo_slide(tercero)).to_be_in_viewport(ratio=0.9)
    paso(pagina, f'Presiono el tercer punto y veo "{tercero}"')

    inicio.boton_slide("Comprar ahora").click()
    expect(pagina).to_have_url(re.compile(r"/categoria/\d+$"))
    expect(Catalogo(pagina).titulo).to_have_text(CATEGORIA)
    paso(pagina, "Presiono el botón del slide y llego a la categoría que anuncia")
