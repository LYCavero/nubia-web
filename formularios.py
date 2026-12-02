"""Traducción de los formularios de la tienda al contrato de la API.

Los formularios conservan los campos del diseño de Abel; aquí se arma el
cuerpo JSON que espera cada endpoint del backend (contrato S6 de
``odd/tasks/port-tienda-abel.md``). Las vistas de ``app.py`` solo llaman a
estas funciones y a ``api.py``.
"""

import re

TIPOS_DOCUMENTO = {"DNI": "DNI", "CE": "Carné de extranjería", "PASAPORTE": "Pasaporte"}

CAMPOS_OBLIGATORIOS_REGISTRO = {
    "nombre": "nombre",
    "apellido": "apellido",
    "email": "correo electrónico",
    "tipo_documento": "tipo de documento",
    "numero_documento": "número de documento",
    "telefono": "celular",
    "departamento": "departamento",
    "provincia": "provincia",
    "distrito": "distrito",
    "direccion": "dirección",
    "password": "contraseña",
}

CAMPOS_OBLIGATORIOS_RECLAMO = {
    "tipo_documento": "tipo de documento",
    "num_documento": "número de documento",
    "nombre": "nombres",
    "apellido_paterno": "apellido paterno",
    "apellido_materno": "apellido materno",
    "telefono": "teléfono",
    "correo": "correo electrónico",
    "direccion": "dirección",
    "fecha_incidente": "fecha del incidente",
    "canal_compra": "canal de compra",
    "tipo_bien": "bien contratado",
    "descripcion_bien": "descripción del bien",
    "tipo_reclamo": "tipo de solicitud",
    "motivo": "motivo",
    "detalle_reclamo": "detalle del reclamo",
    "pedido_consumidor": "pedido del consumidor",
}

PATRON_CORREO = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _limpio(formulario, campo):
    return (formulario.get(campo) or "").strip()


def _faltantes(formulario, obligatorios):
    return [etiqueta for campo, etiqueta in obligatorios.items() if not _limpio(formulario, campo)]


def validar_registro(formulario):
    """Devuelve el primer error legible del formulario de registro, o ``None``.

    La API vuelve a validar todo; esto solo evita un viaje al backend por
    errores obvios y permite mensajes en el idioma de la tienda.
    """
    faltantes = _faltantes(formulario, CAMPOS_OBLIGATORIOS_REGISTRO)
    if faltantes:
        return "Completa los campos obligatorios: " + ", ".join(faltantes) + "."
    if not PATRON_CORREO.match(_limpio(formulario, "email")):
        return "Ingresa un correo electrónico válido."
    if _limpio(formulario, "tipo_documento") not in TIPOS_DOCUMENTO:
        return "Selecciona un tipo de documento válido."
    if formulario.get("password") != formulario.get("password_confirmar"):
        return "Las contraseñas no coinciden."
    if not formulario.get("terminos"):
        return "Debes aceptar los términos y condiciones."
    return None


def payload_registro(formulario):
    """Cuerpo de ``POST /auth/cliente/registro`` a partir del formulario.

    La dirección se envía como ``{calle, ciudad}``: ``calle`` junta la
    dirección y la referencia; ``ciudad`` junta distrito, provincia y
    departamento.
    """
    calle = _limpio(formulario, "direccion")
    referencia = _limpio(formulario, "referencia")
    if referencia:
        calle = f"{calle} (Ref.: {referencia})"
    ciudad = ", ".join(
        valor
        for valor in (
            _limpio(formulario, "distrito"),
            _limpio(formulario, "provincia"),
            _limpio(formulario, "departamento"),
        )
        if valor
    )
    return {
        "nombre": _limpio(formulario, "nombre"),
        "apellido": _limpio(formulario, "apellido"),
        "email": _limpio(formulario, "email").lower(),
        "password": formulario.get("password") or "",
        "telefono": _limpio(formulario, "telefono"),
        "tipo_documento": _limpio(formulario, "tipo_documento"),
        "numero_documento": _limpio(formulario, "numero_documento"),
        "direccion": {"calle": calle, "ciudad": ciudad},
    }


