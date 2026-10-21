"""Libro de reclamaciones y su confirmación."""

import re

import apoyo


class LibroReclamaciones:
    def __init__(self, page):
        self.page = page
        self.titulo = page.get_by_role("heading", name="LIBRO DE RECLAMACIONES")
        self.enviar = page.get_by_role("button", name="Enviar reclamo")
        self.tipo_documento = page.get_by_label("Tipo de documento de identidad")
        self.documento = page.get_by_label("Número de documento")
        self.nombres = page.get_by_label("Nombres", exact=True)
        self.apellido_paterno = page.get_by_label("Apellido paterno")
        self.apellido_materno = page.get_by_label("Apellido materno")
        self.telefono = page.get_by_label("Teléfono / celular")
        self.correo = page.get_by_label("Correo electrónico")
        self.direccion = page.get_by_label("Dirección completa")
        self.fecha = page.get_by_label("Fecha del incidente")
        self.canal = page.get_by_label("Canal de compra / atención")
        self.bien = page.get_by_label("Identificación del bien contratado")
        self.descripcion_bien = page.get_by_label("Descripción del bien")
        self.tipo = page.get_by_label("Tipo (queja / reclamo)")
        self.motivo = page.get_by_label("Motivo principal")
        self.detalle = page.get_by_label("Detalle del reclamo o queja")
        self.pedido = page.get_by_label("Pedido del consumidor")
        # Confirmación
        self.registrado = page.get_by_role("heading", name="Tu reclamo fue registrado")
        self.codigo = page.get_by_text(re.compile(r"^LR-\d{4}-\d{6}$"))
        self.descargar_pdf = page.get_by_role("link", name="Descargar PDF")

    def campos_incompletos(self):
        """Cuántos campos del formulario el navegador marca como inválidos."""
        return self.enviar.evaluate("b => [...b.form.elements].filter(e => e.willValidate && !e.validity.valid).length")

    def completar(self, cliente):
        self.tipo_documento.select_option("DNI")
        apoyo.escribir(self.documento, cliente["documento"])
        apoyo.escribir(self.nombres, cliente["nombre"])
        apoyo.escribir(self.apellido_paterno, cliente["apellido"])
        apoyo.escribir(self.apellido_materno, "Prueba")
        apoyo.escribir(self.telefono, cliente["celular"])
        apoyo.escribir(self.correo, cliente["correo"])
        apoyo.escribir(self.direccion, cliente["direccion"])
        self.fecha.fill("2026-10-20")
        self.canal.select_option("E-commerce / Web")
        self.bien.select_option("Producto")
        apoyo.escribir(self.descripcion_bien, "Crema Facial Hidratante")
        self.tipo.select_option("Reclamo")
        self.motivo.select_option("Demora en entrega")
        apoyo.escribir(self.detalle, "El pedido llegó dos días después de lo prometido.")
        apoyo.escribir(self.pedido, "Que me informen el motivo de la demora.")
