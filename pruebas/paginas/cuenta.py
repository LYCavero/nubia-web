"""Pantallas de la cuenta: registro, inicio de sesión, perfil y mis pedidos."""

import re

import apoyo
from paginas.comun import mensaje_flash


class Registro:
    def __init__(self, page):
        self.page = page
        self.titulo = page.get_by_role("heading", name="¿Aún no tienes cuenta?")
        self.nombre = page.get_by_label("Nombre *", exact=True)
        self.apellido = page.get_by_label("Apellido *", exact=True)
        self.correo = page.get_by_label("Correo electrónico *", exact=True)
        self.tipo_documento = page.get_by_label("Tipo de documento *", exact=True)
        self.numero_documento = page.get_by_label("N.º de documento *", exact=True)
        self.celular = page.get_by_label("Celular *", exact=True)
        self.departamento = page.get_by_label("Departamento *", exact=True)
        self.provincia = page.get_by_label("Provincia *", exact=True)
        self.distrito = page.get_by_label("Distrito *", exact=True)
        self.direccion = page.get_by_label("Dirección *", exact=True)
        self.contrasena = page.get_by_label("Contraseña *", exact=True)
        self.confirmar = page.get_by_label("Confirmar contraseña *", exact=True)
        self.terminos = page.get_by_role("checkbox", name=re.compile(r"Acepto los términos"))
        self.crear = page.get_by_role("button", name="Crear mi cuenta")
        self.mensaje = mensaje_flash(page)

    def abrir(self):
        self.page.goto("/registro")

    def completar(self, cliente, confirmacion=None, teclear=True):
        """Llena el formulario campo por campo.

        ``teclear=False`` rellena de golpe: sirve para preparar una clienta
        sin alargar el modo demo con pasos que no son el foco del recorrido.
        """
        poner = apoyo.escribir if teclear else apoyo.rellenar
        poner(self.nombre, cliente["nombre"])
        poner(self.apellido, cliente["apellido"])
        poner(self.correo, cliente["correo"])
        self.tipo_documento.select_option("DNI")
        poner(self.numero_documento, cliente["documento"])
        poner(self.celular, cliente["celular"])
        self.departamento.select_option("Lima")
        poner(self.provincia, "Lima")
        poner(self.distrito, "Los Olivos")
        poner(self.direccion, cliente["direccion"])
        poner(self.contrasena, cliente["contrasena"])
        poner(self.confirmar, confirmacion or cliente["contrasena"])
        self.terminos.check()


class Login:
    def __init__(self, page):
        self.page = page
        self.correo = page.get_by_label("Correo electrónico", exact=True)
        self.contrasena = page.get_by_label("Contraseña", exact=True)
        self.ingresar = page.get_by_role("button", name="Iniciar sesión")
        self.registrarme = page.get_by_role("link", name="Regístrate gratis")
        self.mensaje = mensaje_flash(page)

    def abrir(self):
        self.page.goto("/login")

    def ingresar_con(self, correo, contrasena, teclear=True):
        poner = apoyo.escribir if teclear else apoyo.rellenar
        poner(self.correo, correo)
        poner(self.contrasena, contrasena)
        self.ingresar.click()


class Perfil:
    def __init__(self, page):
        self.page = page
        self.puntos = page.get_by_role("region", name="Magenta Points")

    def abrir(self):
        self.page.goto("/perfil")

    def titulo(self, nombre):
        return self.page.get_by_role("heading", name=f"Hola, {nombre}", level=1)


class MisPedidos:
    def __init__(self, page):
        self.page = page
        self.titulo = page.get_by_role("heading", name="Mis pedidos", level=1)

    def pedido(self, numero):
        return self.page.get_by_role("row").filter(has_text=numero)
