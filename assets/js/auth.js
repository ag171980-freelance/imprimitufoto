/* Ingreso y registro simulados: cualquier dato válido funciona. */

function initPwToggles() {
  $$('[data-pw]').forEach((b) => b.addEventListener('click', () => {
    const input = $('input', b.parentElement);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    b.innerHTML = `<i class="ph ph-${show ? 'eye-slash' : 'eye'}" aria-hidden="true"></i>`;
  }));
}
function clearErrorsOnInput(form) {
  form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') setFieldError(e.target, ''); });
}
// Página a la que se vuelve después de ingresar (?volver=datos.html). Solo páginas propias.
function backTarget() {
  const to = new URLSearchParams(location.search).get('volver');
  return to && /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(to) && !/^(ingresar|registro)\.html/.test(to) ? to : '';
}
function goBack() { location.href = backTarget() || 'index.html'; }

const emailRule = (v) => (!v ? 'Escribí tu correo.' : isEmail(v) ? '' : 'Revisá el correo: parece incompleto.');

window.PAGES.ingresar = function () {
  const views = { login: $('#login'), recover: $('#recover'), sent: $('#recover-sent'), signed: $('#signed') };
  const form = views.login;
  const recover = views.recover;
  const back = backTarget();
  initPwToggles();
  clearErrorsOnInput(form);
  clearErrorsOnInput(recover);

  // Los enlaces a registro conservan a dónde volver.
  if (back) $('#signup-link').href = 'registro.html?volver=' + encodeURIComponent(back);

  // "Comprar sin cuenta" lleva a donde tiene sentido según el carrito.
  const guest = $('#guest-link');
  if (back === 'datos.html') { guest.href = 'datos.html'; guest.textContent = 'Seguir sin cuenta'; }
  else if (getCart().items.length) { guest.href = 'carrito.html'; guest.textContent = 'Comprar sin cuenta'; }
  else { guest.href = 'revelar.html'; guest.textContent = 'Subir fotos sin cuenta'; }

  function show(name, focus) {
    Object.entries(views).forEach(([k, el]) => { el.hidden = k !== name; });
    document.title = `${name === 'recover' || name === 'sent' ? 'Recuperar contraseña' : 'Ingresar'} | Imprimí tus fotos`;
    if (focus) (typeof focus === 'string' ? $(focus) : focus).focus();
  }

  function route(focus) {
    const user = store.get('user', null);
    if (location.hash === '#recuperar') return show('recover', focus && '#r-email');
    if (user) {
      $('#signed-mail').textContent = user.email;
      $('#signed-initial').textContent = (user.nombre || user.email).trim().charAt(0).toUpperCase();
      const labels = { 'datos.html': 'Seguir con la compra', 'carrito.html': 'Volver al carrito', 'revelar.html': 'Volver a subir fotos' };
      const cont = $('#signed-continue');
      cont.href = back || 'index.html';
      cont.textContent = labels[back.split('?')[0]] || (back ? 'Seguir' : 'Ir al inicio');
      return show('signed', focus && cont);
    }
    show('login', focus && '#email');
  }

  // Cambio de vista con el historial: el botón Atrás del navegador vuelve a la vista anterior.
  $$('[data-view]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (a.dataset.view === 'recover') {
      recover.elements.email.value = form.elements.email.value.trim();
      history.pushState(null, '', '#recuperar');
    } else {
      history.pushState(null, '', location.pathname + location.search);
    }
    route(true);
  }));
  window.addEventListener('popstate', () => route(true));

  // Aviso de mayúsculas activadas en la contraseña.
  const caps = $('#caps-note');
  ['keydown', 'keyup'].forEach((ev) => form.elements.password.addEventListener(ev, (e) => {
    if (e.getModifierState) caps.hidden = !e.getModifierState('CapsLock');
  }));
  form.elements.password.addEventListener('blur', () => { caps.hidden = true; });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      email: emailRule,
      password: (v) => (v ? '' : 'Escribí tu contraseña.'),
    });
    if (!ok) return;
    const btn = $('#login-btn');
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="btn-spin" aria-hidden="true"></span>Ingresando';
    const email = form.elements.email.value.trim();
    const prev = store.get('account', null);
    const user = prev && prev.email === email ? prev : { email, nombre: email.split('@')[0].replace(/[._\d]+/g, ' ').trim().replace(/(^|\s)\w/g, (c) => c.toUpperCase()) };
    // Demo: cualquier contraseña sirve. La pausa imita la respuesta del servidor.
    setTimeout(() => { store.set('user', user); goBack(); }, prefersReduced() ? 0 : 650);
  });

  recover.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm(recover, { email: emailRule })) return;
    $('#sent-mail').textContent = recover.elements.email.value.trim();
    show('sent', views.sent);
  });

  $('#signed-out').addEventListener('click', () => {
    store.del('user');
    renderHeader();
    toast('Cerraste sesión.', 'info');
    route(true);
  });

  route(false);
};

window.PAGES.registro = function () {
  const form = $('#signup');
  const back = backTarget();
  if (back) $('#login-link').href = 'ingresar.html?volver=' + encodeURIComponent(back);
  initPwToggles();
  clearErrorsOnInput(form);
  const meter = $('#pw-meter');
  form.elements.password.addEventListener('input', (e) => {
    const v = e.target.value;
    let s = 0;
    if (v.length >= 8) s++;
    if (v.length >= 8 && /\d/.test(v) && /[a-zA-Z]/.test(v)) s++;
    if (v.length >= 12 && /[^a-zA-Z0-9]/.test(v)) s++;
    meter.dataset.s = v ? Math.max(1, s) : 0;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      nombre: (v) => (v ? '' : 'Escribí tu nombre.'),
      apellido: (v) => (v ? '' : 'Escribí tu apellido.'),
      email: (v) => (!v ? 'Escribí tu correo.' : isEmail(v) ? '' : 'Revisá el correo: parece incompleto.'),
      telefono: (v) => (!v ? 'Escribí tu teléfono.' : v.replace(/\D/g, '').length >= 8 ? '' : 'Revisá el teléfono: faltan números.'),
      password: (v) => (v.length >= 8 ? '' : 'La contraseña necesita al menos 8 caracteres.'),
    });
    if (!ok) return;
    const { nombre, apellido, email, telefono } = Object.fromEntries(new FormData(form).entries());
    const user = { nombre, apellido, email, telefono };
    store.set('account', user);
    store.set('user', user);
    goBack();
  });
};
