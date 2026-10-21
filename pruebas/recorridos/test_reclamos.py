"""R8 de docs/recorridos.md."""

import re

from playwright.sync_api import expect

from apoyo import paso, ruta_descarga
from paginas.inicio import Inicio
from paginas.libro_reclamaciones import LibroReclamaciones


def test_r8_libro_de_reclamaciones(pagina, cliente):
    """Dejar un reclamo"""
    inicio = Inicio(pagina)
    libro = LibroReclamaciones(pagina)

    inicio.abrir()
    inicio.pie_libro.click()
    expect(pagina).to_have_url(re.compile(r"/libro-reclamaciones$"))
    expect(libro.titulo).to_be_visible()
    paso(pagina, "Entro al libro de reclamaciones desde el pie de página")

    libro.enviar.click()
    expect(pagina).to_have_url(re.compile(r"/libro-reclamaciones$"))
    assert libro.tipo_documento.evaluate("e => e.validationMessage"), "El primer campo debería avisar que falta"
    assert libro.campos_incompletos() >= 15, "Los campos obligatorios deberían marcarse como incompletos"
    paso(pagina, "Envío vacío: el formulario no se envía y marca los campos obligatorios")

    libro.completar(cliente)
    libro.enviar.click()
    expect(libro.registrado).to_be_visible()
    expect(libro.codigo).to_be_visible()
    codigo = libro.codigo.inner_text().strip()
    paso(pagina, f"Completo y envío: recibo el código {codigo}")

    with pagina.expect_download() as descarga:
        libro.descargar_pdf.click()
    archivo = descarga.value
    destino = ruta_descarga(archivo.suggested_filename)
    archivo.save_as(destino)
    assert archivo.suggested_filename == f"reclamo-{codigo}.pdf"
    assert destino.read_bytes().startswith(b"%PDF"), "La descarga no es un PDF"
    respuesta = pagina.request.get(libro.descargar_pdf.get_attribute("href"))
    assert respuesta.status == 200
    assert respuesta.headers["content-type"].startswith("application/pdf")
    paso(pagina, f"Descargo la constancia en PDF ({destino.name})")

