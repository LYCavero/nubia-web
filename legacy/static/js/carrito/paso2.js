/* ==========================================================================
   CHECKOUT — lógica del acordeón de 3 pasos
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {

  const TOTAL_STEPS = 3;
  const steps = Array.from(document.querySelectorAll('.step'));
  const railFill = document.getElementById('railFill');
  const progressFill = document.getElementById('progressFill');
  const toastEl = document.getElementById('toast');

  let openStep = 1;      
  let furthest = 1;      

  // Objeto global para consolidar la información paso a paso
  let datosCheckout = {};

  /* ---------------------------------------------------------------------
     Utilidades de panel (abrir/cerrar con animación de altura)
     --------------------------------------------------------------------- */
  function getStep(n){ return document.querySelector(`.step[data-step="${n}"]`); }
  function getPanel(n){ return document.getElementById(`panel-${n}`); }

  function setPanelHeight(n){
    const panel = getPanel(n);
    if (n === openStep){
      panel.style.maxHeight = panel.scrollHeight + 'px';
    } else {
      panel.style.maxHeight = '0px';
    }
  }

  function refreshOpenPanel(){
    requestAnimationFrame(() => setPanelHeight(openStep));
  }

  function renderStepStates(){
    steps.forEach(step => {
      const n = Number(step.dataset.step);
      const header = step.querySelector('.step__header');
      const done = step.classList.contains('is-done');

      step.classList.toggle('is-active', n === openStep && !done);
      header.disabled = n > furthest;

      setPanelHeight(n);
    });
    updateProgress();
  }

  function toggleStep(n){
    if (n > furthest) return; 
    openStep = (openStep === n) ? 0 : n;
    renderStepStates();
  }

  function goToStep(n){
    openStep = n;
    renderStepStates();
    const el = getStep(n);
    setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }

  function markDone(n, summaryText){
    const step = getStep(n);
    step.classList.add('is-done');
    document.getElementById(`summary-${n}`).textContent = summaryText;
    furthest = Math.max(furthest, n + 1);
    if (n < TOTAL_STEPS) {
      goToStep(n + 1);
    } else {
      openStep = 0;
      renderStepStates();
    }
  }

  function updateProgress(){
    const doneCount = steps.filter(s => s.classList.contains('is-done')).length;
    const bonus = openStep ? 0.35 : 0;
    const railPercent = Math.min(100, (doneCount / TOTAL_STEPS) * 100);
    const mobilePercent = Math.max(6, Math.min(100, ((doneCount + bonus) / TOTAL_STEPS) * 100));
    railFill.style.height = railPercent + '%';
    progressFill.style.width = mobilePercent + '%';
  }

  document.querySelectorAll('.step__header').forEach(header => {
    header.addEventListener('click', () => toggleStep(Number(header.dataset.toggle)));
  });

  window.addEventListener('resize', refreshOpenPanel);

  /* ---------------------------------------------------------------------
     Toast de error genérico
     --------------------------------------------------------------------- */
  let toastTimer;
  function showToast(msg, isError = true){
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-error', isError);
    toastEl.classList.add('is-visible');
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 3200);
  }

  /* ---------------------------------------------------------------------
     Validación genérica de un formulario
     --------------------------------------------------------------------- */
  function validarCampo(input){
    const valor = input.value.trim();
    let valido = true;
    let mensaje = '';

    if (input.hasAttribute('required') && !valor){
      valido = false; mensaje = 'Este campo es obligatorio';
    } else if (input.type === 'email' && valor && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)){
      valido = false; mensaje = 'Ingresa un correo válido';
    } else if (input.id === 'ruc' && valor && !/^\d{11}$/.test(valor)){
      valido = false; mensaje = 'El RUC debe tener 11 dígitos';
    } else if (input.id === 'vencimiento' && valor && !/^\d{2}\/\d{2}$/.test(valor)){
      valido = false; mensaje = 'Formato MM/AA';
    } else if (input.id === 'cvv' && valor && !/^\d{3,4}$/.test(valor)){
      valido = false; mensaje = 'CVV inválido';
    } else if (input.id === 'num_tarjeta' && valor && valor.replace(/\s/g,'').length < 15){
      valido = false; mensaje = 'Número de tarjeta incompleto';
    }

    const errorEl = input.parentElement.querySelector('.field__error');
    input.classList.toggle('is-invalid', !valido);
    if (errorEl){
      errorEl.textContent = mensaje;
      errorEl.classList.toggle('is-visible', !valido);
    }
    return valido;
  }

  function validarFormulario(form, camposActivos) {
    let ok = true;
    camposActivos.forEach(input => {
      if (!validarCampo(input)) {
        ok = false;
      }
    });
    if (!ok) {
      const primerInvalido = camposActivos.find(i => i.classList.contains('is-invalid'));
      if (primerInvalido) primerInvalido.focus({ preventScroll: false });
      showToast('Revisa los campos marcados en rojo');
    }
    return ok;
  }

  document.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('input', () => {
      if (el.classList.contains('is-invalid')) validarCampo(el);
    });
    el.addEventListener('change', () => {
      if (el.classList.contains('is-invalid')) validarCampo(el);
    });
  });

  /* ---------------------------------------------------------------------
     Pill toggles
     --------------------------------------------------------------------- */
  function initPillToggle(containerId, onChange){
    const container = document.getElementById(containerId);
    if (!container) return;
    const options = container.querySelectorAll('.pill-option');
    options.forEach(opt => {
      const input = opt.querySelector('input');
      input.addEventListener('change', () => {
        options.forEach(o => o.classList.toggle('is-selected', o.querySelector('input').checked));
        onChange(input.value);
        refreshOpenPanel();
      });
    });
  }

  /* --- Boleta / Factura --- */
  const camposFactura = document.getElementById('camposFactura');
  initPillToggle('comprobante', (valor) => {
    const esFactura = valor === 'factura';
    camposFactura.hidden = false;
    camposFactura.classList.toggle('is-open', esFactura);
    document.getElementById('ruc').required = esFactura;
    document.getElementById('razon_social').required = esFactura;
    if (!esFactura){
      setTimeout(() => { camposFactura.hidden = true; }, 400);
    }
  });

  /* --- Delivery / Recojo en tienda --- */
  const campoDireccion = document.getElementById('campoDireccion');
  const campoUbicacion = document.getElementById('campoUbicacion');
  const direccionInput = document.getElementById('direccion');
  const distritoInput = document.getElementById('distrito');
  initPillToggle('entrega', (valor) => {
    const esDelivery = valor === 'delivery';
    if(campoDireccion) campoDireccion.style.display = esDelivery ? '' : 'none';
    if(campoUbicacion) campoUbicacion.style.display = esDelivery ? '' : 'none';
    if(direccionInput) direccionInput.required = esDelivery;
    if(distritoInput) distritoInput.required = esDelivery;
  });

  /* --- Método de pago --- */
  const pagoTarjeta = document.getElementById('pagoTarjeta');
  const pagoAlterno = document.getElementById('pagoAlterno');
  const camposTarjeta = ['num_tarjeta', 'nombre_tarjeta', 'vencimiento', 'cvv'].map(id => document.getElementById(id));
  const mensajesAlternos = {
    yape_plin: 'Al finalizar, te mostraremos el código QR de Yape / Plin para completar el pago.',
    contraentrega: 'Pagarás en efectivo o con tarjeta al recibir tu pedido en la puerta de tu casa.'
  };
  initPillToggle('metodoPago', (valor) => {
    const esTarjeta = valor === 'tarjeta';
    if(pagoTarjeta) pagoTarjeta.style.display = esTarjeta ? '' : 'none';
    if(pagoAlterno) pagoAlterno.hidden = esTarjeta;
    camposTarjeta.forEach(i => { if(i) i.required = esTarjeta; });
    if (!esTarjeta && pagoAlterno){
      pagoAlterno.querySelector('p').textContent = mensajesAlternos[valor] || '';
    }
  });

  /* Formateo de tarjeta y vencimiento */
  const numTarjeta = document.getElementById('num_tarjeta');
  if(numTarjeta){
    numTarjeta.addEventListener('input', () => {
      let v = numTarjeta.value.replace(/\D/g, '').slice(0, 16);
      numTarjeta.value = v.replace(/(.{4})/g, '$1 ').trim();
    });
  }
  const vencimiento = document.getElementById('vencimiento');
  if(vencimiento){
    vencimiento.addEventListener('input', () => {
      let v = vencimiento.value.replace(/\D/g, '').slice(0, 4);
      if (v.length > 2) v = v.slice(0,2) + '/' + v.slice(2);
      vencimiento.value = v;
    });
  }

  /* ---------------------------------------------------------------------
     PASO 1 — Datos personales y de facturación
     --------------------------------------------------------------------- */
  document.getElementById('form-1').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const campos = Array.from(form.querySelectorAll('input[required], select[required]'))
      .filter(el => el.offsetParent !== null || el.closest('.field-row--factura')?.classList.contains('is-open'));

    if (!validarFormulario(form, campos)) return;

    datosCheckout.correo = document.getElementById('correo').value.trim();
    datosCheckout.nombre = document.getElementById('nombre').value.trim();
    datosCheckout.apellidos = document.getElementById('apellidos').value.trim();
    datosCheckout.tipo_doc = document.getElementById('tipo_doc').value;
    datosCheckout.num_doc = document.getElementById('num_doc').value.trim();
    datosCheckout.telefono = document.getElementById('telefono').value.trim();
    
    const compCheck = form.querySelector('input[name="comprobante"]:checked');
    datosCheckout.comprobante = compCheck ? compCheck.value : 'boleta';

    if (datosCheckout.comprobante === 'factura') {
      datosCheckout.ruc = document.getElementById('ruc').value.trim();
      datosCheckout.razon_social = document.getElementById('razon_social').value.trim();
    }

    markDone(1, `${datosCheckout.nombre} ${datosCheckout.apellidos} · ${datosCheckout.comprobante === 'boleta' ? 'Boleta' : 'Factura'}`);
  });

  /* ---------------------------------------------------------------------
     PASO 2 — Domicilio y entrega
     --------------------------------------------------------------------- */
  document.getElementById('form-2').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const radioEntrega = form.querySelector('input[name="tipo_entrega"]:checked');
    const esDelivery = radioEntrega ? radioEntrega.value === 'delivery' : false;
    const campos = esDelivery ? [direccionInput, distritoInput] : [];

    if (!validarFormulario(form, campos)) return;

    datosCheckout.tipo_entrega = esDelivery ? 'delivery' : 'recojo';
    datosCheckout.direccion = esDelivery ? direccionInput.value.trim() : '';
    datosCheckout.distrito = esDelivery ? distritoInput.value : '';
    
    const refEl = document.getElementById('referencia');
    datosCheckout.referencia = refEl ? refEl.value.trim() : '';

    const resumen = esDelivery
      ? `${datosCheckout.direccion}, ${datosCheckout.distrito}`
      : 'Recojo en tienda';
    markDone(2, resumen);
  });

  /* ---------------------------------------------------------------------
     PASO 3 — Pago y Envío Final
     --------------------------------------------------------------------- */
  const form3 = document.getElementById('form-3');
  const btnFinalizar = form3.querySelector('.btn-finalizar');

  form3.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const inputPago = form3.querySelector('input[name="metodo_pago"]:checked') 
                    || document.querySelector('input[name="metodo_pago"]:checked');
    const metodoPago = inputPago ? inputPago.value : 'contraentrega';
    const esTarjeta = metodoPago === 'tarjeta';
    const campos = esTarjeta ? camposTarjeta : [];

    if (!validarFormulario(form3, campos)) return;

    // 1. RECOLECTAR Y REFRESCAR LOS DATOS DE LOS PASOS ANTERIORES POR SEGURIDAD
    datosCheckout.correo = document.getElementById('correo')?.value.trim() || datosCheckout.correo;
    datosCheckout.nombre = document.getElementById('nombre')?.value.trim() || datosCheckout.nombre;
    datosCheckout.apellidos = document.getElementById('apellidos')?.value.trim() || datosCheckout.apellidos;
    datosCheckout.tipo_doc = document.getElementById('tipo_doc')?.value || datosCheckout.tipo_doc;
    datosCheckout.num_doc = document.getElementById('num_doc')?.value.trim() || datosCheckout.num_doc;
    datosCheckout.telefono = document.getElementById('telefono')?.value.trim() || datosCheckout.telefono;

    // Asegurar comprobante
    const compCheck = document.querySelector('input[name="comprobante"]:checked');
    datosCheckout.comprobante = compCheck ? compCheck.value : (datosCheckout.comprobante || 'boleta');
    if (datosCheckout.comprobante === 'factura') {
      datosCheckout.ruc = document.getElementById('ruc')?.value.trim() || datosCheckout.ruc;
      datosCheckout.razon_social = document.getElementById('razon_social')?.value.trim() || datosCheckout.razon_social;
    }

    // Asegurar tipo de entrega, dirección y distrito
    const radioEntrega = document.querySelector('input[name="tipo_entrega"]:checked');
    const esDelivery = radioEntrega ? radioEntrega.value === 'delivery' : (datosCheckout.tipo_entrega === 'delivery');
    
    datosCheckout.tipo_entrega = esDelivery ? 'delivery' : 'recojo';
    datosCheckout.direccion = esDelivery ? (document.getElementById('direccion')?.value.trim() || datosCheckout.direccion) : '';
    datosCheckout.distrito = esDelivery ? (document.getElementById('distrito')?.value || datosCheckout.distrito) : '';
    datosCheckout.referencia = document.getElementById('referencia')?.value.trim() || datosCheckout.referencia || '';

    // Datos de pago
    datosCheckout.metodo_pago = metodoPago;
    if (esTarjeta) {
      datosCheckout.num_tarjeta = numTarjeta ? numTarjeta.value.replace(/\s/g,'') : '';
      datosCheckout.vencimiento = vencimiento ? vencimiento.value : '';
      const cvvEl = document.getElementById('cvv');
      datosCheckout.cvv = cvvEl ? cvvEl.value : '';
    }

    btnFinalizar.classList.add('is-loading');
    btnFinalizar.disabled = true;

    try {
      const resp = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosCheckout)
      });
      const data = await resp.json();

      if (data.ok) {
        markDone(3, metodoPago === 'tarjeta' ? 'Tarjeta' : (metodoPago === 'yape_plin' ? 'Yape / Plin' : 'Contraentrega'));
        
        // Limpia el número de orden y redirige limpiamente a la vista de la boleta
        const idOrdenNum = data.numero_orden.replace('ARM-', '').replace(/^0+/, '');
        window.location.href = `/checkout/boleta/${idOrdenNum}`;
      } else {
        showToast(data.mensaje || 'No se pudo procesar el pedido');
        btnFinalizar.classList.remove('is-loading');
      	btnFinalizar.disabled = false;
      }
      
    } catch (err) {
      showToast('Error de conexión. Intenta nuevamente.');
      btnFinalizar.classList.remove('is-loading');
      btnFinalizar.disabled = false;
    }
  });
});