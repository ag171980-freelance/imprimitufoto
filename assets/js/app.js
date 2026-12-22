/* Imprimí tus fotos - demo estática de rediseño.
   Todo el estado vive en localStorage: no hay backend. */

/* ---------- Datos (precios tomados de imprimitusfotos.com, 12/2026) ---------- */
const SIZES = [
  { id: '9x13',   name: '9×13',          w: 9,  h: 13, price: 899,   disc: true,  time: '24 hs' },
  { id: '9x13p',  name: '9×13 Polaroid', w: 9,  h: 13, price: 999,   disc: true,  time: '24 hs', polaroid: true },
  { id: '10x15',  name: '10×15',         w: 10, h: 15, price: 999,   disc: true,  time: '24 hs', popular: true },
  { id: '13x18',  name: '13×18',         w: 13, h: 18, price: 1300,  disc: true,  time: '24 hs' },
  { id: '15x21',  name: '15×21',         w: 15, h: 21, price: 2200,  disc: true,  time: '24 hs' },
  { id: '20x25',  name: '20×25',         w: 20, h: 25, price: 3450,  disc: false, time: '24 hs' },
  { id: '20x30',  name: '20×30',         w: 20, h: 30, price: 3500,  disc: false, time: '24 hs' },
  { id: '30x45',  name: '30×45',         w: 30, h: 45, price: 14500, disc: false, time: '72 hs', mateOnly: true },
  { id: '40x50',  name: '40×50',         w: 40, h: 50, price: 18900, disc: false, time: '72 hs', mateOnly: true },
];

// Descuento por cantidad, para fotos del mismo tamaño.
const TIERS = [
  { min: 50,  pct: 10 },
  { min: 100, pct: 15 },
  { min: 200, pct: 20 },
];

const MIN_ORDER = 7500;

// Opciones y precios del checkout de la web actual (12/2026). Horarios, de sus preguntas frecuentes.
// CABA y GBA tienen tarifa fija; el resto se cotiza con Andreani según el código postal y el paquete.
const SHIPPING = [
  { id: 'retiro-centro', name: 'Retiro en el local del Centro', detail: 'Bolívar 238, CABA. Lunes a viernes de 10 a 16.', price: 0, pickup: true, urgentOk: true, icon: 'storefront',
    place: 'Centro', address: 'Bolívar 238, CABA', hours: 'Lunes a viernes de 10 a 16', maps: 'https://maps.app.goo.gl/vxKLDPZxLKf8Ey1t6' },
  { id: 'retiro-saavedra', name: 'Retiro en Saavedra', detail: 'Roque Pérez 4854, CABA. Lunes a viernes de 11 a 17.', price: 0, pickup: true, icon: 'map-pin',
    place: 'Saavedra', address: 'Roque Pérez 4854, CABA', hours: 'Lunes a viernes de 11 a 17', maps: 'https://www.google.com/maps/search/?api=1&query=Roque+P%C3%A9rez+4854%2C+CABA' },
  { id: 'caba', name: 'Envío a domicilio en CABA', detail: 'Llega en 24 hs hábiles después de que esté listo.', price: 6999, icon: 'moped', zone: 'CABA', carrier: 'OCA o Mercado Envíos', area: 'caba' },
  { id: 'gba',  name: 'Envío a GBA',               detail: 'Hasta 4 km de CABA.',                          price: 8999, icon: 'truck', zone: 'GBA, hasta 4 km de CABA', carrier: 'OCA o Mercado Envíos', area: 'gba' },
  { id: 'gba2', name: 'Envío a 2do cordón GBA',    detail: 'Segundo cordón del conurbano.',                price: 12999, icon: 'truck', zone: 'GBA, segundo cordón', carrier: 'OCA o Mercado Envíos', area: 'gba' },
  { id: 'andreani-dom', name: 'Andreani a domicilio', detail: 'A todo el país.', quote: 'dom', icon: 'package', zone: 'Todo el país, a domicilio', carrier: 'Andreani' },
  { id: 'andreani-suc', name: 'Andreani a sucursal',  detail: 'Lo retirás en la sucursal de Andreani más cercana.', quote: 'suc', icon: 'buildings', zone: 'Todo el país, a sucursal', carrier: 'Andreani' },
];
const URGENT_PRICE = 9000;
const URGENT_TIME = '3 hs';

