"""R9 de docs/recorridos.md (solo celular)."""

import re

import pytest
from playwright.sync_api import expect

from apoyo import paso
from paginas.encabezado import Encabezado
from paginas.inicio import Inicio


@pytest.mark.solo_celular
def test_r9_menu_hamburguesa(pagina, pantalla):
    """Menú del celular"""
    encabezado = Encabezado(pagina)

    Inicio(pagina).abrir()
    pagina.wait_for_load_state()
    expect(encabezado.boton_menu).to_be_visible()
    expect(encabezado.menu).not_to_be_in_viewport()
    paso(pagina, "Entro al inicio y veo el botón de menú")

    encabezado.boton_menu.click()
    expect(encabezado.menu).to_be_in_viewport()
    expect(encabezado.boton_menu).to_have_attribute("aria-expanded", "true")
    for opcion in ("Inicia sesión / Regístrate", "Categorías", "Magenta Points", "Libro de reclamaciones"):
        expect(encabezado.opcion_menu(opcion)).to_be_visible()
    paso(pagina, "Abro el menú y veo sus opciones")

    encabezado.boton_menu.click()
    expect(encabezado.menu).not_to_be_in_viewport()
    expect(encabezado.boton_menu).to_have_attribute("aria-expanded", "false")
    paso(pagina, "Lo presiono de nuevo y el menú se cierra")

    encabezado.abrir_menu()
    expect(encabezado.menu).to_be_in_viewport()
    encabezado.opcion_menu("Magenta Points").click()
    expect(pagina).to_have_url(re.compile(r"/puntos$"))
    expect(encabezado.menu).not_to_be_in_viewport()
    paso(pagina, "Abro el menú, elijo Magenta Points y llego a su página")
