/* Página de producto para Álbumes, Porta Retratos y Varios: producto.html?p=<slug>.
   Los datos salen de PRODUCT_DETAILS (producto-data.js) y del catálogo. Algunos productos
   llevan la foto del cliente (imanes, tazas, pines, llaveros, bastidor, tiras). */

// Colores de muestra para las opciones (aproximados, solo para el selector).
const SWATCHES = {
  'Azul': '#2f5aa8', 'Blanco': '#f6f6f4', 'Celeste': '#8fc7e8', 'Gris': '#9b9ba1', 'Madera': '#a8743f',
  'Madera clara': '#d8b07a', 'Madera oscura': '#5b3a24', 'Negro': '#1d1c20', 'Rojo': '#c62032', 'Rosa': '#f2a9c2',
  'Verde': '#3d9a5b', 'Plateado': 'linear-gradient(135deg,#f1f1f3,#a9a9b0 55%,#e4e4e8)',
  'Multicolor': 'conic-gradient(#e3001b,#ffd700,#3d9a5b,#2f5aa8,#e3001b)',
};

// La categoría va en el body antes de que se dibuje el header (marca "Productos" en el menú).
(function () {
  const d = PRODUCT_DETAILS[new URLSearchParams(location.search).get('p')];
  if (d) document.body.dataset.cat = d.cat;
})();

