"""R4, R5 y R10 de docs/recorridos.md."""

import re

from playwright.sync_api import expect

from apoyo import escribir, paso, permitir_error
from paginas.comun import mensaje_flash
from paginas.cuenta import Login, Perfil, Registro
from paginas.encabezado import Encabezado
from paginas.inicio import Inicio

CORREO_EXISTENTE = "cliente@aruma.com"  # lo crea `flask seed`


def _abrir_cuenta(pagina, pantalla):
    """La cuenta está en el encabezado (escritorio) o en el menú (celular)."""
    encabezado = Encabezado(pagina)
    if pantalla == "celular":
        encabezado.abrir_menu()
    else:
        encabezado.cuenta.click()


def test_r4_registro_con_error_y_luego_correcto(pagina, pantalla, cliente):
    """Crear una cuenta"""
    registro = Registro(pagina)
    login = Login(pagina)

    Inicio(pagina).abrir()
    if pantalla == "celular":
        Encabezado(pagina).abrir_menu()
        Encabezado(pagina).opcion_menu("Inicia sesión / Regístrate").click()
    else:
        Encabezado(pagina).cuenta.click()
    login.registrarme.click()
    expect(pagina).to_have_url(re.compile(r"/registro$"))
    expect(registro.titulo).to_be_visible()
    paso(pagina, 'Entro a "inicia sesión" y luego a "Regístrate gratis"')

    registro.completar(cliente, confirmacion="OtraClave2026")
    registro.crear.click()
    expect(pagina).to_have_url(re.compile(r"/registro$"))
    expect(registro.confirmar).to_have_js_property("validationMessage", "Las contraseñas no coinciden.")
    paso(pagina, "Envío con contraseñas distintas y el formulario no se envía")

    permitir_error(409, "/registro")
    escribir(registro.correo, CORREO_EXISTENTE)
    escribir(registro.confirmar, cliente["contrasena"])
    registro.crear.click()
    expect(registro.mensaje).to_have_text("Ese correo ya está registrado. Inicia sesión o usa otro correo.")
    expect(registro.nombre).to_have_value(cliente["nombre"])
    paso(pagina, "Envío con un correo que ya tiene cuenta y veo el aviso")

    escribir(registro.correo, cliente["correo"])
    escribir(registro.contrasena, cliente["contrasena"])
    escribir(registro.confirmar, cliente["contrasena"])
    registro.crear.click()
    expect(pagina).to_have_url(re.compile(r"/login$"))
    expect(login.mensaje).to_have_text("¡Tu cuenta fue creada! Ya puedes iniciar sesión.")
    paso(pagina, "Corrijo el correo y llego al inicio de sesión con el aviso de cuenta creada")


def test_r5_login_incorrecto_y_correcto(pagina, pantalla, cliente):
    """Iniciar sesión"""
    registro = Registro(pagina)
    registro.abrir()
    registro.completar(cliente, teclear=False)
    registro.crear.click()
    login = Login(pagina)
    expect(login.mensaje).to_contain_text("Tu cuenta fue creada")
    paso(pagina, "Preparación: cuenta nueva creada; estoy en el inicio de sesión")

    permitir_error(401, "/login")
    login.ingresar_con(cliente["correo"], "ClaveEquivocada1")
    expect(login.mensaje).to_have_text("Correo o contraseña incorrectos.")
    expect(login.correo).to_have_value(cliente["correo"])
    paso(pagina, "Escribo una contraseña equivocada y veo el error")

    login.ingresar_con(cliente["correo"], cliente["contrasena"])
    expect(pagina).to_have_url(re.compile(r"/$"))
    expect(mensaje_flash(pagina)).to_have_text(f"¡Hola, {cliente['nombre']}! Iniciaste sesión.")
    paso(pagina, "Escribo la contraseña correcta y vuelvo al inicio con el saludo")

    encabezado = Encabezado(pagina)
    if pantalla == "celular":
        encabezado.abrir_menu()
        expect(encabezado.saludo_menu(cliente["nombre"])).to_have_text(f"{cliente['nombre']} · 0 pts")
    else:
        expect(encabezado.cuenta).to_have_accessible_name(re.compile(rf"^Hola,\s*0\s*pts\s*{cliente['nombre']}$"))
    paso(pagina, "Mi cuenta muestra mi nombre y 0 puntos")


def test_r10_cerrar_sesion(pagina, pantalla, cliente_con_sesion):
    """Cerrar sesión"""
    encabezado = Encabezado(pagina)

    _abrir_cuenta(pagina, pantalla)
    expect(encabezado.cerrar_sesion).to_be_visible()
    paso(pagina, 'Abro mi cuenta y veo "Cerrar sesión"')

    encabezado.cerrar_sesion.click()
    expect(pagina).to_have_url(re.compile(r"/$"))
    expect(mensaje_flash(pagina)).to_have_text("Cerraste sesión. ¡Vuelve pronto!")
    if pantalla == "celular":
        encabezado.abrir_menu()
        expect(encabezado.opcion_menu("Inicia sesión / Regístrate")).to_be_visible()
    else:
        expect(encabezado.cuenta).to_have_accessible_name(re.compile(r"^Hola,\s*inicia sesión$"))
    paso(pagina, "Cierro sesión y la cuenta vuelve a decir inicia sesión")

    Perfil(pagina).abrir()
    expect(pagina).to_have_url(re.compile(r"/login\?siguiente=/perfil$"))
    expect(Login(pagina).mensaje).to_have_text("Inicia sesión para continuar.")
    paso(pagina, "Intento entrar a mi perfil y me pide iniciar sesión")
