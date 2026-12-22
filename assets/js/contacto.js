/* Contacto: locales con mapa (desde SHIPPING), formulario con validación y envío por WhatsApp. */
window.PAGES.contacto = function () {
  // Locales: mismos datos que Envíos y el carrito.
  $('#ct-places').innerHTML = SHIPPING.filter((s) => s.pickup).map((s, i) => `
    <article class="ct-place reveal${i ? ' d1' : ''}">
      <div class="ct-map">
        <iframe title="Mapa de ${esc(s.address)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
          src="https://www.google.com/maps?q=${encodeURIComponent(s.address + ', Buenos Aires, Argentina')}&z=16&output=embed"></iframe>
      </div>
      <div class="ct-place-body">
        <h3>${esc(s.place)}</h3>
        <p class="ep-address">${esc(s.address)}</p>
        <p class="ep-hours"><i class="ph ph-clock" aria-hidden="true"></i>${esc(s.hours)}</p>
        <p class="ct-place-kind">${s.id === 'retiro-centro' ? 'Local y punto de retiro' : 'Punto de retiro'}</p>
        <a class="btn btn-ghost btn-sm" href="${s.maps}" target="_blank" rel="noopener"><i class="i-pin" aria-hidden="true"></i>Cómo llegar</a>
      </div>
    </article>`).join('');
  initReveal();

  const form = $('#ct-form');
  const done = $('#ct-done');
  const orderField = $('#ct-order-field');

  // Si ya compró o tiene cuenta, se completan nombre, mail y teléfono.
  const user = store.get('user', null);
  const c = store.get('customer', null) || {};
  const nombre = [c.nombre || user?.nombre, c.apellido || user?.apellido].filter(Boolean).join(' ');
  if (nombre) form.elements.nombre.value = nombre;
  if (c.email || user?.email) form.elements.email.value = c.email || user.email;
  if (c.telefono || user?.telefono) form.elements.telefono.value = c.telefono || user.telefono;

  // El número de pedido solo se pide cuando la consulta es sobre un pedido.
  const syncOrder = () => {
    const opt = form.elements.motivo.selectedOptions[0];
    orderField.hidden = !opt || !opt.hasAttribute('data-order');
  };
  form.elements.motivo.addEventListener('change', syncOrder);

  const rules = {
    nombre: (v) => (v ? '' : 'Escribí tu nombre.'),
    email: (v) => (!v ? 'Escribí tu mail para poder responderte.' : isEmail(v) ? '' : 'Revisá el mail: parece incompleto.'),
    telefono: (v) => (!v || v.replace(/\D/g, '').length >= 8 ? '' : 'Revisá el teléfono: faltan números.'),
    motivo: (v) => (v ? '' : 'Elegí el motivo de tu consulta.'),
    mensaje: (v) => (v.length >= 10 ? '' : v ? 'Contanos un poco más.' : 'Escribí tu consulta.'),
  };

  // Al corregir un campo con error, el aviso se va enseguida.
  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    const ev = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => { if (el.getAttribute('aria-invalid') === 'true') setFieldError(el, rules[name](el.value.trim(), el)); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm(form, rules)) return;
    const data = Object.fromEntries(new FormData(form));
    if (orderField.hidden) delete data.pedido;
    // Demo: la consulta queda guardada en el navegador. En la versión final se manda por mail.
    store.set('contact', [...store.get('contact', []), { ...data, date: new Date().toISOString() }]);
    $('#ct-done-mail').textContent = data.email;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  $('#ct-again').addEventListener('click', () => {
    form.elements.mensaje.value = '';
    form.elements.pedido.value = '';
    done.hidden = true;
    form.hidden = false;
    form.elements.mensaje.focus();
  });

  // Por WhatsApp: arma el mensaje con lo que ya escribió.
  $('#ct-wa').addEventListener('click', () => {
    const f = form.elements;
    const motivo = f.motivo.value ? f.motivo.selectedOptions[0].textContent : '';
    const lines = [
      f.nombre.value.trim() && `Hola, soy ${f.nombre.value.trim()}.`,
      motivo && `Motivo: ${motivo}.`,
      !orderField.hidden && f.pedido.value.trim() && `Pedido: ${f.pedido.value.trim()}.`,
      f.mensaje.value.trim(),
    ].filter(Boolean);
    const text = lines.length ? lines.join('\n') : 'Hola, tengo una consulta.';
    window.open(`https://api.whatsapp.com/send?phone=5491133563406&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
};