def validar_reclamo(formulario):
    """Devuelve el primer error legible del libro de reclamaciones, o ``None``."""
    faltantes = _faltantes(formulario, CAMPOS_OBLIGATORIOS_RECLAMO)
    if faltantes:
        return "Completa los campos obligatorios: " + ", ".join(faltantes) + "."
    if not PATRON_CORREO.match(_limpio(formulario, "correo")):
        return "Ingresa un correo electrónico válido."
    if _limpio(formulario, "tipo_reclamo") not in ("Reclamo", "Queja"):
        return "Selecciona si es un reclamo o una queja."
    if _limpio(formulario, "tipo_bien") not in ("Producto", "Servicio"):
        return "Selecciona si el bien contratado es un producto o un servicio."
    for campo, etiqueta in (("edad", "La edad"), ("monto_reclamado", "El monto reclamado")):
        valor = _limpio(formulario, campo)
        if valor:
            try:
                if float(valor) < 0:
                    return f"{etiqueta} no puede ser negativo."
            except ValueError:
                return f"{etiqueta} debe ser un número."
    edad = _limpio(formulario, "edad")
    if edad and float(edad) < 18 and not _limpio(formulario, "padre_madre"):
        return "Si eres menor de edad, indica el nombre de tu padre, madre o apoderado."
    return None


def _edad(formulario):
    valor = _limpio(formulario, "edad")
    return int(float(valor)) if valor else None


def payload_reclamo(formulario):
    """Cuerpo de ``POST /public/reclamaciones`` a partir del formulario de Abel.

    El contrato del backend es más compacto que el formulario: ``nombre`` es
    el nombre completo, ``tipo`` y ``tipo_bien`` van en minúsculas y los
    datos que no tienen campo propio (fecha del incidente, canal, motivo,
    edad y apoderado) se anteponen al ``detalle`` para que queden en la hoja
    de reclamación y en su PDF.
    """
    nombre = " ".join(
        valor
        for valor in (
            _limpio(formulario, "nombre"),
            _limpio(formulario, "apellido_paterno"),
            _limpio(formulario, "apellido_materno"),
        )
        if valor
    )
    edad = _edad(formulario)
    apoderado = _limpio(formulario, "padre_madre")
    contexto = [
        f"Fecha del incidente: {_limpio(formulario, 'fecha_incidente')}",
        f"Canal de compra/atención: {_limpio(formulario, 'canal_compra')}",
        f"Motivo: {_limpio(formulario, 'motivo')}",
    ]
    if edad is not None:
        contexto.append(f"Edad: {edad}")
    if apoderado:
        contexto.append(f"Padre/madre o apoderado: {apoderado}")
    detalle = "\n".join(contexto) + "\n\n" + _limpio(formulario, "detalle_reclamo")

    monto = _limpio(formulario, "monto_reclamado")
    return {
        "nombre": nombre,
        "tipo_documento": _limpio(formulario, "tipo_documento"),
        "numero_documento": _limpio(formulario, "num_documento"),
        "telefono": _limpio(formulario, "telefono"),
        "email": _limpio(formulario, "correo").lower(),
        "direccion": _limpio(formulario, "direccion"),
        "tipo": _limpio(formulario, "tipo_reclamo").lower(),
        "tipo_bien": _limpio(formulario, "tipo_bien").lower(),
        "descripcion_bien": _limpio(formulario, "descripcion_bien"),
        "monto_reclamado": round(float(monto), 2) if monto else None,
        "detalle": detalle,
        "pedido": _limpio(formulario, "pedido_consumidor"),
        "es_menor": edad is not None and edad < 18,
    }


def payload_orden(datos):
    """Cuerpo de ``POST /cliente/ordenes`` con los datos de entrega del checkout.

    Nunca se envían datos de tarjeta: el pago es simulado y esos campos se
    quedan en el navegador. El backend calcula los montos a partir del
    carrito del usuario del token, no de lo que mande el navegador.
    """
    datos = datos if isinstance(datos, dict) else {}
    permitidos = (
        "tipo_entrega",
        "direccion",
        "distrito",
        "referencia",
        "metodo_pago",
        "comprobante",
        "telefono",
    )
    return {campo: str(datos.get(campo, "")).strip()[:200] for campo in permitidos}
