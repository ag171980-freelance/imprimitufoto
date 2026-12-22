/* Mi cuenta: pedidos anteriores y datos guardados. Todo sale de localStorage. */

const fmtDate = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
const PAYMENT_NAMES = { transferencia: 'Transferencia bancaria', efectivo: 'Efectivo al retirar', mp: 'Mercado Pago' };

// Qué tiene que hacer o esperar el cliente según el estado del pedido.
function statusNote(o) {
  const ship = SHIPPING.find((s) => s.id === o.shipId);
  switch (o.status) {
    case 'pago': return `Transferí ${fmt(o.total)} y mandanos el comprobante por <a href="https://api.whatsapp.com/send?phone=5491133563406&text=${encodeURIComponent('Hola, les mando el comprobante del pedido ' + o.no)}">WhatsApp</a> con el número de pedido. Empezamos cuando se acredita.`;
    case 'produccion': return 'Estamos revelando tus fotos. Te avisamos por WhatsApp cuando estén listas.';
    case 'listo': return `Ya podés retirarlo${ship && ship.pickup ? ` en ${esc(ship.address)}, ${esc(lcFirstWord(ship.hours))}` : ''}. Llevá tu DNI y el número de pedido.${o.payment === 'efectivo' ? ` Pagás ${fmt(o.total)} al retirar.` : ''}`;
    case 'enviado': return `Está en camino${ship && ship.carrier ? ` por ${esc(ship.carrier)}` : ''}. Te mandamos el seguimiento por WhatsApp.`;
    case 'entregado': return `¿Llegó algo mal? <a href="contacto.html">Escribinos</a> y lo resolvemos.`;
    default: return '';
  }
}
const lcFirstWord = (s) => s.charAt(0).toLowerCase() + s.slice(1);

function orderThumbs(o) {
  const srcs = o.items.flatMap((it) => (it.photos && it.photos.length ? it.photos.map((p) => p.src) : it.img ? [it.img] : [])).filter(Boolean);
  if (!srcs.length) return '';
  const shown = srcs.slice(0, 5);
  const more = srcs.length - shown.length;
  return `<div class="oc-thumbs" aria-hidden="true">${shown.map((s) => `<span class="tp"><img src="${esc(s)}" alt="" loading="lazy"></span>`).join('')}${more > 0 ? `<span class="oc-more">+${more}</span>` : ''}</div>`;
}

function orderCard(o) {
  const st = ORDER_STATUS[o.status] || ORDER_STATUS.produccion;
  const p = priceOrder({ ...emptyCart(), items: o.items, shipping: o.shipId, cp: o.cp || '', coupon: o.coupon || null, urgent: o.urgent }, o.payment);
  const delivery = o.pickup ? `${o.ship}` : `${o.ship}${o.address ? `<br><span class="muted">${esc(o.address)}</span>` : ''}`;
  return `
    <article class="order-card">
      <div class="oc-head">
        <div>
          <h3>Pedido ${esc(o.no)}</h3>
          <p class="muted">${fmtDate(o.date)} · ${cartCountLabel({ items: o.items })}</p>
        </div>
        <span class="badge oc-status ${st.tone ? 'is-' + st.tone : ''}"><i class="ph ph-${st.icon}" aria-hidden="true"></i>${st.label}</span>
      </div>
      ${orderThumbs(o)}
      <p class="oc-note">${statusNote(o)}</p>
      <details class="oc-detail">
        <summary>Ver detalle<i class="ph ph-caret-down" aria-hidden="true"></i></summary>
        <div class="oc-body">
          <div class="sum-mini">
            ${o.items.map((it, i) => `<div class="r"><span>${esc(lineLabel(it))}</span><span>${fmt(p.lines[i].total)}</span></div>`).join('')}
          </div>
          ${totalsHTML({ ...p, total: o.total }, { showMinNote: false })}
          <div class="form-grid two">
            <div class="recap"><div class="recap-head"><span>Entrega</span></div><p>${delivery}${o.urgent ? `<br>Retiro urgente en ${URGENT_TIME}` : ''}</p></div>
            <div class="recap"><div class="recap-head"><span>Pago</span></div><p>${PAYMENT_NAMES[o.payment] || ''}</p></div>
          </div>
          ${o.status === 'pago' ? `
            <div class="bank">
              <div class="r"><span>Total a transferir</span><b>${fmt(o.total)}</b></div>
              <div class="r"><span>Alias</span><b>ALIAS.DE.EJEMPLO</b></div>
              <div class="r"><span>CBU</span><b>0000000000000000000000</b></div>
              <div class="r"><span>Titular</span><b>Datos de ejemplo</b></div>
            </div>` : ''}
        </div>
      </details>
      <div class="oc-foot">
        <span class="oc-total"><small>Total</small><b>${fmt(o.total)}</b></span>
        <button class="btn btn-ghost btn-sm" type="button" data-repeat="${esc(o.no)}"><i class="ph ph-arrow-counter-clockwise" aria-hidden="true"></i>Repetir pedido</button>
      </div>
    </article>`;
}