/* ---------- Código postal y cotización de envío ----------
   Zonas aproximadas por código postal de 4 cifras: 1000-1499 CABA, 1500-1999 GBA.
   En la versión final, Andreani cotiza desde el servidor con las credenciales del local.
   SIMULADO: tarifa base por región + recargo por kilo, calibrado con cotizaciones reales
   de la web actual (12/2026). */
const cpDigits = (v) => { const m = String(v || '').toUpperCase().replace(/\s/g, '').match(/^(?:[A-Z])?(\d{4})(?:[A-Z]{3})?$/); return m ? m[1] : ''; };
function cpArea(cp) {
  const n = +cpDigits(cp);
  if (!n) return '';
  if (n >= 1000 && n <= 1499) return 'caba';
  if (n >= 1500 && n <= 1999) return 'gba';
  return 'interior';
}
const AREA_NAMES = { caba: 'CABA', gba: 'GBA', interior: 'Interior del país' };
// Opciones que corresponden a un código postal. Sin código postal, solo retiro.
const shippingFor = (cp) => SHIPPING.filter((s) => s.pickup || (cpArea(cp) && (!s.area || s.area === cpArea(cp))));

function packageKg(items) {
  let kg = 0.15; // sobre y protección
  items.forEach((it) => {
    if (isProd(it)) {
      const m = String(it.name).match(/(\d+)\s*[×x]\s*(\d+)/);
      const area = m ? m[1] * m[2] : 150;
      kg += it.qty * (0.3 + area * 0.0004);
    } else {
      const s = sizeById(it.size);
      kg += itemQty(it) * s.w * s.h * 0.000025; // papel fotográfico, unos 250 g/m²
    }
  });
  return kg;
}
function quoteAndreani(kind, cp, items) {
  const n = +cpDigits(cp);
  if (!n) return null;
  const region = n < 2000 ? 'amba' : (n >= 8000 || (n >= 3300 && n < 3700) || (n >= 4000 && n < 5000)) ? 'lejos' : 'centro';
  const T = {
    dom: { amba: [11539, 1700], centro: [12969, 3000], lejos: [14578, 3800] },
    suc: { amba: [8793, 800],   centro: [10433, 3200], lejos: [11304, 3800] },
  }[kind][region];
  return Math.round(T[0] + Math.max(0, packageKg(items) - 0.5) * T[1]);
}
// Precio de una opción para un carrito. null = falta el código postal para cotizar.
function shipPrice(ship, cart) {
  if (!ship) return 0;
  if (ship.quote) return quoteAndreani(ship.quote, cart.cp, cart.items);
  return ship.price;
}

// Cupones de ejemplo para la demo.
const COUPONS = {
  BIENVENIDA10: { pct: 10, label: '10% de bienvenida' },
  VERANO15:     { pct: 15, label: '15% de verano' },
};

// VALOR DE EJEMPLO. La comisión real de Mercado Pago depende del plazo de
// acreditación elegido y de las cuotas; definirla con el cliente.
const MP_FEE_PCT = 6;

const PAPERS  = { brillo: 'Brillo', mate: 'Mate' };
const BORDERS = { sin: 'Sin borde', con: 'Con borde blanco' };

const SAMPLE_PHOTOS = [1011, 1015, 1025, 1027, 1035, 1062, 64, 237]
  .map((id) => `https://picsum.photos/id/${id}/480/640`);

/* ---------- Utilidades ---------- */
const $  = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const fmt = (n) => '$\u00a0' + Math.round(n).toLocaleString('es-AR');
const sizeById = (id) => SIZES.find((s) => s.id === id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Miniatura liviana de una foto subida, para poder guardarla en localStorage. */
function makeThumb(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 420;
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * r);
      c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve({ src: c.toDataURL('image/jpeg', .72), land: img.width > img.height });
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

function tierFor(qty) {
  let t = null;
  for (const tier of TIERS) if (qty >= tier.min) t = tier;
  return t;
}
function nextTier(qty) {
  return TIERS.find((t) => qty < t.min) || null;
}

/* ---------- Estado ---------- */
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('itf_' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem('itf_' + key, JSON.stringify(val)); return true; }
    catch { toast('No hay más espacio para guardar fotos en esta demo. Probá con menos fotos.', 'error'); return false; }
  },
  del(key) { localStorage.removeItem('itf_' + key); },
};

