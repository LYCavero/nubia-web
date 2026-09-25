"""Cliente HTTP contra la API pública del backend de Nubia.

Patrón C: el propio proceso Flask llama a la API con la librería ``requests``
desde el lado del servidor y pasa los datos ya resueltos al contexto de las
plantillas Jinja.
"""

import os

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


def consultar_api(ruta, mensaje_no_encontrado=None):
    """Llama a un endpoint público de la API.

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

    Antes del cambio en ``app/api/public/rutas.py`` del backend, el listado
    y el detalle de un producto usaban nombres de campo distintos para el
    mismo dato. Hoy ambos endpoints serializan con la misma función
    (``serializar_producto()``) y ya llegan normalizados, pero esta función
    sigue siendo el único punto por donde pasan las dos formas de
    respuesta antes de llegar a las plantillas, así que cualquier futura
    divergencia entre el listado y el detalle se resuelve acá, no en cada
    plantilla.
    """
    url = f"{API_BASE_URL}{ruta}"
    try:
        respuesta = requests.get(url, timeout=TIEMPO_ESPERA_API)
    except requests.exceptions.RequestException:
        return None, MENSAJE_ERROR_CONEXION, 503

    if respuesta.status_code == 404 and mensaje_no_encontrado:
        return None, mensaje_no_encontrado, 404

    if respuesta.status_code != 200:
        return None, MENSAJE_ERROR_RESPUESTA, 502

    try:
        cuerpo = respuesta.json()
    except ValueError:
        return None, MENSAJE_ERROR_RESPUESTA, 502

    if not isinstance(cuerpo, dict) or not cuerpo.get("success", False):
        return None, MENSAJE_ERROR_RESPUESTA, 502

    return _normalizar(cuerpo.get("data")), None, 200


def _normalizar(datos):
    """Unifica la forma de un producto o una lista de productos.

    Ambos endpoints públicos ya serializan con los mismos nombres de campo
    (``id``, ``sku``, ``nombre``, ``marca``, ``precio``, ``stock``,
    ``imagen`` y, en el detalle, ``descripcion``), así que hoy esta función
    no necesita renombrar nada. Queda como el único lugar donde se
    normalizaría una nueva divergencia, para que las plantillas sigan
    recibiendo una sola forma de datos sin importar qué endpoint la trajo.
    """
    return datos
