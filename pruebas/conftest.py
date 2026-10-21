"""Configuración de los recorridos: entorno, navegador, pantallas y reporte.

Modo con la variable ``NUBIA_MODO``:

- ``rapido`` (por defecto): sin ventana, sin pausas y sin video.
- ``demo``: ventana visible, cada acción va lenta (``slow_mo``), se teclea
  letra por letra, hay pausas para ver las animaciones y se graba video.

Cada recorrido corre en escritorio (1440x900) y en celular (390x844), salvo
los marcados con ``@pytest.mark.solo_celular``. ``NUBIA_PANTALLA=escritorio``
o ``celular`` limita la corrida a una sola. ``NUBIA_VIDEO=1`` graba video
también en modo rápido.

Los resultados de cada corrida quedan en ``pruebas/resultados/<AAAAMMDD-HHMM>/``.
"""

import os
import random
import time
import uuid
from datetime import datetime
from pathlib import Path

import pytest
from playwright.sync_api import expect

import apoyo
import preparar_entorno
from paginas.comun import mensaje_flash
from paginas.cuenta import Login, Registro
from reporte import escribir_reporte

CARPETA_PRUEBAS = Path(__file__).resolve().parent
GRABAR_VIDEO = apoyo.ES_DEMO or os.environ.get("NUBIA_VIDEO") == "1"


def _carpeta_corrida():
    base = CARPETA_PRUEBAS / "resultados" / datetime.now().strftime("%Y%m%d-%H%M")
    carpeta, n = base, 2
    while carpeta.exists():
        carpeta = base.with_name(f"{base.name}-{n}")
        n += 1
    return carpeta


def pytest_configure(config):
    config._nubia_carpeta = _carpeta_corrida()
    config._nubia_inicio = time.monotonic()


def pytest_generate_tests(metafunc):
    if "pantalla" not in metafunc.fixturenames:
        return
    pantallas = ["celular"] if metafunc.definition.get_closest_marker("solo_celular") else ["escritorio", "celular"]
    elegida = os.environ.get("NUBIA_PANTALLA")
    if elegida:
        pantallas = [p for p in pantallas if p == elegida]
    metafunc.parametrize("pantalla", pantallas)


@pytest.fixture(scope="session")
def carpeta_resultados(pytestconfig):
    carpeta = pytestconfig._nubia_carpeta
    carpeta.mkdir(parents=True, exist_ok=True)
    return carpeta


@pytest.fixture(scope="session")
def servidores(carpeta_resultados):
    """Base de prueba sembrada y servidores levantados para toda la corrida.

    Con ``NUBIA_USAR_SERVIDORES=1`` usa los que ya dejó corriendo
    ``preparar_entorno.py`` (sin volver a sembrar la base).
    """
    if os.environ.get("NUBIA_USAR_SERVIDORES") == "1":
        yield None
        return
    preparar_entorno.preparar_base()
    servidores = preparar_entorno.Servidores(carpeta_resultados / "servidores").iniciar()
    yield servidores
    servidores.detener()


@pytest.fixture(scope="session")
def browser_type_launch_args(browser_type_launch_args):
    argumentos = [*browser_type_launch_args.get("args", []), "--lang=es-419"]  # avisos del navegador en español
    return {
        **browser_type_launch_args,
        "headless": not apoyo.ES_DEMO,
        "slow_mo": apoyo.LENTITUD_MS,
        "args": argumentos,
    }


@pytest.fixture(scope="session", autouse=True)
def _atributo_de_prueba(playwright):
    # get_by_test_id busca data-prueba="..." (solo donde no hay rol ni texto visible).
    playwright.selectors.set_test_id_attribute("data-prueba")
    expect.set_options(timeout=8_000 if apoyo.ES_DEMO else 6_000)


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    resultado = yield
    reporte = resultado.get_result()
    setattr(item, f"_reporte_{reporte.when}", reporte)
    recorrido = getattr(item, "_recorrido", None)
    if recorrido and reporte.failed and not recorrido.error:
        recorrido.estado = "falló"
        recorrido.error = _texto_error(reporte)


def _texto_error(reporte):
    texto = reporte.longreprtext or ""
    lineas = [linea for linea in texto.splitlines() if linea.startswith("E ")]
    return "\n".join(l[2:].strip() for l in lineas[:12]) or texto[-1200:]