const emptyCart = () => ({ items: [], coupon: null, shipping: null, urgent: false, cp: '' });
function getCart() {
  const c = { ...emptyCart(), ...store.get('cart', {}) };
  // Una opción de envío que ya no existe, o que no corresponde al código postal, vuelve a pedir el envío.
  if (c.shipping && !shippingFor(c.cp).some((s) => s.id === c.shipping)) c.shipping = null;
  // El urgente es solo para retirar en el local del Centro.
  if (c.urgent && !(SHIPPING.find((s) => s.id === c.shipping) || {}).urgentOk) c.urgent = false;
  return c;
}
const saveCart = (c) => { const ok = store.set('cart', c); updateCartBadge(); return ok; };
/* Hay dos tipos de ítem: revelado (size + photos, cada foto con sus copias)
   y producto (kind 'prod': álbumes, portarretratos, varios; precio unitario fijo). */
const isProd = (it) => it.kind === 'prod';
const itemQty = (it) => (isProd(it) ? it.qty : it.photos.reduce((a, p) => a + p.qty, 0));
const cartQty = (c = getCart()) => c.items.reduce((a, it) => a + itemQty(it), 0);
/* "24 copias y 2 productos" */
function cartCountLabel(c = getCart()) {
  const copies = c.items.filter((i) => !isProd(i)).reduce((a, i) => a + itemQty(i), 0);
  const prods = c.items.filter(isProd).reduce((a, i) => a + itemQty(i), 0);
  const parts = [];
  if (copies) parts.push(copies + (copies === 1 ? ' copia' : ' copias'));
  if (prods) parts.push(prods + (prods === 1 ? ' producto' : ' productos'));
  return parts.join(' y ');
}

/* ---------- Pedidos confirmados (Mi cuenta) ----------
   Estados simulados. En la versión final los cambia el local desde el panel. */
const ORDER_STATUS = {
  pago:       { label: 'Esperando el pago', icon: 'hourglass-medium', tone: 'warn' },
  produccion: { label: 'En producción',     icon: 'printer',          tone: '' },
  listo:      { label: 'Listo para retirar', icon: 'storefront',      tone: 'ok' },
  enviado:    { label: 'En camino',          icon: 'truck',           tone: '' },
  entregado:  { label: 'Entregado',          icon: 'check-circle',    tone: 'done' },
};
const getOrders = () => store.get('orders', []);
// Pedidos de la cuenta: los que se hicieron con ese correo, con o sin sesión iniciada.
const ordersFor = (email) => getOrders().filter((o) => o.email && email && o.email.toLowerCase() === email.toLowerCase());
// Guarda el pedido sin el aviso de "no hay espacio": si las fotos no entran, se guarda sin ellas.
function saveOrder(order) {
  const list = [order, ...getOrders()].slice(0, 20);
  try { localStorage.setItem('itf_orders', JSON.stringify(list)); return; } catch { /* sigue sin fotos */ }
  const slim = (o) => ({ ...o, items: o.items.map((it) => (it.photos ? { ...it, photos: it.photos.map((ph) => ({ ...ph, src: '' })) } : it)) });
  try { localStorage.setItem('itf_orders', JSON.stringify([slim(order), ...getOrders()].slice(0, 20))); } catch { /* sin historial */ }
}
/* "48 × 10×15, brillo" o "2 × Porta Retrato 10×15, negro" */
function lineLabel(it) {
  if (isProd(it)) return `${it.qty} × ${it.name}${Object.values(it.opts || {}).map((v) => ', ' + String(v).toLowerCase()).join('')}`;
  return `${itemQty(it)} × ${sizeById(it.size).name}, ${PAPERS[it.paper].toLowerCase()}`;
}

