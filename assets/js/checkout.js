const lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
/* Pasos "Tus datos" y "Pago" del checkout. */

function sideSummary(cart, payment) {
  const o = priceOrder(cart, payment);
  $('#side-summary').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem">
      <h2>Tu pedido</h2><a href="carrito.html" style="font-weight:600;font-size:.92rem">Editar</a>
    </div>
    <div class="sum-mini">
      ${o.lines.map((l) => `<div class="r"><span>${l.prod ? `${l.qty} × ${esc(l.item.name)}${Object.values(l.item.opts || {}).map((v) => ', ' + esc(v).toLowerCase()).join('')}` : `${l.qty} × ${l.size.name}, ${PAPERS[l.item.paper].toLowerCase()}`}</span><span>${fmt(l.total)}</span></div>`).join('')}
    </div>
    ${totalsHTML(o, { showMinNote: false })}
    ${o.minAdj ? `<p class="sum-note" style="color:var(--text)"><i class="ph ph-asterisk" aria-hidden="true"></i> Diferencia para llegar a la compra mínima de ${fmt(MIN_ORDER)}.</p>` : ''}`;
  return o;
}

window.PAGES.datos = function () {
  renderSteps(1);
  const cart = getCart();
  if (!cart.items.length) { location.replace('carrito.html'); return; }
  if (!cart.shipping) { location.replace('carrito.html#envio'); return; }
  sideSummary(cart);

  const form = $('#buyer');
  const user = store.get('user', null);
  const saved = store.get('customer', null) || (user ? { nombre: user.nombre, apellido: user.apellido, email: user.email, telefono: user.telefono } : {});
  Object.entries(saved).forEach(([k, v]) => { if (form.elements[k] && v) form.elements[k].value = v; });
  if (user) $('#login-hint').innerHTML = `Ingresaste como <b>${esc(user.nombre || user.email)}</b>. Revisá que los datos estén bien.`;

  // Retiro: no hace falta dirección. A domicilio: dirección completa. A sucursal de Andreani: sin calle.
  const ship = SHIPPING.find((s) => s.id === cart.shipping);
  const toBranch = ship.quote === 'suc';
  const note = $('#address-note');
  const cpIn = form.elements.cp;
  if (ship.pickup) {
    $('#address-fields').hidden = true;
    $('#h-address').innerHTML = `<i class="ph ph-${ship.icon}" aria-hidden="true"></i>Retiro en ${esc(ship.place === 'Centro' ? 'el local del Centro' : ship.place)}`;
    note.innerHTML = `Lo retirás en <b>${esc(ship.address)}</b>, ${esc(lcFirst(ship.hours))}${cart.urgent ? `, con retiro urgente en ${URGENT_TIME}` : ''}. No hace falta dirección. <a href="carrito.html#envio">Cambiar</a>`;
  } else {
    // El código postal es el que se usó para cotizar: se cambia desde el carrito.
    cpIn.value = cart.cp;
    cpIn.readOnly = true;
    $('#cp-help').innerHTML = 'Es el que usamos para calcular el envío. <a href="carrito.html#envio">Cambiar</a>';
    $('#cp-help').hidden = false;
    if (toBranch) {
      $('#h-address').innerHTML = '<i class="ph ph-buildings" aria-hidden="true"></i>Envío a sucursal de Andreani';
      $('#street-field').hidden = true;
      note.innerHTML = `Lo mandamos a la sucursal de Andreani más cercana a tu código postal y te avisamos por WhatsApp cuando llegue. <a href="carrito.html#envio">Cambiar</a>`;
    } else {
      note.innerHTML = `Elegiste ${esc(lcFirst(ship.name))}, por ${esc(ship.carrier)}. <a href="carrito.html#envio">Cambiar</a>`;
    }
    // La provincia se completa sola cuando el código postal es de CABA o GBA.
    const region = { caba: 'Ciudad Autónoma de Buenos Aires', gba: 'Buenos Aires' }[cpArea(cart.cp)];
    if (region && !form.elements.region.value) form.elements.region.value = region;
  }

  const need = (msg) => (v) => (ship.pickup || v ? '' : msg);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      nombre: (v) => (v ? '' : 'Escribí tu nombre.'),
      apellido: (v) => (v ? '' : 'Escribí tu apellido.'),
      dni: (v) => (!v ? 'Escribí tu DNI.' : /^\d{7,8}$/.test(v.replace(/\./g, '')) ? '' : 'El DNI tiene 7 u 8 números, sin puntos.'),
      telefono: (v) => (!v ? 'Escribí un teléfono de contacto.' : v.replace(/\D/g, '').length >= 8 ? '' : 'Revisá el teléfono: faltan números.'),
      email: (v) => (!v || isEmail(v) ? '' : 'Revisá el correo: parece incompleto.'),
      direccion: (v) => (toBranch ? '' : need('Escribí la calle y el número.')(v) || (ship.pickup || /\d/.test(v) ? '' : 'Falta el número de la calle.')),
      localidad: need('Escribí la localidad o el barrio.'),
      region: need('Elegí la provincia.'),
    });
    if (!ok) return;
    const data = Object.fromEntries(new FormData(form).entries());
    data.dni = data.dni.replace(/\./g, '');
    if (!ship.pickup) data.cp = cart.cp;
    store.set('customer', data);
    location.href = 'pago.html';
  });
  // Limpia el error del campo apenas se corrige.
  form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') setFieldError(e.target, ''); });
};

window.PAGES.pago = function () {
  renderSteps(2);
  const cart = getCart();
  const customer = store.get('customer', null);
  if (!cart.items.length) { location.replace('carrito.html'); return; }
  if (!customer) { location.replace('datos.html'); return; }

  const ship = SHIPPING.find((s) => s.id === cart.shipping);
  let payment = store.get('payment', null);
  if (payment === 'efectivo' && !ship.pickup) payment = null;

  const opts = [
    { id: 'transferencia', icon: 'bank', name: 'Transferencia bancaria', detail: 'Te damos el alias y el CBU al confirmar.' },
    { id: 'efectivo', icon: 'money', name: 'Efectivo al retirar', detail: ship.pickup ? 'Pagás cuando buscás tus fotos.' : 'Solo disponible si retirás en el local o en Saavedra.', disabled: !ship.pickup },
    { id: 'mp', mp: true, name: 'Mercado Pago', detail: 'Tarjeta de crédito, débito o dinero en cuenta.', extra: `+ ${MP_FEE_PCT}%` },
  ];

  function render() {
    const o = sideSummary(cart, payment);
    $('#pay-options').innerHTML = `<legend class="sr-only">Forma de pago</legend>` + opts.map((p) => `
      <label class="opt-card">
        <input type="radio" name="payment" value="${p.id}" ${payment === p.id ? 'checked' : ''} ${p.disabled ? 'disabled' : ''}>
        <span class="radio" aria-hidden="true"></span>
        ${p.mp ? '<img class="mp-logo" src="assets/icons/mp.svg" alt="" width="42" height="40">' : `<i class="ph ph-${p.icon} opt-icon" aria-hidden="true"></i>`}
        <span class="opt-body"><strong>${p.name}</strong><span>${p.detail}</span></span>
        ${p.extra ? `<span class="opt-price">${p.extra}</span>` : ''}
      </label>
      ${p.disabled ? `<p class="field-help" style="margin:-4px 0 4px 4px">Elegiste ${lcFirst(ship.name)}. <a href="carrito.html#envio" style="font-weight:700;color:var(--text)">Cambiar entrega</a></p>` : ''}
      ${p.mp && payment === 'mp' ? `<div class="pay-detail">Mercado Pago cobra una comisión que se suma al total: <b style="color:var(--text)">${fmt(o.mpFee)}</b>. El porcentaje de esta demo es de ejemplo.</div>` : ''}`).join('');

    const addr = [customer.direccion, customer.localidad, customer.region, customer.cp].filter(Boolean).join(', ');
    $('#recap').innerHTML = `
      <div class="recap">
        <div class="recap-head"><span>Datos</span><a href="datos.html">Cambiar</a></div>
        <p>${esc(customer.nombre)} ${esc(customer.apellido)}<br>DNI ${esc(customer.dni)}<br>${esc(customer.telefono)}${customer.email ? '<br>' + esc(customer.email) : ''}</p>
      </div>
      <div class="recap">
        <div class="recap-head"><span>Entrega</span><a href="carrito.html#envio">Cambiar</a></div>
        <p>${ship.name}${cart.urgent ? `, urgente en ${URGENT_TIME}` : ''}<br>${ship.pickup ? ship.detail : ship.quote === 'suc' ? `Sucursal más cercana a ${esc(customer.localidad)} (${esc(cart.cp)})` : addr ? esc(addr) : '<span style="color:var(--danger)">Falta la dirección de entrega.</span> <a href="datos.html">Agregarla</a>'}</p>
      </div>`;
    $('#confirm-btn').innerHTML = payment === 'mp'
      ? `<span class="btn-pay">Pagar <b>${fmt(o.total)}</b> <span class="nw">con Mercado Pago</span></span>`
      : `<span class="btn-pay">Confirmar pedido <span class="nw">de <b>${fmt(o.total)}</b></span></span>`;
  }

  $('#pay-options').addEventListener('change', (e) => {
    payment = e.target.value;
    store.set('payment', payment);
    $('#pay-error').hidden = true;
    render();
    $(`input[value="${payment}"]`).focus({ preventScroll: true });
  });

  $('#pay-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!payment) {
      const err = $('#pay-error');
      err.textContent = 'Elegí una forma de pago.';
      err.hidden = false;
      $('#pay-options input:not(:disabled)').focus();
      return;
    }
    const o = priceOrder(cart, payment);
    const btn = $('#confirm-btn');
    if (btn.disabled) return;
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = `<span class="btn-spin" aria-hidden="true"></span>${payment === 'mp' ? 'Abriendo Mercado Pago' : 'Confirmando'}`;
    const user = store.get('user', null);
    const address = ship.pickup ? '' : [ship.quote === 'suc' ? '' : customer.direccion, customer.localidad, customer.region, cart.cp].filter(Boolean).join(', ');
    const order = {
      no: 'IT-' + String(Date.now()).slice(-6), total: o.total, payment, ship: ship.name, shipId: ship.id, pickup: !!ship.pickup,
      urgent: !!o.urgent, cp: cart.cp || '', address, date: new Date().toISOString(),
      // Transferencia espera el comprobante; efectivo y Mercado Pago (aprobado en la demo) pasan a producción.
      status: payment === 'transferencia' ? 'pago' : 'produccion',
      email: (user && user.email) || customer.email || '', nombre: customer.nombre,
      items: cart.items, coupon: cart.coupon,
    };
    // La pausa imita la respuesta del servidor.
    setTimeout(() => {
      store.set('lastOrder', order);
      saveOrder(order);
      store.set('cart', emptyCart());
      store.del('payment');
      updateCartBadge();
      showDone(order, customer, o);
    }, prefersReduced() ? 0 : 700);
  });

  render();
};

// Cuándo está listo: urgente en URGENT_TIME; si no, el tiempo más largo de los tamaños pedidos.
function readyIn(order) {
  if (order.urgent) return URGENT_TIME;
  const times = order.items.filter((it) => !isProd(it)).map((it) => sizeById(it.size).time);
  if (!times.length) return '';
  return times.includes('72 hs') ? '72 hs' : '24 hs';
}

function copyRow(label, value, shown = value) {
  return `<div class="r"><span>${label}</span><span class="copy-val"><b>${esc(shown)}</b><button class="icon-btn copy-btn" type="button" data-copy="${esc(value)}" data-copy-label="${esc(label.toLowerCase())}" aria-label="Copiar ${esc(label.toLowerCase())}"><i class="ph ph-copy" aria-hidden="true"></i></button></span></div>`;
}

function showDone(order, customer, o) {
  const root = $('#pay-root');
  const ship = SHIPPING.find((s) => s.id === order.shipId);
  const ready = readyIn(order);
  const wa = `https://api.whatsapp.com/send?phone=5491133563406&text=${encodeURIComponent('Hola, les mando el comprobante del pedido ' + order.no)}`;
  const waLink = (txt) => `<a href="${wa}" target="_blank" rel="noopener">${txt}</a>`;

  const delivery = order.pickup
    ? `<li><i class="ph ph-storefront" aria-hidden="true"></i><span>Lo retirás en <b>${esc(ship.address)}</b>, ${esc(lcFirst(ship.hours))}${ready ? `. Va a estar listo en ${ready}` : ''}. Para retirar, mostrá tu DNI y el número de pedido.</span></li>`
    : ship.quote === 'suc'
      ? `<li><i class="ph ph-buildings" aria-hidden="true"></i><span>Lo mandamos por Andreani a la sucursal más cercana a <b>${esc(order.address)}</b>${ready ? `. Sale del laboratorio en ${ready}` : ''}. Te avisamos por WhatsApp a qué sucursal llega.</span></li>`
      : `<li><i class="ph ph-truck" aria-hidden="true"></i><span>Lo enviamos a <b>${esc(order.address)}</b> por ${esc(ship.carrier)}${ready ? `. Sale del laboratorio en ${ready}` : ''}.</span></li>`;
  const notify = `<li><i class="i-wa" aria-hidden="true"></i><span>Te avisamos por WhatsApp al ${esc(customer.telefono)} cuando esté listo${customer.email ? ` y te mandamos el detalle a ${esc(customer.email)}` : ''}.</span></li>`;

  const byPayment = {
    transferencia: `
      <div class="done-step">
        <h2>Para terminar, transferí ${fmt(order.total)}</h2>
        <div class="bank">
          ${copyRow('Total', String(Math.round(order.total)), fmt(order.total))}
          ${copyRow('Alias', 'ALIAS.DE.EJEMPLO')}
          ${copyRow('CBU', '0000000000000000000000')}
          <div class="r"><span>Titular</span><b>Datos de ejemplo</b></div>
        </div>
        <a class="btn btn-wa" href="${wa}" target="_blank" rel="noopener"><i class="i-wa" aria-hidden="true"></i>Mandar el comprobante por WhatsApp</a>
        <p class="field-help">Empezamos a revelar cuando se acredita la transferencia.</p>
      </div>`,
    efectivo: `<li><i class="ph ph-money" aria-hidden="true"></i><span>Pagás <b>${fmt(order.total)}</b> en efectivo cuando retirás.</span></li>`,
    mp: `<li><i class="ph ph-credit-card" aria-hidden="true"></i><span>En el sitio real, acá se abre Mercado Pago para pagar ${fmt(order.total)}. Cuando se aprueba el pago, empezamos a revelar.</span></li>`,
  };
  const isTransfer = order.payment === 'transferencia';
  const user = store.get('user', null);

  root.innerHTML = `
    <div class="done-wrap">
      <div class="done-box">
        <span class="done-icon"><i class="ph ph-check" aria-hidden="true"></i></span>
        <div class="done-title">
          <h1>¡Gracias, ${esc(customer.nombre)}! Recibimos tu pedido.</h1>
          <p class="order-no">Pedido <b>${order.no}</b> · ${fmt(order.total)}</p>
        </div>
        ${isTransfer ? byPayment.transferencia : ''}
        <ul class="next-steps">
          ${isTransfer ? '' : byPayment[order.payment]}
          ${delivery}
          ${notify}
        </ul>
        <details class="oc-detail done-detail">
          <summary>Ver el detalle del pedido<i class="ph ph-caret-down" aria-hidden="true"></i></summary>
          <div class="oc-body">
            <div class="sum-mini">${o.lines.map((l) => `<div class="r"><span>${esc(lineLabel(l.item))}</span><span>${fmt(l.total)}</span></div>`).join('')}</div>
            ${totalsHTML(o, { showMinNote: false })}
          </div>
        </details>
        ${user
          ? `<div class="done-actions"><a class="btn btn-primary" href="cuenta.html#pedidos">Ver mis pedidos</a><a class="btn btn-ghost" href="index.html">Volver al inicio</a></div>`
          : `<a class="btn btn-primary" href="index.html">Volver al inicio</a>
             <p class="muted done-signup"><a href="registro.html?volver=cuenta.html">Creá una cuenta</a> con ${order.email ? `<b>${esc(order.email)}</b>` : 'tu correo'} para seguir este pedido y comprar más rápido la próxima vez.</p>`}
        <p class="field-help">¿Algo no está bien? ${waLink('Escribinos por WhatsApp')} con el número de pedido.</p>
      </div>
    </div>`;

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const done = () => toast(`Copiaste ${b.dataset.copyLabel === 'total' ? 'el monto' : 'el ' + b.dataset.copyLabel}.`);
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, () => toast('No se pudo copiar. Copialo a mano.', 'error'));
    else toast('No se pudo copiar. Copialo a mano.', 'error');
  });
  document.title = `Pedido ${order.no} | Imprimí tus fotos`;
  scrollTo(0, 0);
  $('h1', root).setAttribute('tabindex', '-1');
  $('h1', root).focus({ preventScroll: true });
}
