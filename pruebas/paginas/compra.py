"""Compra: paso 1 (carrito), paso 2 (datos, entrega y pago) y boleta."""

import re


class CheckoutCarrito:
    def __init__(self, page):
        self.page = page
        self.productos = page.get_by_role("region", name="Productos en tu carrito")
        self.resumen = page.get_by_role("complementary", name="Resumen de compra")
        self.continuar = page.get_by_role("link", name="Continuar con la compra")


class CheckoutPago:
    def __init__(self, page):
        self.page = page
        self.paso_datos = page.get_by_test_id("paso-datos")
        self.paso_entrega = page.get_by_test_id("paso-entrega")
        self.paso_pago = page.get_by_test_id("paso-pago")
        self.correo = page.get_by_label("Correo", exact=True)
        self.nombre = page.get_by_label("Nombre", exact=True)
        self.direccion = page.get_by_label("Dirección", exact=True)
        self.numero_tarjeta = page.get_by_label("Número de tarjeta")
        self.contraentrega = self.paso_pago.get_by_text("Contraentrega", exact=True)
        self.aviso_contraentrega = self.paso_pago.get_by_text(re.compile(r"Pagarás .* al recibir tu pedido"))
        self.confirmar = page.get_by_role("button", name="Confirmar pedido")

    def continuar(self, paso):
        return paso.get_by_role("button", name="Continuar", exact=True)


class Boleta:
    def __init__(self, page):
        self.page = page
        self.titulo = page.get_by_text("BOLETA DE VENTA")
        self.numero = page.get_by_text(re.compile(r"NUB-\d+"))
        self.hora = page.get_by_text(re.compile(r"^:\s*\d{2}:\d{2}:\d{2}$"))
        self.puntos = page.get_by_text(re.compile(r"Ganaste \d+ Magenta Points"))
        self.mis_pedidos = page.get_by_role("link", name="Mis pedidos")

    def fila(self, texto):
        return self.page.get_by_role("row").filter(has_text=texto)