/* Calcula todo el pedido. Devuelve líneas y totales. */
function priceOrder(cart, payment = null) {
  const qtyBySize = {};
  cart.items.forEach((it) => { if (!isProd(it)) qtyBySize[it.size] = (qtyBySize[it.size] || 0) + itemQty(it); });

  const lines = cart.items.map((it) => {
    if (isProd(it)) {
      const gross = it.unit * it.qty;
      return { item: it, prod: true, qty: it.qty, tier: null, gross, disc: 0, total: gross };
    }
    const s = sizeById(it.size);
    const qty = itemQty(it);
    const tier = s.disc ? tierFor(qtyBySize[it.size]) : null;
    const gross = qty * s.price;
    const disc = tier ? Math.round(gross * tier.pct / 100) : 0;
    return { item: it, size: s, qty, tier, gross, disc, total: gross - disc, sizeQty: qtyBySize[it.size] };
  });

  const gross = lines.reduce((a, l) => a + l.gross, 0);
  const qtyDisc = lines.reduce((a, l) => a + l.disc, 0);
  const afterQty = gross - qtyDisc;
  const coupon = cart.coupon && COUPONS[cart.coupon] ? { code: cart.coupon, ...COUPONS[cart.coupon] } : null;
  const couponAmt = coupon ? Math.round(afterQty * coupon.pct / 100) : 0;
  const products = afterQty - couponAmt;
  const minAdj = lines.length && products < MIN_ORDER ? MIN_ORDER - products : 0;
  const ship = SHIPPING.find((s) => s.id === cart.shipping) || null;
  const shipQuote = shipPrice(ship, cart);
  const shipping = shipQuote || 0;
  const urgent = cart.urgent && ship && ship.urgentOk ? URGENT_PRICE : 0;
  const base = products + minAdj + shipping + urgent;
  const mpFee = payment === 'mp' ? Math.round(base * MP_FEE_PCT / 100) : 0;

  return { lines, qtyBySize, gross, qtyDisc, coupon, couponAmt, products, minAdj, ship, shipping, shipQuote, urgent, mpFee, total: base + mpFee };
}

