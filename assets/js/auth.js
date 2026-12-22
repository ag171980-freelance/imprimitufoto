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
function goBack() {
  const to = new URLSearchParams(location.search).get('volver');
  location.href = to && /^[a-z]+\.html$/.test(to) ? to : 'index.html';
}

window.PAGES.ingresar = function () {
  const form = $('#login');
  initPwToggles();
  clearErrorsOnInput(form);
  $('[data-forgot]').addEventListener('click', (e) => { e.preventDefault(); toast('En el sitio real te mandamos un correo para cambiar la contraseña.', 'info'); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validateForm(form, {
      email: (v) => (!v ? 'Escribí tu correo.' : isEmail(v) ? '' : 'Revisá el correo: parece incompleto.'),
      password: (v) => (v ? '' : 'Escribí tu contraseña.'),
    });
    if (!ok) return;
    const email = form.elements.email.value.trim();
    const prev = store.get('account', null);
    const user = prev && prev.email === email ? prev : { email, nombre: email.split('@')[0].replace(/[._\d]+/g, ' ').trim().replace(/^\w/, (c) => c.toUpperCase()) };
    store.set('user', user);
    goBack();
  });
};

window.PAGES.registro = function () {
  const form = $('#signup');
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
