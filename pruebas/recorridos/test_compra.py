"""R7 de docs/recorridos.md."""

import re

from playwright.sync_api import expect

from apoyo import paso
from paginas.carrito_lateral import CarritoLateral
from paginas.compra import Boleta, CheckoutCarrito, CheckoutPago
from paginas.cuenta import MisPedidos, Perfil
from paginas.producto import Producto

PRODUCTO = "Crema Facial Hidratante"
SKU = "SKU-002"


def test_r7_compra_completa(pagina, cliente_con_sesion):
    """Comprar de principio a fin"""
    cliente = cliente_con_sesion
    producto = Producto(pagina)
    carrito = CarritoLateral(pagina)

    producto.abrir(PRODUCTO)
    producto.agregar.click()
    expect(carrito.producto(PRODUCTO)).to_be_visible()
    paso(pagina, "Agrego el producto desde su detalle y se abre el carrito lateral")

    carrito.ir_checkout.click()
    paso1 = CheckoutCarrito(pagina)
    expect(pagina).to_have_url(re.compile(r"/checkout$"))
    expect(paso1.productos).to_contain_text(PRODUCTO)
    expect(paso1.resumen).to_contain_text("S/ 55.00")
    expect(paso1.resumen).to_contain_text("S/ 9.90")
    expect(paso1.resumen).to_contain_text("S/ 64.90")
    paso(pagina, "Paso 1: veo el producto y el resumen con subtotal, IGV y total")

    paso1.continuar.click()
    pago = CheckoutPago(pagina)
    expect(pagina).to_have_url(re.compile(r"/checkout/pago$"))
    expect(pago.correo).to_have_value(cliente["correo"])
    expect(pago.nombre).to_have_value(cliente["nombre"])
    paso(pagina, "Paso 2: mis datos ya están escritos")

    pago.continuar(pago.paso_datos).click()
    expect(pago.direccion).to_be_in_viewport()
    expect(pago.direccion).to_have_value(re.compile(re.escape(cliente["direccion"])))
    paso(pagina, 'Continúo y se abre "Domicilio y entrega" con mi dirección')

    pago.continuar(pago.paso_entrega).click()
    expect(pago.numero_tarjeta).to_be_in_viewport()
    paso(pagina, 'Continúo y se abre "Pago"')

    pago.contraentrega.click()
    expect(pago.aviso_contraentrega).to_be_visible()
    expect(pago.numero_tarjeta).to_be_hidden()
    paso(pagina, "Elijo contraentrega: pagaré al recibir el pedido")

    pago.confirmar.click()
    boleta = Boleta(pagina)
    expect(pagina).to_have_url(re.compile(r"/checkout/boleta/\d+$"))
    expect(boleta.titulo).to_be_visible()
    expect(boleta.numero).to_be_visible()
    expect(boleta.hora).to_be_visible()
    expect(boleta.fila(SKU)).to_contain_text("55.00")
    expect(pagina.get_by_text("IMPORTE TOTAL")).to_be_visible()
    expect(pagina.get_by_text("S/ 64.90")).to_be_visible()
    expect(boleta.puntos).to_have_text("✨ Ganaste 21 Magenta Points con esta compra.")
    numero = re.search(r"NUB-\d+", boleta.numero.inner_text()).group(0)
    paso(pagina, f"Confirmo el pedido y veo la boleta {numero} con hora, SKU, total y puntos")

    boleta.mis_pedidos.click()
    pedidos = MisPedidos(pagina)
    expect(pedidos.titulo).to_be_visible()
    expect(pedidos.pedido(numero)).to_contain_text("S/ 64.90")
    expect(pedidos.pedido(numero).get_by_role("link", name="Ver boleta")).to_be_visible()
    paso(pagina, f"En Mis pedidos aparece {numero}")

    perfil = Perfil(pagina)
    perfil.abrir()
    expect(perfil.titulo(cliente["nombre"])).to_be_visible()
    expect(perfil.puntos).to_contain_text("21 pts")
    paso(pagina, "Mi perfil muestra los 21 Magenta Points ganados")