/* ---------- Tema claro / oscuro ---------- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const btn = $('#theme-toggle');
  if (btn) {
    btn.innerHTML = `<i class="ph ph-${t === 'dark' ? 'sun' : 'moon'}" aria-hidden="true"></i>`;
    btn.setAttribute('aria-label', t === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro');
  }
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('theme', t);
  applyTheme(t);
}

/* ---------- Header y footer compartidos ---------- */
function renderHeader() {
  const el = $('#site-header');
  if (!el) return;
  const user = store.get('user', null);
  const page = document.body.dataset.page;
  const minimal = el.dataset.variant === 'checkout';
  const PRODUCTS = [
    ['revelado', 'Revelado', 'Copias, imanes y ampliaciones', 'image-square'],
    ['albumes', 'Álbumes', 'Para guardar tus fotos', 'book-open'],
    ['portarretratos', 'Porta Retratos', 'Marcos de 10×15 a 60×80', 'frame-corners'],
    ['varios', 'Varios', 'Tazas, pines, llaveros y más', 'gift'],
  ];
  const cat = document.body.dataset.cat;
  const inProducts = page === 'catalogo' || page === 'revelar' || page === 'producto';
  const nav = [
    ['index.html#precios', 'Precios', ''],
    ['envios.html', 'Envíos', 'envios'],
    ['ayuda.html', 'Ayuda', 'ayuda'],
    ['contacto.html', 'Contacto', 'contacto'],
  ];
  el.className = 'site-header';
  el.innerHTML = `
    <div class="container header-row">
      <a class="brand" href="index.html" aria-label="Imprimí tus fotos, inicio">
        <span class="brand-mark"><img src="assets/img/logo.png" alt="" width="40" height="40"></span>
        <span class="brand-name">Imprimí tus fotos</span>
      </a>
      ${minimal ? `
        <div class="header-secure"><i class="ph ph-lock-simple" aria-hidden="true"></i> <span>Compra segura</span></div>
        <div class="header-actions">
          <button class="icon-btn" id="theme-toggle" type="button"></button>
        </div>` : `
      <nav class="main-nav" aria-label="Principal">
        <div class="nav-drop">
          <button class="nav-drop-btn" type="button" aria-expanded="false" aria-controls="nav-drop-panel" ${inProducts ? 'data-current' : ''}>Productos<i class="ph ph-caret-down" aria-hidden="true"></i></button>
          <div class="nav-drop-panel" id="nav-drop-panel" hidden>
            ${PRODUCTS.map(([id, label, hint, icon]) => `<a href="${id}.html" ${id === cat ? 'aria-current="page"' : ''}><i class="ph ph-${icon}" aria-hidden="true"></i><span><strong>${label}</strong><small>${hint}</small></span></a>`).join('')}
          </div>
        </div>
        ${nav.map(([href, label, id]) => `<a href="${href}" ${id && id === page ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav>
      <div class="header-actions">
        <button class="icon-btn" id="theme-toggle" type="button"></button>
        ${user
          ? `<div class="user-menu">
               <button class="icon-btn user-btn" type="button" aria-expanded="false" aria-haspopup="true"><i class="ph ph-user-circle" aria-hidden="true"></i><span class="hide-sm">Hola, ${esc(user.nombre || 'cliente')}</span></button>
               <div class="user-pop" hidden>
                 <a href="cuenta.html" ${page === 'cuenta' ? 'aria-current="page"' : ''}>Mi cuenta</a>
                 <a href="cuenta.html#pedidos">Mis pedidos</a>
                 <button type="button" data-logout>Cerrar sesión</button>
               </div>
             </div>`
          : `<a class="icon-btn" href="${loginHref()}" aria-label="Ingresar a mi cuenta" ${page === 'ingresar' ? 'aria-current="page"' : ''}><i class="ph ph-user" aria-hidden="true"></i><span class="hide-sm">Ingresar</span></a>`}
        <a class="icon-btn cart-btn" href="carrito.html" aria-label="Carrito">
          <i class="ph ph-shopping-bag" aria-hidden="true"></i><span class="cart-count" data-cart-count>0</span>
        </a>
        <a class="btn btn-primary btn-sm hide-md" href="revelar.html">Subir fotos</a>
        <button class="icon-btn nav-toggle" type="button" aria-label="Abrir menú" aria-expanded="false"><i class="ph ph-list" aria-hidden="true"></i></button>
      </div>`}
    </div>
    ${minimal ? '' : `
    <div class="mobile-nav" hidden>
      <div class="container">
        <div class="mnav-group">
          <span class="mnav-title">Productos</span>
          ${PRODUCTS.map(([id, label, , icon]) => `<a href="${id}.html" ${id === cat ? 'aria-current="page"' : ''}><i class="ph ph-${icon}" aria-hidden="true"></i>${label}</a>`).join('')}
        </div>
        ${nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}
        <a class="btn btn-primary" href="revelar.html">Subir fotos</a>
      </div>
    </div>`}`;

  applyTheme(document.documentElement.dataset.theme);
  $('#theme-toggle').addEventListener('click', toggleTheme);

  const tog = $('.nav-toggle', el);
  if (tog) tog.addEventListener('click', () => {
    const mn = $('.mobile-nav', el);
    const open = mn.hidden;
    mn.hidden = !open;
    tog.setAttribute('aria-expanded', String(open));
    tog.innerHTML = `<i class="ph ph-${open ? 'x' : 'list'}" aria-hidden="true"></i>`;
  });
  $$('.mobile-nav a', el).forEach((a) => a.addEventListener('click', () => { $('.mobile-nav', el).hidden = true; }));

  // Menú Productos: se abre con clic o al pasar el mouse; se cierra con Escape, clic afuera o al salir.
  const drop = $('.nav-drop', el);
  if (drop) {
    const btn = $('.nav-drop-btn', drop);
    const panel = $('.nav-drop-panel', drop);
    let t;
    const setOpen = (open) => { panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', () => setOpen(panel.hidden));
    drop.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) { clearTimeout(t); setOpen(true); } });
    drop.addEventListener('mouseleave', () => { if (matchMedia('(hover: hover)').matches) t = setTimeout(() => setOpen(false), 180); });
    drop.addEventListener('focusout', (e) => { if (!drop.contains(e.relatedTarget)) setOpen(false); });
    document.addEventListener('click', (e) => { if (!drop.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
  }

  const ub = $('.user-btn', el);
  if (ub) {
    ub.addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = $('.user-pop', el);
      pop.hidden = !pop.hidden;
      ub.setAttribute('aria-expanded', String(!pop.hidden));
    });
    document.addEventListener('click', () => { const p = $('.user-pop', el); if (p) p.hidden = true; });
    $('[data-logout]', el).addEventListener('click', () => {
      store.del('user');
      // Mi cuenta no tiene sentido sin sesión: se vuelve al inicio.
      if (page === 'cuenta') { location.href = 'index.html'; return; }
      toast('Cerraste sesión.', 'info');
      renderHeader();
    });
  }
  updateCartBadge();
}

function updateCartBadge(bump = false) {
  const n = cartQty();
  $$('[data-cart-count]').forEach((b) => {
    b.textContent = n > 99 ? '99+' : n;
    b.hidden = n === 0;
    if (bump && !prefersReduced()) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  });
}

// Enlace a Ingresar que vuelve a la página actual después de entrar.
function loginHref() {
  const here = location.pathname.split('/').pop() || 'index.html';
  if (/^(index|ingresar|registro)\.html$/.test(here)) return 'ingresar.html';
  return 'ingresar.html?volver=' + encodeURIComponent(here + location.search);
}

function renderFooter() {
  const el = $('#site-footer');
  if (!el) return;
  el.className = 'site-footer';
  el.innerHTML = `
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand" href="index.html">
          <span class="brand-mark"><img src="assets/img/logo.png" alt="" width="40" height="40"></span>
          <span class="brand-name">Imprimí tus fotos</span>
        </a>
        <p>Revelado digital Kodak desde 2004. Envíos a todo el país.</p>
      </div>
      <div>
        <h3>Local</h3>
        <p><a class="f-link" href="https://maps.app.goo.gl/vxKLDPZxLKf8Ey1t6" target="_blank" rel="noopener"><i class="i-pin" aria-hidden="true"></i><span>Bolívar 238, CABA (C1066AAF)</span></a><br>Lunes a viernes de 10 a 16<br><a href="envios.html#retiro">Retiro en Saavedra</a></p>
      </div>
      <div>
        <h3><a href="contacto.html">Contacto</a></h3>
        <p><a class="f-link" href="https://api.whatsapp.com/send?phone=5491133563406" aria-label="WhatsApp 11 3356-3406"><i class="i-wa" aria-hidden="true"></i><span>11 3356-3406</span></a><br>
        <a class="f-link" href="tel:+541132218108" aria-label="Teléfono 11 3221-8108"><i class="i-tel" aria-hidden="true"></i><span>11 3221-8108</span></a><br>
        <a class="f-link" href="https://www.instagram.com/imprimitusfotos/" target="_blank" rel="noopener"><i class="i-ig" aria-hidden="true"></i><span>@imprimitusfotos</span></a></p>
      </div>
      <div>
        <h3>Productos</h3>
        <p><a href="revelado.html">Revelado</a><br><a href="albumes.html">Álbumes</a><br><a href="portarretratos.html">Porta Retratos</a><br><a href="varios.html">Varios</a></p>
      </div>
    </div>
    <div class="container footer-base">
      <span>© 2004-2026 Imprimí tus fotos</span>
      <span>Demo de rediseño. No es un sitio operativo.</span>
    </div>`;
}

/* ---------- Toast ---------- */
function toast(msg, type = 'ok') {
  let wrap = $('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('role', 'status'); document.body.append(wrap); }
  const t = document.createElement('div');
  t.className = 'toast toast-' + type;
  t.innerHTML = `<i class="ph-fill ph-${type === 'error' ? 'warning-circle' : type === 'info' ? 'info' : 'check-circle'}" aria-hidden="true"></i><span>${esc(msg)}</span>`;
  wrap.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}

/* ---------- Aparición al hacer scroll ---------- */
function initReveal() {
  const els = $$('.reveal');
  if (prefersReduced() || new URLSearchParams(location.search).has('shot') || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  els.forEach((e) => io.observe(e));
}

/* ---------- Validación de formularios ---------- */
function setFieldError(input, msg) {
  const field = input.closest('.field');
  const err = field && $('.field-error', field);
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (err) { err.textContent = msg || ''; err.hidden = !msg; }
}
function validateForm(form, rules) {
  let firstBad = null;
  for (const [name, check] of Object.entries(rules)) {
    const input = form.elements[name];
    if (!input) continue;
    const msg = check(input.value.trim(), input);
    setFieldError(input, msg);
    if (msg && !firstBad) firstBad = input;
  }
  if (firstBad) firstBad.focus();
  return !firstBad;
}
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/* ---------- Pasos del checkout ---------- */
function renderSteps(active) {
  const el = $('#checkout-steps');
  if (!el) return;
  const steps = [['carrito.html', 'Carrito'], ['datos.html', 'Tus datos'], ['pago.html', 'Pago']];
  el.innerHTML = steps.map(([href, label], i) => {
    const state = i < active ? 'done' : i === active ? 'current' : 'todo';
    const inner = `<span class="step-dot">${state === 'done' ? '<i class="ph ph-check" aria-hidden="true"></i>' : i + 1}</span><span class="step-label">${label}</span>`;
    return state === 'done'
      ? `<li class="step done"><a href="${href}">${inner}</a></li>`
      : `<li class="step ${state}" ${state === 'current' ? 'aria-current="step"' : ''}>${inner}</li>`;
  }).join('<li class="step-line" aria-hidden="true"></li>');
}

/* Resumen de totales reutilizable (carrito, datos, pago). */
function totalsHTML(o, { showMinNote = true } = {}) {
  const row = (label, val, cls = '') => `<div class="sum-row ${cls}"><dt>${label}</dt><dd>${val}</dd></div>`;
  return `
    <dl class="sum-list">
      ${row('Productos', fmt(o.gross))}
      ${o.qtyDisc ? row('Descuento por cantidad', '- ' + fmt(o.qtyDisc), 'is-saving') : ''}
      ${o.coupon ? row(`Cupón ${esc(o.coupon.code)}`, '- ' + fmt(o.couponAmt), 'is-saving') : ''}
      ${o.minAdj ? row('Ajuste a compra mínima', fmt(o.minAdj), 'is-adjust') : ''}
      ${row('Envío', !o.ship ? '<span class="muted">A elegir</span>' : o.shipQuote == null ? '<span class="muted">Falta el código postal</span>' : o.shipping ? fmt(o.shipping) : 'Gratis')}
      ${o.urgent ? row(`Retiro urgente ${URGENT_TIME}`, fmt(o.urgent)) : ''}
      ${o.mpFee ? row(`Comisión Mercado Pago (${MP_FEE_PCT}%)`, fmt(o.mpFee)) : ''}
      <div class="sum-row sum-total"><dt>Total</dt><dd>${fmt(o.total)}</dd></div>
    </dl>
    ${showMinNote ? `<p class="sum-note"><i class="ph ph-info" aria-hidden="true"></i> Compra mínima ${fmt(MIN_ORDER)} en productos.</p>` : ''}`;
}


/* ---------- Pedido de ejemplo para presentar la demo ----------
   ?demo=pedido  carrito con varias copias (supera el mínimo)
   ?demo=minimo  carrito chico, debajo de la compra mínima
   ?demo=pago    carrito + datos cargados, para ir directo al pago
   ?demo=cuenta  sesión iniciada con tres pedidos anteriores (cuenta.html) */
function seedDemo(kind) {
  const ph = (ids) => ids.map((id) => ({ name: 'foto-' + id + '.jpg', src: 'https://picsum.photos/id/' + id + '/420/560', land: false, qty: 1 }));
  if (kind === 'cuenta') {
    const user = { nombre: 'Lucía', apellido: 'Ferreyra', email: 'lucia.ferreyra@correo.com', telefono: '11 4785-2290', promos: true };
    store.set('account', user);
    store.set('user', user);
    store.set('customer', { ...user, dni: '34567812', pais: 'Argentina', region: 'Ciudad Autónoma de Buenos Aires', direccion: 'Av. Corrientes 1847, 3° B', localidad: 'CABA', cp: '1045' });
    const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
    const order = (no, n, status, items, shipId, payment) => {
      const sh = SHIPPING.find((x) => x.id === shipId);
      const total = priceOrder({ ...emptyCart(), items, shipping: shipId, cp: '1045' }, payment).total;
      return { no, date: day(n), status, items, total, payment, email: user.email, nombre: user.nombre, shipId, cp: '1045', ship: sh.name, pickup: !!sh.pickup, urgent: false, address: sh.pickup ? '' : 'Av. Corrientes 1847, 3° B, CABA, 1045' };
    };
    store.set('orders', [
      order('IT-482913', 0, 'pago', [{ id: 'o1', size: '10x15', paper: 'brillo', border: 'sin', photos: ph([1011, 1015, 1025, 1027, 1035, 1062]).map((p) => ({ ...p, qty: 4 })) }], 'retiro-centro', 'transferencia'),
      order('IT-471205', 6, 'listo', [
        { id: 'o2', size: '15x21', paper: 'mate', border: 'con', photos: ph([1039, 1016, 64]) },
        { id: 'o3', kind: 'prod', slug: 'porta-retrato-10x15-marco-fino', name: 'Porta Retrato 10×15 marco fino', img: 'assets/img/productos/bda_1-300x400.jpg', unit: 3999, qty: 2, opts: { Color: 'Negro' } },
      ], 'retiro-centro', 'efectivo'),
      order('IT-436877', 41, 'entregado', [{ id: 'o4', size: '10x15', paper: 'brillo', border: 'sin', photos: ph([237, 1062, 1025, 1011, 1027, 1035, 1015, 64]).map((p) => ({ ...p, qty: 8 })) }], 'caba', 'mp'),
    ]);
    return;
  }
  const items = kind === 'minimo'
    ? [{ id: 'd1', size: '13x18', paper: 'brillo', border: 'sin', photos: ph([1027]) }]
    : [
        { id: 'd1', size: '10x15', paper: 'brillo', border: 'sin', photos: ph([1011, 1015, 1025, 1027, 1035, 1062, 64, 237]).map((p, i) => ({ ...p, qty: i < 4 ? 8 : 6 })) },
        { id: 'd2', size: '15x21', paper: 'mate', border: 'con', photos: ph([1039, 1016]) },
        { id: 'd3', kind: 'prod', slug: 'porta-retrato-10x15-marco-fino', name: 'Porta Retrato 10×15 marco fino', img: 'assets/img/productos/bda_1-300x400.jpg', unit: 3999, qty: 2, opts: { Color: 'Negro' } },
      ];
  store.set('cart', { items, coupon: null, shipping: kind === 'pago' ? 'retiro-centro' : null, urgent: false, cp: '' });
  if (kind === 'pago') store.set('customer', { nombre: 'Lucía', apellido: 'Ferreyra', dni: '34567812', telefono: '11 4785-2290', email: 'lucia.ferreyra@correo.com', pais: 'Argentina', region: 'Ciudad Autónoma de Buenos Aires', direccion: '', localidad: '', cp: '' });
}

/* ---------- Acordeones (preguntas frecuentes): abrir y cerrar con animación ---------- */
function initAccordions() {
  $$('.faq-list details').forEach((d) => {
    const body = $('.faq-body', d) || $('p', d);
    $('summary', d).addEventListener('click', (e) => {
      if (prefersReduced()) return;
      e.preventDefault();
      if (d.dataset.anim) return;
      const closing = d.open;
      d.dataset.anim = '1';
      if (!closing) d.open = true;
      d.classList.toggle('is-closing', closing);
      // Se anima la altura y también el padding inferior: si el padding no llega a 0,
      // la respuesta queda con ese alto al final y "salta" al cerrarse el details.
      const h = body.offsetHeight;
      const pb = getComputedStyle(body).paddingBottom;
      const shown = { height: h + 'px', paddingBottom: pb, opacity: 1 };
      const hidden = { height: '0px', paddingBottom: '0px', opacity: 0 };
      body.style.overflow = 'hidden';
      const a = body.animate(closing ? [shown, hidden] : [hidden, shown],
        { duration: closing ? 280 : 340, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      a.onfinish = () => {
        if (closing) d.open = false;
        a.cancel();
        d.classList.remove('is-closing');
        body.style.overflow = '';
        delete d.dataset.anim;
      };
    });
  });
}

/* ---------- Arranque ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo) seedDemo(demo);
  renderHeader();
  renderFooter();
  initReveal();
  initAccordions();
  const page = document.body.dataset.page;
  const init = window.PAGES && window.PAGES[page];
  if (init) init();
  // Recién creada la cuenta (registro.html): aviso en la página a la que se volvió.
  try {
    const hi = sessionStorage.getItem('itf_welcome');
    if (hi !== null) { sessionStorage.removeItem('itf_welcome'); toast(`Listo${hi ? ', ' + hi : ''}: ya creaste tu cuenta.`); }
  } catch (e) { /* sin sessionStorage no hay aviso */ }
});
window.PAGES = window.PAGES || {};
