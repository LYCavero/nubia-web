"""R6 de docs/recorridos.md."""

from playwright.sync_api import expect

from apoyo import paso
from paginas.carrito_lateral import CarritoLateral
from paginas.encabezado import Encabezado
from paginas.producto import Producto

PRODUCTO = "Crema Facial Hidratante"


def test_r6_carrito_lateral(pagina, cliente_con_sesion):
    """Usar el carrito lateral"""
    producto = Producto(pagina)
    carrito = CarritoLateral(pagina)
    encabezado = Encabezado(pagina)

    producto.abrir(PRODUCTO)
    expect(producto.titulo).to_have_text(PRODUCTO)
    expect(producto.agregar).to_be_visible()
    paso(pagina, "Entro al detalle del producto")

    producto.agregar.click()
    expect(producto.aviso).to_have_text(f'Agregaste "{PRODUCTO}" a tu carrito ✓')
    expect(carrito.panel).to_be_visible()
    expect(carrito.producto(PRODUCTO)).to_be_visible()
    expect(carrito.cantidad).to_have_text("1")
    expect(encabezado.carrito).to_have_text("1")
    paso(pagina, "Agrego el producto: aparece el aviso y se abre el carrito lateral")

    carrito.sumar.click()
    expect(carrito.cantidad).to_have_text("2")
    expect(carrito.panel).to_contain_text("S/ 110.00")
    expect(encabezado.carrito).to_have_text("2")
    paso(pagina, 'Presiono "+": cantidad 2 y subtotal S/ 110.00')

    carrito.restar.click()
    expect(carrito.cantidad).to_have_text("1")
    expect(carrito.panel).to_contain_text("S/ 55.00")
    paso(pagina, 'Presiono "−": cantidad 1 y subtotal S/ 55.00')

    carrito.eliminar(PRODUCTO).click()
    expect(carrito.vacio).to_be_visible()
    expect(encabezado.carrito).to_have_text("0")
    paso(pagina, "Elimino el producto y el carrito queda vacío")

    carrito.cerrar.click()
    expect(carrito.panel).to_be_hidden()
    paso(pagina, "Cierro el carrito lateral")