window.PAGES.cuenta = function () {
  const user = store.get('user', null);
  if (!user) { location.replace('ingresar.html?volver=cuenta.html'); return; }

  const name = user.nombre || user.email.split('@')[0];
  $('#acc-initial').textContent = name.trim().charAt(0).toUpperCase();
  $('#acc-hello').textContent = `Hola, ${name}`;
  $('#acc-mail').textContent = user.email;
  $('#acc-out').addEventListener('click', () => { store.del('user'); location.href = 'index.html'; });

  // Carrito sin terminar.
  function renderCart() {
    const label = cartCountLabel();
    const box = $('#acc-cart');
    box.hidden = !label;
    if (label) box.innerHTML = `<i class="ph ph-shopping-bag" aria-hidden="true"></i><span>Tenés <b>${label}</b> en el carrito sin terminar.</span><a class="btn btn-primary btn-sm" href="carrito.html">Ir al carrito</a>`;
  }
  renderCart();

  // Pedidos.
  const orders = ordersFor(user.email);
  const list = $('#orders');
  list.innerHTML = orders.length
    ? orders.map(orderCard).join('')
    : `<div class="empty">
         <div class="print"><i class="ph ph-image" aria-hidden="true"></i></div>
         <h2>Todavía no hiciste pedidos</h2>
         <p>Cuando confirmes uno con ${esc(user.email)}, lo vas a ver acá con su estado.</p>
         <a class="btn btn-primary" href="revelar.html">Subir fotos</a>
       </div>`;

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-repeat]');
    if (!btn) return;
    const o = orders.find((x) => x.no === btn.dataset.repeat);
    const missing = o.items.some((it) => it.photos && it.photos.some((p) => !p.src));
    if (missing) { toast('Las fotos de este pedido ya no están guardadas. Subilas de nuevo.', 'error'); return; }
    const cart = getCart();
    const stamp = Date.now().toString(36);
    cart.items.push(...o.items.map((it, i) => ({ ...it, id: `r${stamp}${i}` })));
    if (!saveCart(cart)) return;
    location.href = 'carrito.html';
  });

  // Mis datos.
  const form = $('#data-form');
  const view = $('#data-view');
  const editBtn = $('#data-edit');
  const FIELDS = ['nombre', 'apellido', 'telefono', 'dni', 'direccion', 'localidad', 'cp', 'region'];

  function current() {
    const u = store.get('user', {});
    const c = store.get('customer', null);
    // Los datos de la última compra completan lo que la cuenta no tiene (DNI, dirección).
    const fromCustomer = c && (!c.email || c.email.toLowerCase() === u.email.toLowerCase()) ? c : {};
    return { ...fromCustomer, ...Object.fromEntries(Object.entries(u).filter(([, v]) => v !== '' && v != null)) };
  }

  function renderView() {
    const d = current();
    const addr = [d.direccion, d.localidad, d.region, d.cp].filter(Boolean).join(', ');
    const row = (label, val, empty) => `<div><dt>${label}</dt><dd>${val ? esc(val) : `<span class="muted">${empty}</span>`}</dd></div>`;
    view.innerHTML = `
      <dl class="acc-data">
        ${row('Nombre', [d.nombre, d.apellido].filter(Boolean).join(' '), 'Sin cargar')}
        ${row('Correo', d.email, '')}
        ${row('Teléfono', d.telefono, 'Sin cargar')}
        ${row('DNI', d.dni, 'Sin cargar')}
        ${row('Dirección de envío', addr, 'Sin cargar')}
        ${row('Promociones', d.promos ? 'Las recibís por correo' : 'No las recibís', '')}
      </dl>
      <p class="field-help">Los usamos para completar el pedido cuando comprás.</p>`;
  }

  function setEditing(on) {
    form.hidden = !on;
    view.hidden = on;
    editBtn.hidden = on;
    if (on) {
      const d = current();
      FIELDS.forEach((k) => { form.elements[k].value = d[k] || ''; setFieldError(form.elements[k], ''); });
      form.elements.promos.checked = !!d.promos;
      form.elements.nombre.focus();
    } else {
      editBtn.focus();
    }
  }
  editBtn.addEventListener('click', () => setEditing(true));
  $('#data-cancel').addEventListener('click', () => setEditing(false));
  form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') setFieldError(e.target, ''); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      nombre: (v) => (v ? '' : 'Escribí tu nombre.'),
      apellido: (v) => (v ? '' : 'Escribí tu apellido.'),
      telefono: (v) => (!v ? 'Escribí tu teléfono.' : v.replace(/\D/g, '').length >= 8 ? '' : 'Revisá el teléfono: faltan números.'),
      dni: (v) => (!v || /^\d{7,8}$/.test(v.replace(/\./g, '')) ? '' : 'El DNI tiene 7 u 8 números, sin puntos.'),
    });
    if (!ok) return;
    const d = Object.fromEntries(FIELDS.map((k) => [k, form.elements[k].value.trim()]));
    d.dni = d.dni.replace(/\./g, '');
    const promos = form.elements.promos.checked;
    const u = store.get('user', {});
    const next = { ...u, nombre: d.nombre, apellido: d.apellido, telefono: d.telefono, promos };
    store.set('user', next);
    const acc = store.get('account', null);
    if (!acc || acc.email === u.email) store.set('account', { ...(acc || {}), ...next });
    // El checkout (datos.html) se completa con esto la próxima vez.
    store.set('customer', { ...(store.get('customer', null) || {}), ...d, email: u.email, pais: 'Argentina' });
    renderHeader();
    renderView();
    setEditing(false);
    $('#acc-hello').textContent = `Hola, ${d.nombre}`;
    $('#acc-initial').textContent = d.nombre.charAt(0).toUpperCase();
    toast('Guardamos tus datos.');
  });

  renderView();
  if (location.hash === '#pedidos' && orders.length) $('#pedidos').focus({ preventScroll: true });
};
