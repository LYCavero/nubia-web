"""Carrito lateral que se abre desde el encabezado o al agregar un producto."""


class CarritoLateral:
    def __init__(self, page):
        self.page = page
        self.panel = page.get_by_role("complementary", name="Carrito", exact=True)
        self.sumar = self.panel.get_by_role("button", name="Agregar una unidad")
        self.restar = self.panel.get_by_role("button", name="Quitar una unidad")
        self.cantidad = self.panel.get_by_test_id("cantidad-carrito")
        self.vacio = self.panel.get_by_text("Tu bolsa está vacía")
        self.ir_checkout = self.panel.get_by_role("link", name="Ir al checkout")
        self.cerrar = self.panel.get_by_role("button", name="Cerrar carrito")

    def producto(self, nombre):
        return self.panel.get_by_role("link", name=nombre)

    def eliminar(self, nombre):
        return self.panel.get_by_role("button", name=f"Eliminar {nombre}")