window.PAGES.producto = function () {
  const params = new URLSearchParams(location.search);
  const slug = params.get('p');
  const d = PRODUCT_DETAILS[slug];
  const root = $('#pd-root');

  if (!d) {
    document.title = 'Producto no encontrado | Imprimí tus fotos';
    root.innerHTML = `
      <div class="empty" style="margin:56px 0 96px">
        <div class="print" aria-hidden="true"><i class="ph ph-magnifying-glass"></i></div>
        <h1 style="font-size:1.6rem">No encontramos ese producto</h1>
        <p>Puede que el enlace esté incompleto o que el producto ya no esté a la venta.</p>
        <div style="display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center">
          ${['albumes', 'portarretratos', 'varios'].map((c) => `<a class="btn btn-ghost" href="${c}.html">${CATALOG[c].name}</a>`).join('')}
        </div>
      </div>`;
    return;
  }

  const cat = CATALOG[d.cat];
  const entry = Object.values(CATALOG).flatMap((c) => c.items).find((i) => i.slug === slug) || {};
  const opt = d.options;
  const mode = d.photos;              // 'each' = una foto por unidad; número = fotos por unidad; null = sin fotos
  const perUnit = typeof mode === 'number' ? mode : 0;
  // Texto tal cual la web actual: la primera línea va arriba, el resto en el detalle.
  const lead = d.desc[0] || '';
  const feats = d.desc.slice(1);

  const editId = params.get('edit');
  const editing = editId ? getCart().items.find((i) => i.id === editId && i.slug === slug) : null;

  const state = {
    opt: opt ? (editing && opt.values.find((v) => v.label === editing.opts[opt.label])) || opt.values[0] : null,
    qty: editing && mode !== 'each' ? editing.qty : 1,
    photos: editing && editing.photos ? editing.photos.map((p, i) => ({ ...p, id: 'p' + i })) : [],
  };
  let seq = state.photos.length;
  const unit = () => (state.opt && state.opt.price) || d.price;
  const units = () => (mode === 'each' ? state.photos.reduce((a, p) => a + p.qty, 0) : state.qty);

  /* Encabezado */
  document.title = `${d.name} | Imprimí tus fotos`;
  $('meta[name="description"]').setAttribute('content', `${d.name}. ${lead}`.trim());
  $('#crumb-cat').textContent = cat.name;
  $('#crumb-cat').href = d.cat + '.html';
  $('#crumb-name').textContent = d.name;
  $('#pd-title').textContent = d.name;
  $('#pd-lead').textContent = lead;
  $('#pd-lead').hidden = !lead;
  $('#pd-min').textContent = `Compra mínima del pedido: ${fmt(MIN_ORDER)}, sumando fotos y productos.`;
  if (d.time) { $('#pd-time').hidden = false; $('#pd-time span').textContent = `Listo en ${d.time}.`; }
  $('#pd-ask').href = waLink(d.name);
  if (editing) $('#add-btn span').textContent = 'Guardar cambios';

  /* Galería */
  const main = $('#pd-main-img');
  const showImg = (i) => {
    main.src = d.gallery[i];
    main.alt = d.gallery.length > 1 ? `${d.name}, foto ${i + 1} de ${d.gallery.length}` : d.name;
    $$('#pd-thumbs button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    if (!prefersReduced()) { main.classList.remove('is-in'); void main.offsetWidth; main.classList.add('is-in'); }
  };
  if (d.gallery.length > 1) {
    $('#pd-thumbs').innerHTML = d.gallery.map((src, i) =>
      `<button type="button" data-img="${i}" aria-label="Ver foto ${i + 1}"><img src="${src}" alt="" loading="lazy" width="120" height="120"></button>`).join('');
    $('#pd-thumbs').addEventListener('click', (e) => { const b = e.target.closest('[data-img]'); if (b) showImg(+b.dataset.img); });
  }
  showImg(0);

  /* Opciones: color con muestra, o tamaño con su precio */
  if (opt) {
    $('#pd-opts').hidden = false;
    $('#pd-opt-label').textContent = opt.label;
    const sized = opt.values.some((v) => v.price);
    $('#pd-opt-list').className = sized ? 'size-chips' : 'swatches';
    $('#pd-opt-list').innerHTML = opt.values.map((v, i) => sized
      ? `<label class="size-chip"><input type="radio" name="opt" value="${i}" ${v === state.opt ? 'checked' : ''}><strong>${esc(v.label)}</strong><span>${fmt(v.price)}</span></label>`
      : `<label class="swatch"><input type="radio" name="opt" value="${i}" ${v === state.opt ? 'checked' : ''}><span class="sw-dot" style="--sw:${SWATCHES[v.label] || 'var(--surface-2)'}" aria-hidden="true"></span>${esc(v.label)}</label>`).join('');
  }

  /* Fotos del cliente */
  const input = $('#file-input');
  const dz = $('#dropzone');
  if (mode) {
    $('#pd-photos').hidden = false;
    $('#pd-photos-title').textContent = perUnit ? `Tus ${perUnit} fotos` : 'Tus fotos';
    $('#pd-photo-hint').textContent = perUnit
      ? `Cada unidad lleva ${perUnit} fotos. Quedan mejor si todas tienen la misma orientación.`
      : 'Cada foto que subas es una unidad. Con + y - elegís cuántas querés de cada una.';
    if (perUnit) input.multiple = true;
  } else {
    input.remove();
  }

  async function addFiles(files) {
    const imgs = [...files].filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) { toast('Elegí archivos de imagen (JPG, PNG o HEIC).', 'error'); return; }
    const max = perUnit || 30;
    const room = max - state.photos.length;
    if (room <= 0) { toast(perUnit ? `Este producto lleva ${perUnit} fotos. Quitá una para cambiarla.` : 'En esta demo se pueden subir hasta 30 fotos.', 'error'); return; }
    for (const f of imgs.slice(0, room)) {
      const t = await makeThumb(f);
      if (t) state.photos.push({ id: 'p' + seq++, name: f.name, src: t.src, land: t.land, qty: 1 });
    }
    if (imgs.length > room) toast(`Se agregaron ${room} ${room === 1 ? 'foto' : 'fotos'}: ${perUnit ? `este producto lleva ${perUnit}` : 'llegaste al máximo de la demo'}.`, 'error');
    renderPhotos();
  }
  if (mode) {
    input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('is-over'); }));
    dz.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
    $('#use-samples').addEventListener('click', () => {
      const n = (perUnit || 2) - state.photos.length;
      SAMPLE_PHOTOS.slice(0, Math.max(0, n)).forEach((src, i) => state.photos.push({ id: 'p' + seq++, name: `ejemplo-${seq}.jpg`, src, land: false, qty: 1 }));
      renderPhotos();
    });
  }

  function renderPhotos() {
    if (!mode) return;
    const list = $('#pd-photo-list');
    list.innerHTML = state.photos.map((p) => `
      <div class="pd-photo" data-id="${p.id}">
        <img src="${esc(p.src)}" alt="">
        <span class="photo-name" title="${esc(p.name)}">${esc(p.name)}</span>
        ${mode === 'each' ? `
        <span class="stepper">
          <button type="button" data-step="-1" aria-label="Una menos de ${esc(p.name)}"><i class="ph ph-minus" aria-hidden="true"></i></button>
          <input type="number" min="1" max="99" value="${p.qty}" inputmode="numeric" aria-label="Cantidad de ${esc(p.name)}">
          <button type="button" data-step="1" aria-label="Una más de ${esc(p.name)}"><i class="ph ph-plus" aria-hidden="true"></i></button>
        </span>` : ''}
        <button class="pd-photo-rm" type="button" data-remove aria-label="Quitar ${esc(p.name)}"><i class="ph ph-x" aria-hidden="true"></i></button>
      </div>`).join('');
    const n = state.photos.length;
    const full = perUnit && n >= perUnit;
    $('#pd-photo-count').textContent = perUnit ? `${n} de ${perUnit}` : n ? `${n} ${n === 1 ? 'foto' : 'fotos'}` : '';
    dz.hidden = !!full;
    $('h2', dz).textContent = n ? 'Agregar otra foto' : perUnit ? `Elegir ${perUnit} fotos` : 'Elegir fotos';
    $('#use-samples').hidden = n > 0;
    renderSummary();
  }

  $('#pd-photo-list').addEventListener('click', (e) => {
    const row = e.target.closest('.pd-photo');
    if (!row) return;
    const p = state.photos.find((x) => x.id === row.dataset.id);
    if (e.target.closest('[data-remove]')) { state.photos = state.photos.filter((x) => x !== p); renderPhotos(); return; }
    const st = e.target.closest('[data-step]');
    if (st) { p.qty = Math.max(1, Math.min(99, p.qty + Number(st.dataset.step))); $('input', row).value = p.qty; renderSummary(); }
  });
  $('#pd-photo-list').addEventListener('change', (e) => {
    if (e.target.type !== 'number') return;
    const p = state.photos.find((x) => x.id === e.target.closest('.pd-photo').dataset.id);
    p.qty = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1));
    e.target.value = p.qty;
    renderSummary();
  });

  /* Cantidad (no aplica cuando cada foto es una unidad) */
  const qtyInput = $('#qty');
  if (mode === 'each') $('#pd-qty').hidden = true;
  qtyInput.value = state.qty;
  $('#pd-qty').addEventListener('click', (e) => {
    const b = e.target.closest('[data-qty]');
    if (!b) return;
    state.qty = Math.max(1, Math.min(99, state.qty + Number(b.dataset.qty)));
    qtyInput.value = state.qty;
    renderSummary();
  });
  qtyInput.addEventListener('change', () => {
    state.qty = Math.max(1, Math.min(99, parseInt(qtyInput.value, 10) || 1));
    qtyInput.value = state.qty;
    renderSummary();
  });

  function missingPhotos() {
    if (!mode) return 0;
    return perUnit ? perUnit - state.photos.length : state.photos.length ? 0 : 1;
  }

  function renderSummary() {
    $('#pd-price').textContent = fmt(unit());
    if (opt) $('#pd-opt-value').textContent = state.opt.label;
    const n = units();
    const miss = missingPhotos();
    $('#pd-sum').innerHTML = miss
      ? `<p class="muted">${perUnit ? `Subí ${miss === perUnit ? `las ${perUnit} fotos` : `${miss} ${miss === 1 ? 'foto más' : 'fotos más'}`} para ver el total.` : 'Subí al menos una foto para ver el total.'}</p>`
      : `<div class="r"><span>${n} × ${fmt(unit())}</span><span>${fmt(n * unit())}</span></div>
         <div class="r total"><span>Total</span><span>${fmt(n * unit())}</span></div>`;
    $('#add-btn').disabled = miss > 0;
  }

  $('#pd-form').addEventListener('change', (e) => {
    if (e.target.name !== 'opt') return;
    state.opt = opt.values[+e.target.value];
    renderSummary();
  });

  $('#pd-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (missingPhotos()) return;
    const c = getCart();
    const opts = state.opt ? { [opt.label]: state.opt.label } : {};
    const item = {
      id: editing ? editing.id : 'it' + Date.now(),
      kind: 'prod', slug, name: d.name, img: entry.img || d.gallery[0], unit: unit(), qty: units(), opts,
    };
    if (mode) item.photos = state.photos.map(({ name, src, land, qty }) => ({ name, src, land, qty: mode === 'each' ? qty : 1 }));

    // El mismo producto sin fotos y con la misma opción se suma a la línea que ya está.
    const same = !editing && !mode && c.items.find((i) => i.slug === slug && JSON.stringify(i.opts) === JSON.stringify(opts));
    if (same) same.qty = Math.min(99, same.qty + item.qty);
    else if (editing) c.items = c.items.map((i) => (i.id === editing.id ? item : i));
    else c.items.push(item);
    if (!saveCart(c)) return;
    updateCartBadge(true);
    if (editing) { location.href = 'carrito.html'; return; }

    toast(`Agregaste ${item.qty} × ${d.name}${state.opt ? ` (${state.opt.label.toLowerCase()})` : ''} al carrito.`);
    state.photos = [];
    state.qty = 1;
    qtyInput.value = 1;
    renderPhotos();
    renderSummary();
    $('#go-cart').hidden = false;
    $('#go-cart').classList.replace('btn-ghost', 'btn-dark');
  });

  /* Detalle */
  const specs = d.specs;
  $('#pd-feats').innerHTML = feats.map((f) => `<p>${esc(f)}</p>`).join('');
  $('#pd-feats').hidden = !feats.length;
  $('#pd-specs').innerHTML = specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#pd-specs').hidden = !specs.length;
  if (!specs.length) $('#pd-spec').classList.add('no-specs');

  /* Relacionados: los más populares de la misma categoría */
  const rel = cat.items.filter((i) => i.slug !== slug).sort((a, b) => a.pop - b.pop).slice(0, 4);
  $('#rel-title').textContent = `Más en ${cat.name}`;
  $('#rel-all').href = d.cat + '.html';
  $('#rel-all').innerHTML = `Ver todos<i class="ph ph-arrow-right" aria-hidden="true"></i>`;
  $('#pd-rel').innerHTML = rel.map((p) => productCard(p, { heading: 'h3' })).join('');

  renderPhotos();
  renderSummary();
  if (getCart().items.length) $('#go-cart').hidden = false;
};
