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
    ${totalsHTML(o)}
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

  const ship = SHIPPING.find((s) => s.id === cart.shipping);
  $('#address-note').textContent = ship.pickup
    ? `Elegiste ${lcFirst(ship.name)}, así que la dirección es opcional.`
    : 'Elegiste envío a domicilio: completá la dirección para que el pedido llegue bien.';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      nombre: (v) => (v ? '' : 'Escribí tu nombre.'),
      apellido: (v) => (v ? '' : 'Escribí tu apellido.'),
      dni: (v) => (!v ? 'Escribí tu DNI.' : /^\d{7,8}$/.test(v.replace(/\./g, '')) ? '' : 'El DNI tiene 7 u 8 números, sin puntos.'),
      telefono: (v) => (!v ? 'Escribí un teléfono de contacto.' : v.replace(/\D/g, '').length >= 8 ? '' : 'Revisá el teléfono: faltan números.'),
      email: (v) => (!v || isEmail(v) ? '' : 'Revisá el correo: parece incompleto.'),
    });
    if (!ok) return;
    const data = Object.fromEntries(new FormData(form).entries());
    data.dni = data.dni.replace(/\./g, '');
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
    { id: 'efectivo', icon: 'money', name: 'Efectivo al retirar', detail: ship.pickup ? 'Pagás en el local cuando buscás tus fotos.' : 'Solo disponible si retirás en el local.', disabled: !ship.pickup },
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
        <p>${ship.name}${cart.urgent ? ', urgente en 2 hs' : ''}<br>${ship.pickup ? ship.detail : addr ? esc(addr) : '<span style="color:var(--danger)">Falta la dirección de entrega.</span> <a href="datos.html">Agregarla</a>'}</p>
      </div>`;
    $('#confirm-btn').innerHTML = payment === 'mp' ? `<span class="btn-pay">Pagar <b>${fmt(o.total)}</b> <span class="nw">con Mercado Pago</span></span>` : 'Confirmar pedido';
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
    const user = store.get('user', null);
    const address = ship.pickup ? '' : [customer.direccion, customer.localidad, customer.region, customer.cp].filter(Boolean).join(', ');
    const order = {
      no: 'IT-' + String(Date.now()).slice(-6), total: o.total, payment, ship: ship.name, shipId: ship.id, pickup: !!ship.pickup,
      urgent: !!cart.urgent, address, date: new Date().toISOString(),
      // Transferencia espera el comprobante; efectivo y Mercado Pago (aprobado en la demo) pasan a producción.
      status: payment === 'transferencia' ? 'pago' : 'produccion',
      email: (user && user.email) || customer.email || '', nombre: customer.nombre,
      items: cart.items, coupon: cart.coupon,
    };
    store.set('lastOrder', order);
    saveOrder(order);
    store.set('cart', emptyCart());
    store.del('payment');
    updateCartBadge();
    showDone(order, customer);
  });

  render();
};

function showDone(order, customer) {
  const root = $('#pay-root');
  const byPayment = {
    transferencia: `
      <div class="bank">
        <div class="r"><span>Total a transferir</span><b>${fmt(order.total)}</b></div>
        <div class="r"><span>Alias</span><b>ALIAS.DE.EJEMPLO</b></div>
        <div class="r"><span>CBU</span><b>0000000000000000000000</b></div>
        <div class="r"><span>Titular</span><b>Datos de ejemplo</b></div>
      </div>
      <ul class="next-steps">
        <li><i class="i-wa" aria-hidden="true"></i><span>Mandanos el comprobante por WhatsApp al 11 3356-3406 con el número de pedido.</span></li>
        <li><i class="ph ph-clock" aria-hidden="true"></i><span>Empezamos a revelar cuando se acredita la transferencia.</span></li>
      </ul>`,
    efectivo: `
      <ul class="next-steps">
        <li><i class="ph ph-money" aria-hidden="true"></i><span>Pagás ${fmt(order.total)} en efectivo cuando retirás.</span></li>
        <li><i class="i-wa" aria-hidden="true"></i><span>Te avisamos por WhatsApp cuando tus fotos estén listas.</span></li>
        <li><i class="ph ph-identification-card" aria-hidden="true"></i><span>Para retirar, mostrá tu DNI y el número de pedido.</span></li>
      </ul>`,
    mp: `
      <ul class="next-steps">
        <li><i class="ph ph-credit-card" aria-hidden="true"></i><span>En el sitio real, acá se abre Mercado Pago para pagar ${fmt(order.total)}.</span></li>
        <li><i class="i-wa" aria-hidden="true"></i><span>Cuando se aprueba el pago, te avisamos por WhatsApp y empezamos a revelar.</span></li>
      </ul>`,
  };
  root.innerHTML = `
    <div style="max-width:640px;margin:48px auto 96px">
      <div class="done-box">
        <span class="done-icon"><i class="ph ph-check" aria-hidden="true"></i></span>
        <div style="display:grid;gap:.5rem">
          <h1>¡Gracias, ${esc(customer.nombre)}! Recibimos tu pedido.</h1>
          <p class="order-no">Número de pedido <b>${order.no}</b>. ${order.pickup ? 'Lo retirás en: ' : 'Entrega: '}${esc(lcFirst(order.ship))}.</p>
        </div>
        ${byPayment[order.payment]}
        ${store.get('user', null)
          ? `<div class="done-actions"><a class="btn btn-primary" href="cuenta.html#pedidos">Ver mis pedidos</a><a class="btn btn-ghost" href="index.html">Volver al inicio</a></div>`
          : `<a class="btn btn-primary" href="index.html">Volver al inicio</a>
             <p class="muted done-signup"><a href="registro.html?volver=cuenta.html">Creá una cuenta</a> con ${order.email ? `<b>${esc(order.email)}</b>` : 'tu correo'} para seguir este pedido y comprar más rápido la próxima vez.</p>`}
      </div>
    </div>`;
  scrollTo(0, 0);
}
