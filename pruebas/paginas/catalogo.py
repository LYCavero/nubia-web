"""Catálogo: resultados de búsqueda y productos de una categoría."""

import re


class Catalogo:
    def __init__(self, page):
        self.page = page
        self.titulo = page.get_by_role("heading", level=1)
        self.contador = page.get_by_text(re.compile(r"^\d+ resultados?$"))
        self.filtros = page.get_by_role("complementary", name="Filtros")
        self.productos = page.get_by_role("region", name="Productos")

    def categoria(self, nombre):
        return self.filtros.get_by_role("link", name=nombre, exact=True)

    def marca(self, nombre):
        return self.filtros.get_by_role("link", name=nombre, exact=True)

    def producto(self, nombre):
        return self.productos.get_by_role("link", name=re.compile(re.escape(nombre)))
