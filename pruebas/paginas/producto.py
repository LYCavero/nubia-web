"""Detalle de producto."""


class Producto:
    def __init__(self, page):
        self.page = page
        self.titulo = page.get_by_role("heading", level=1)
        self.agregar = page.get_by_role("main").get_by_role("button", name="Agregar al carrito")
        self.aviso = page.get_by_role("status").filter(has_text="a tu carrito")

    def abrir(self, nombre):
        """Llega al detalle buscando el producto, como lo haría la clienta."""
        self.page.goto(f"/buscar?q={nombre}")
        self.page.get_by_role("region", name="Productos").get_by_role("link", name=nombre).first.click()
        self.page.wait_for_load_state()
