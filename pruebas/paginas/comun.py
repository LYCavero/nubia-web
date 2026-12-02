"""Elementos que comparten varias pantallas."""


def mensaje_flash(page):
    """Mensajes del servidor (éxito, error o información) arriba de la página o del formulario.

    Hay dos zonas con rol ``status``: estos mensajes, que llevan párrafos, y el
    aviso flotante del carrito, que es solo texto.
    """
    return page.get_by_role("status").filter(has=page.get_by_role("paragraph"))
