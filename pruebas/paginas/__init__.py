"""Una clase por pantalla de la tienda con todos sus elementos.

Los elementos se buscan como los ve la clienta: rol y texto visible
(``get_by_role``, ``get_by_label``, ``get_by_placeholder``, ``get_by_text``).
Solo donde no hay nombre visible se usa ``data-prueba`` con
``get_by_test_id``. Nunca clases CSS ni XPath. Si cambia un texto de la
tienda, se corrige aquí una sola vez.
"""