def _codigo_y_titulo(item):
    """``R1`` y su título salen del nombre y la docstring del test."""
    codigo = item.originalname.split("_")[1].upper()  # test_r1_... -> R1
    doc = (item.function.__doc__ or "").strip().splitlines()
    return codigo, (doc[0] if doc else item.originalname)


@pytest.fixture
def pagina(request, browser, servidores, pantalla, carpeta_resultados):
    """Pestaña nueva, con su propio contexto, en la pantalla pedida."""
    codigo, titulo = _codigo_y_titulo(request.node)
    recorrido = apoyo.Recorrido(codigo, titulo, pantalla, carpeta_resultados)
    apoyo.recorridos.append(recorrido)
    apoyo.actual = recorrido
    request.node._recorrido = recorrido

    tamano = apoyo.PANTALLAS[pantalla]
    opciones = {
        "base_url": preparar_entorno.URL_WEB,
        "viewport": tamano,
        "locale": "es-PE",
        "accept_downloads": True,
    }
    if pantalla == "celular":
        opciones.update(is_mobile=True, has_touch=True)
    if GRABAR_VIDEO:
        opciones.update(
            record_video_dir=str(carpeta_resultados / "videos" / recorrido.identificador),
            record_video_size=tamano,
        )
    contexto = browser.new_context(**opciones)
    contexto.set_default_timeout(15_000 if apoyo.ES_DEMO else 8_000)
    page = contexto.new_page()
    apoyo.vigilar(page)

    yield page

    try:
        llamada = getattr(request.node, "_reporte_call", None)
        if llamada is not None and llamada.failed:
            recorrido.carpeta_capturas.mkdir(parents=True, exist_ok=True)
            archivo = recorrido.carpeta_capturas / "falla.png"
            page.screenshot(path=str(archivo))
            recorrido.captura_falla = archivo.relative_to(carpeta_resultados).as_posix()
            # Suele ser la causa: una respuesta con error antes de la verificación que falló.
            pendientes = recorrido.errores[recorrido.revisados:]
            if pendientes:
                recorrido.error += "\n\nLa página además registró:\n" + "\n".join(pendientes)
        elif llamada is not None:
            # Errores que llegaron después del último paso.
            apoyo.verificar_errores()
    finally:
        video = page.video
        contexto.close()
        if video:
            recorrido.video = Path(video.path()).relative_to(carpeta_resultados).as_posix()
        recorrido.duracion = time.monotonic() - recorrido.inicio
        if recorrido.estado == "en curso":
            recorrido.estado = "pasó"
        apoyo.actual = None


@pytest.fixture
def cliente():
    """Datos de una clienta que todavía no existe: cada recorrido usa la suya."""
    sello = uuid.uuid4().hex[:10]
    return {
        "nombre": "Valeria",
        "apellido": "Recorrido",
        "correo": f"recorrido-{sello}@prueba.nubia.pe",
        "documento": str(random.randint(10_000_000, 99_999_999)),
        "celular": "987654321",
        "direccion": "Av. Las Palmeras 123",
        "contrasena": "Clave2026segura",
    }


@pytest.fixture
def cliente_con_sesion(pagina, cliente):
    """Registra a la clienta por el formulario e inicia sesión por la pantalla de login."""
    registro = Registro(pagina)
    registro.abrir()
    registro.completar(cliente, teclear=False)
    registro.crear.click()
    login = Login(pagina)
    expect(login.mensaje).to_contain_text("Tu cuenta fue creada")
    login.ingresar_con(cliente["correo"], cliente["contrasena"], teclear=False)
    expect(mensaje_flash(pagina)).to_contain_text("Iniciaste sesión")
    apoyo.paso(pagina, "Preparación: clienta nueva registrada y con sesión iniciada")
    return cliente


def pytest_sessionfinish(session, exitstatus):
    carpeta = session.config._nubia_carpeta
    if not apoyo.recorridos:
        return
    # Los recorridos que fallaron en el cierre (errores tardíos) ya quedaron
    # marcados por pytest_runtest_makereport.
    duracion = time.monotonic() - session.config._nubia_inicio
    escribir_reporte(carpeta, apoyo.recorridos, apoyo.MODO, duracion)
    session.config._nubia_reporte = carpeta / "reporte.html"


def pytest_terminal_summary(terminalreporter, config):
    reporte = getattr(config, "_nubia_reporte", None)
    if reporte:
        terminalreporter.write_sep("-", f"Reporte de recorridos: {reporte}")
