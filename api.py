"""Cliente HTTP contra la API del backend de Nubia.

Patrón C: el propio proceso Flask llama a la API con la librería ``requests``
desde el lado del servidor y pasa los datos ya resueltos al contexto de las
plantillas Jinja. Este módulo es el único lugar de ``nubia-web`` que llama a
``requests``: las vistas de ``app.py`` nunca lo hacen directamente.

Todas las llamadas llevan un tiempo de espera (``TIEMPO_ESPERA_API``): si el
backend está caído o colgado, la página responde con un mensaje legible en
vez de quedarse esperando o reventar con un stack trace.
"""

import os
from dataclasses import dataclass, field
from typing import Any

import requests
from dotenv import load_dotenv

load_dotenv()

API_BASE_URL = os.environ.get("API_BASE_URL", "http://localhost:5050/api/v1")
TIEMPO_ESPERA_API = 5  # segundos

MENSAJE_ERROR_CONEXION = (
    "No pudimos conectar con el servidor de Nubia. Intenta nuevamente en unos minutos."
)
MENSAJE_ERROR_RESPUESTA = (
    "El servidor de Nubia respondió con un error inesperado. Intenta nuevamente más tarde."
)
MENSAJE_NO_DISPONIBLE = (
    "Esta función todavía no está disponible en el servidor de Nubia."
)


@dataclass
class Resultado:
    """Respuesta de una llamada a la API, ya interpretada.

    - ``ok``: la API respondió 2xx con ``success: true``.
    - ``datos``: el campo ``data`` del cuerpo (``None`` si no hubo éxito).
    - ``mensaje``: texto apto para mostrar al usuario. Si la API envió su
      propio ``mensaje`` (por ejemplo "El correo ya está registrado"), se
      usa ese; si no, uno genérico.
    - ``estado``: código HTTP de la API, o 503 si no hubo conexión.
    """

    ok: bool
    datos: Any = None
    mensaje: str | None = None
    estado: int = 200
    extra: dict = field(default_factory=dict)

    @property
    def no_autorizado(self):
        """El token venció o es inválido: la vista debe cerrar la sesión."""
        return self.estado in (401, 422)


def llamar_api(metodo, ruta, token=None, json=None, params=None):
    """Llama a cualquier endpoint de la API y devuelve un ``Resultado``.

    ``token`` es el JWT del cliente guardado en la sesión de Flask; si viene,
    se envía como ``Authorization: Bearer``. El JWT nunca sale hacia el
    navegador: solo viaja de este servidor al backend.
    """
    url = f"{API_BASE_URL}{ruta}"
    cabeceras = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        respuesta = requests.request(
            metodo,
            url,
            headers=cabeceras,
            json=json,
            params=params,
            timeout=TIEMPO_ESPERA_API,
        )
    except requests.exceptions.RequestException:
        return Resultado(ok=False, mensaje=MENSAJE_ERROR_CONEXION, estado=503)

    try:
        cuerpo = respuesta.json()
    except ValueError:
        cuerpo = None

    mensaje_api = cuerpo.get("mensaje") if isinstance(cuerpo, dict) else None

    if 200 <= respuesta.status_code < 300:
        if isinstance(cuerpo, dict) and cuerpo.get("success", False):
            return Resultado(
                ok=True,
                datos=cuerpo.get("data"),
                mensaje=mensaje_api,
                estado=respuesta.status_code,
            )
        return Resultado(ok=False, mensaje=MENSAJE_ERROR_RESPUESTA, estado=502)

    if respuesta.status_code == 404 and not isinstance(cuerpo, dict):
        # Un 404 sin cuerpo JSON es el 404 genérico de Flask: el endpoint
        # todavía no existe en el backend (contrato S6 en construcción).
        return Resultado(ok=False, mensaje=MENSAJE_NO_DISPONIBLE, estado=404)

    if respuesta.status_code >= 500:
        return Resultado(ok=False, mensaje=MENSAJE_ERROR_RESPUESTA, estado=502)

    return Resultado(
        ok=False,
        mensaje=mensaje_api or MENSAJE_ERROR_RESPUESTA,
        estado=respuesta.status_code,
    )


def consultar_api(ruta, mensaje_no_encontrado=None, params=None):
    """Llama a un endpoint público de la API con ``GET``.

    Devuelve ``(datos, mensaje_error, estado_http)``. Si la llamada tiene
    éxito, ``mensaje_error`` es ``None`` y ``estado_http`` es 200. Si algo
    falla (el backend no responde, responde con un error HTTP o entrega un
    cuerpo inesperado), ``datos`` es ``None`` y ``mensaje_error`` describe
    el problema en un texto apto para mostrar al usuario, en vez de dejar
    que la vista reviente con un stack trace.

    ``estado_http`` es el código que la vista debe devolver al navegador.
    Una página que dice "no encontrado" tiene que responder 404, y una que
    dice "el servidor no está disponible" tiene que responder 503: si
    ambas respondieran 200, los buscadores indexarían esos errores como si
    fueran contenido válido. En un sitio público con SSR para SEO, que es
    justamente el motivo del patrón C, eso no es un detalle cosmético.
    """
    resultado = llamar_api("GET", ruta, params=params)
    if resultado.ok:
        return resultado.datos, None, 200
    if resultado.estado == 503:
        return None, MENSAJE_ERROR_CONEXION, 503
    if resultado.estado == 404 and mensaje_no_encontrado:
        return None, mensaje_no_encontrado, 404
    return None, MENSAJE_ERROR_RESPUESTA, 502


def descargar_api(ruta):
    """Descarga un archivo binario de la API (por ejemplo, el PDF de un reclamo).

    Devuelve ``(contenido, tipo_contenido, estado)``. Si falla, ``contenido``
    es ``None`` y ``estado`` es el código que la vista debe responder.
    """
    url = f"{API_BASE_URL}{ruta}"
    try:
        respuesta = requests.get(url, timeout=TIEMPO_ESPERA_API)
    except requests.exceptions.RequestException:
        return None, None, 503
    if respuesta.status_code != 200:
        return None, None, 404 if respuesta.status_code == 404 else 502
    return (
        respuesta.content,
        respuesta.headers.get("Content-Type", "application/pdf"),
        200,
    )
