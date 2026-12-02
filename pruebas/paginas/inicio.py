"""Inicio: carrusel principal y categorías."""

import re


def _titulo(texto):
    # Los títulos del carrusel tienen un salto de línea: se aceptan espacios variables.
    return re.compile(r"\s+".join(re.escape(p) for p in texto.split()))


class Inicio:
    def __init__(self, page):
        self.page = page
        self.carrusel = page.get_by_role("region", name="Novedades de Nubia")
        self.flecha_siguiente = self.carrusel.get_by_role("button", name="Slide siguiente")
        self.flecha_anterior = self.carrusel.get_by_role("button", name="Slide anterior")
        self.categorias = page.get_by_role("region", name="Compra por categoría")
        self.pie_libro = page.get_by_role("navigation", name="Servicio al cliente").get_by_role(
            "link", name="Libro de reclamaciones"
        )

    def abrir(self):
        self.page.goto("/")

    def pasar_mouse(self):
        """Las flechas aparecen al pasar el mouse sobre el carrusel."""
        self.carrusel.hover()

    def punto(self, numero):
        return self.carrusel.get_by_role("button", name=f"Ir al slide {numero}")

    def titulo_slide(self, texto):
        return self.carrusel.get_by_role("heading", name=_titulo(texto))

    def boton_slide(self, texto):
        return self.carrusel.get_by_role("link", name=re.compile(rf"^{re.escape(texto)}"))

    def categoria(self, nombre):
        return self.categorias.get_by_role("link", name=nombre)
