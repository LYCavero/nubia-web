"""Encabezado de la tienda: buscador, cuenta, carrito y menú del celular."""

import re

from playwright.sync_api import expect


class Encabezado:
    def __init__(self, page):
        self.page = page
        self.buscador = page.get_by_role("searchbox", name="Buscar producto")
        self.sugerencias = page.get_by_role("listbox")
        self.carrito = page.get_by_role("link", name="Abrir carrito")
        # Escritorio: enlace "Hola, inicia sesión" o "Hola, 0 pts Ana".
        self.cuenta = page.get_by_role("banner").get_by_role("navigation").get_by_role(
            "link", name=re.compile(r"^Hola,")
        )
        self.cerrar_sesion = page.get_by_role("link", name="Cerrar sesión")
        # Celular: botón de tres líneas y menú desplegable.
        self.boton_menu = page.get_by_role("button", name="Abrir menú")
        self.menu = page.get_by_role("list", name="Menú principal")

    def abrir_menu(self):
        """Abre el menú del celular cuando la página ya terminó de cargar."""
        self.page.wait_for_load_state()
        self.boton_menu.click()
        expect(self.boton_menu).to_have_attribute("aria-expanded", "true")

    def sugerencia(self, nombre):
        return self.sugerencias.get_by_role("option", name=re.compile(re.escape(nombre)))

    def ver_todos(self, texto):
        return self.sugerencias.get_by_role("link", name=f'Ver todos los resultados de "{texto}"')

    def opcion_menu(self, nombre):
        return self.menu.get_by_role("link", name=nombre)

    def saludo_menu(self, nombre):
        """Tarjeta de la cuenta dentro del menú del celular: "Ana · 0 pts"."""
        return self.menu.get_by_text(re.compile(rf"^{re.escape(nombre)}\b"))
