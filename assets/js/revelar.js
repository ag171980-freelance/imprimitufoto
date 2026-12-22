window.PAGES.revelar = function () {
  const params = new URLSearchParams(location.search);
  const editId = params.get('edit');
  const cart = getCart();
  const editing = editId ? cart.items.find((i) => i.id === editId) : null;

  const state = {
    size: editing ? editing.size : (sizeById(params.get('t')) ? params.get('t') : '10x15'),
    paper: editing ? editing.paper : 'brillo',
    border: editing ? editing.border : 'sin',
    photos: editing ? editing.photos.map((p, i) => ({ ...p, id: 'p' + i })) : [],
  };
  let seq = state.photos.length;

  const form = $('#config');
  const grid = $('#photo-grid');
  const dz = $('#dropzone');
  const input = $('#file-input');

  if (editing) {
    $('#add-btn span').textContent = 'Guardar cambios';
    form.elements.paper.value = state.paper;
    form.elements.border.value = state.border;
  }

  /* Tamaños */
  $('#size-chips').innerHTML = SIZES.map((s) => `
    <label class="size-chip"><input type="radio" name="size" value="${s.id}" ${s.id === state.size ? 'checked' : ''}>
      <strong>${s.polaroid ? '9×13 P' : s.name}</strong><span>${fmt(s.price)}</span></label>`).join('');

  /* Fotos: miniaturas livianas para poder guardarlas en localStorage */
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

  async function addFiles(files) {
    const imgs = [...files].filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) { toast('Elegí archivos de imagen (JPG, PNG o HEIC).', 'error'); return; }
    const room = 60 - state.photos.length;
    if (room <= 0) { toast('En esta demo se pueden subir hasta 60 fotos por pedido.', 'error'); return; }
    for (const f of imgs.slice(0, room)) {
      const t = await makeThumb(f);
      if (t) state.photos.push({ id: 'p' + seq++, name: f.name, src: t.src, land: t.land, qty: 1 });
    }
    if (imgs.length > room) toast('Se agregaron las primeras ' + room + ' fotos.', 'error');
    renderPhotos();
  }

  input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('is-over'); }));
  dz.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
  $('#use-samples').addEventListener('click', (e) => {
    e.preventDefault();
    SAMPLE_PHOTOS.forEach((src, i) => state.photos.push({ id: 'p' + seq++, name: `ejemplo-${i + 1}.jpg`, src, land: false, qty: i === 0 ? 3 : 1 }));
    renderPhotos();
  });
  $('#clear-photos').addEventListener('click', () => { state.photos = []; renderPhotos(); });

  function printClasses(p) {
    const s = sizeById(state.size);
    return [
      'photo-print',
      p.land ? 'is-landscape' : 'is-portrait',
      'paper-' + state.paper,
      s.polaroid ? 'polaroid' : 'border-' + state.border,
    ].join(' ');
  }

  function renderPhotos() {
    const s = sizeById(state.size);
    const ratio = `${s.w} / ${s.h}`;
    const ratioL = `${s.h} / ${s.w}`;
    grid.innerHTML = state.photos.map((p) => `
      <div class="photo" data-id="${p.id}">
        <div class="photo-stage">
          <div class="${printClasses(p)}" style="aspect-ratio:${p.land ? ratioL : ratio}"><img src="${esc(p.src)}" alt="${esc(p.name)}"></div>
          <button class="photo-remove" type="button" data-remove aria-label="Quitar ${esc(p.name)}"><i class="ph ph-x" aria-hidden="true"></i></button>
        </div>
        <div class="photo-foot">
          <span class="photo-name" title="${esc(p.name)}">${esc(p.name)}</span>
          <span class="stepper">
            <button type="button" data-step="-1" aria-label="Una copia menos"><i class="ph ph-minus" aria-hidden="true"></i></button>
            <input type="number" min="1" max="999" value="${p.qty}" inputmode="numeric" aria-label="Copias de ${esc(p.name)}">
            <button type="button" data-step="1" aria-label="Una copia más"><i class="ph ph-plus" aria-hidden="true"></i></button>
          </span>
        </div>
      </div>`).join('');
    const has = state.photos.length > 0;
    dz.classList.toggle('compact', has);
    $('h2', dz).textContent = has ? 'Agregar más fotos' : 'Arrastrá tus fotos o tocá para elegirlas';
    $('#bulk-row').hidden = !has;
    const n = state.photos.length;
    $('#photo-count').textContent = n ? `${n} ${n === 1 ? 'foto' : 'fotos'}` : '';
    renderSummary();
  }

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.photo');
    if (!card) return;
    const p = state.photos.find((x) => x.id === card.dataset.id);
    if (e.target.closest('[data-remove]')) {
      state.photos = state.photos.filter((x) => x !== p);
      renderPhotos();
      return;
    }
    const st = e.target.closest('[data-step]');
    if (st) {
      p.qty = Math.max(1, Math.min(999, p.qty + Number(st.dataset.step)));
      $('input', card).value = p.qty;
      renderSummary();
    }
  });
  grid.addEventListener('change', (e) => {
    if (e.target.type !== 'number') return;
    const p = state.photos.find((x) => x.id === e.target.closest('.photo').dataset.id);
    p.qty = Math.max(1, Math.min(999, parseInt(e.target.value, 10) || 1));
    e.target.value = p.qty;
    renderSummary();
  });

  /* Producto y precio */
  function renderProduct() {
    const s = sizeById(state.size);
    document.title = `Revelado ${s.name} | Imprimí tus fotos`;
    $('#p-title').textContent = 'Revelado ' + s.name;
    $('#crumb-size').textContent = s.name;
    $('#cfg-size-label').textContent = `${s.w} × ${s.h} cm`;
    $('#p-price').innerHTML = `${fmt(s.price)} <small>por copia</small>`;
    $('#p-from').textContent = s.disc ? `desde ${fmt(s.price * .8)} pidiendo 200 o más` : '';
    $('#p-badges').innerHTML = `
      <span class="badge"><i class="ph ph-clock" aria-hidden="true"></i>Listo en ${s.time}</span>
      <span class="badge"><i class="ph ph-flask" aria-hidden="true"></i>Laboratorio Kodak</span>
      ${s.disc ? '<span class="badge badge-ok"><i class="ph ph-tag" aria-hidden="true"></i>Hasta 20% menos por cantidad</span>' : ''}`;
    $('#border-block').hidden = !!s.polaroid;
    $('#ladder-block').hidden = !s.disc;

    const px = (cm, dpi) => Math.round(cm / 2.54 * dpi);
    $('#spec-list').innerHTML = [
      ['Medida', `${s.w} × ${s.h} cm`],
      ['Resolución ideal', `${px(s.w, 300)} × ${px(s.h, 300)} px`],
      ['Resolución mínima', `${px(s.w, 150)} × ${px(s.h, 150)} px`],
      ['Papel', 'Fotográfico Kodak, brillo o mate'],
      ['Terminación', s.polaroid ? 'Marco blanco estilo Polaroid' : 'Con o sin borde blanco'],
      ['Listo en', s.time + ' hábiles'],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('#other-sizes').innerHTML = SIZES.filter((x) => x.id !== s.id).slice(0, 6)
      .map((x) => `<button type="button" class="badge" data-goto="${x.id}" style="border:0;cursor:pointer">${x.name} · ${fmt(x.price)}</button>`).join('');
  }

  $('#other-sizes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-goto]');
    if (!b) return;
    form.elements.size.value = b.dataset.goto;
    form.dispatchEvent(new Event('change'));
    scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
  });

  function renderSummary() {
    const s = sizeById(state.size);
    const qty = state.photos.reduce((a, p) => a + p.qty, 0);
    const inCart = getCart().items.filter((i) => i.size === s.id && i.id !== editId).reduce((a, i) => a + itemQty(i), 0);
    const total = qty + inCart;
    const tier = s.disc ? tierFor(total) : null;
    const nxt = s.disc ? nextTier(total) : null;
    const gross = qty * s.price;
    const disc = tier ? Math.round(gross * tier.pct / 100) : 0;

    const top = TIERS[TIERS.length - 1].min;
    $('#disc-sub').textContent = `Se aplica solo según cuántas copias de ${s.name} pidas.`;
    $('#ladder').innerHTML = `<div class="dt-bar"><span class="dt-fill" style="width:${Math.min(total, top) / top * 100}%"></span></div>`
      + TIERS.map((t) => `<span class="dt-mark${total >= t.min ? ' on' : ''}" style="left:${t.min / top * 100}%"><b>${t.pct}%</b><i class="dt-dot"></i><small>${t.min}+</small></span>`).join('');
    let note = '';
    if (s.disc) {
      const llevas = `Llevás <b>${total} ${total === 1 ? 'copia' : 'copias'}</b>${inCart ? ` (${inCart} ya en tu carrito)` : ''}.`;
      if (!total) note = `Desde ${nxt.min} copias pagás ${nxt.pct}% menos.`;
      else if (nxt) note = `${llevas} Sumá ${nxt.min - total} y pagás ${nxt.pct}% menos.`;
      else note = `${llevas} <b>Tenés el descuento máximo.</b>`;
    }
    $('#ladder-note').innerHTML = note;

    $('#buy-sum').innerHTML = qty ? `
      <div class="r"><span>${qty} ${qty === 1 ? 'copia' : 'copias'} × ${fmt(s.price)}</span><span>${fmt(gross)}</span></div>
      ${disc ? `<div class="r saving"><span>Descuento ${tier.pct}%</span><span>- ${fmt(disc)}</span></div>` : ''}
      <div class="r total"><span>Total</span><span>${fmt(gross - disc)}</span></div>`
      : '<p class="muted">Subí al menos una foto para ver el precio.</p>';
    $('#add-btn').disabled = qty === 0;
  }

  form.addEventListener('change', (e) => {
    if (e.target && e.target.type === 'number') return;
    state.size = form.elements.size.value;
    state.paper = form.elements.paper.value;
    state.border = form.elements.border.value;
    if (!editing) history.replaceState(null, '', '?t=' + state.size);
    renderProduct();
    renderPhotos();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.photos.length) return;
    const c = getCart();
    const item = {
      id: editing ? editing.id : 'it' + Date.now(),
      size: state.size, paper: state.paper, border: sizeById(state.size).polaroid ? 'con' : state.border,
      photos: state.photos.map(({ name, src, land, qty }) => ({ name, src, land, qty })),
    };
    if (editing) c.items = c.items.map((i) => (i.id === editing.id ? item : i));
    else c.items.push(item);
    if (!saveCart(c)) return;
    updateCartBadge(true);
    if (editing) { location.href = 'carrito.html'; return; }
    const n = itemQty(item);
    toast(`Agregaste ${n} ${n === 1 ? 'copia' : 'copias'} ${sizeById(item.size).name} al carrito.`);
    state.photos = [];
    renderPhotos();
    $('#go-cart').hidden = false;
    $('#go-cart').classList.replace('btn-ghost', 'btn-dark');
  });

  renderProduct();
  renderPhotos();
  if (getCart().items.length) $('#go-cart').hidden = false;
};
