/* Listado de productos por categoría: orden, cantidad por página, paginación y vista grilla/lista.
   El estado vive en la URL (?orden=precio&dir=asc&mostrar=24&pag=2) para que se pueda compartir;
   la vista elegida también se recuerda entre páginas. */
/* Tarjeta de producto, compartida con la página de producto (relacionados). */
const waLink = (name) => 'https://api.whatsapp.com/send?phone=5491133563406&text=' + encodeURIComponent(`Hola, quiero consultar por ${name}.`);
const productHref = (p) => (p.size ? `revelar.html?t=${p.size}` : p.slug ? `producto.html?p=${p.slug}` : null);
function productCard(p, { heading = 'h2' } = {}) {
  const s = p.size && sizeById(p.size);
  const href = productHref(p);
  const price = p.priceTo ? `<span class="pc-from">desde</span> ${fmt(p.price)}` : fmt(p.price);
  const cta = s
    ? `<a class="btn btn-primary btn-sm" href="${href}" tabindex="-1"><i class="ph ph-upload-simple" aria-hidden="true"></i>Subir fotos</a>`
    : href
      ? `<a class="btn btn-ghost btn-sm" href="${href}" tabindex="-1">Ver producto</a>`
      : `<a class="btn btn-ghost btn-sm" href="${waLink(p.name)}" target="_blank" rel="noopener"><i class="i-wa" aria-hidden="true"></i>Consultar</a>`;
  const note = s
    ? (s.disc ? '<span class="pc-note ok">Hasta 20% menos por cantidad</span>' : `<span class="pc-note">Listo en ${s.time}</span>`)
    : (typeof PRODUCT_DETAILS !== 'undefined' && PRODUCT_DETAILS[p.slug] && PRODUCT_DETAILS[p.slug].photos ? '<span class="pc-note">Con tu foto</span>' : '');
  const name = href ? `<a class="pc-link" href="${href}">${esc(p.name)}</a>` : esc(p.name);
  return `
    <article class="pcard${href ? ' has-link' : ''}">
      <div class="pc-img"><img src="${p.img}" alt="" loading="lazy" width="300" height="300"></div>
      <div class="pc-body">
        <${heading} class="pc-name">${name}</${heading}>
        <div class="pc-price">${price}</div>
        ${note}
      </div>
      <div class="pc-cta">${cta}</div>
    </article>`;
}

window.PAGES.catalogo = function () {
  const catId = document.body.dataset.cat;
  const cat = CATALOG[catId];
  const params = new URLSearchParams(location.search);

  // Dirección natural de cada orden: lo más popular, lo más nuevo, lo más barato, de la A a la Z.
  const SORTS = {
    pop:   { param: 'popularidad', dir: 'desc', asc: 'Menos populares primero', desc: 'Más populares primero' },
    date:  { param: 'fecha',       dir: 'desc', asc: 'Más antiguos primero',    desc: 'Más nuevos primero' },
    price: { param: 'precio',      dir: 'asc',  asc: 'Menor precio primero',    desc: 'Mayor precio primero' },
    name:  { param: 'nombre',      dir: 'asc',  asc: 'De la A a la Z',          desc: 'De la Z a la A' },
  };
  const fromParam = (v) => Object.keys(SORTS).find((k) => SORTS[k].param === v);
  const state = {
    sort: fromParam(params.get('orden')) || 'pop',
    dir: null,
    per: [12, 24, 36].includes(+params.get('mostrar')) ? +params.get('mostrar') : 12,
    page: Math.max(1, parseInt(params.get('pag'), 10) || 1),
    view: params.get('vista') === 'lista' ? 'list' : params.get('vista') === 'grilla' ? 'grid' : store.get('view', 'grid'),
  };
  state.dir = ['asc', 'desc'].includes(params.get('dir')) ? params.get('dir') : SORTS[state.sort].dir;

  document.title = `${cat.name} | Imprimí tus fotos`;
  $('#crumb-cat').textContent = cat.name;
  $('#cat-title').textContent = cat.name;
  $('#cat-lead').textContent = cat.lead;
  $('#cat-tabs').innerHTML = Object.entries(CATALOG).map(([id, c]) =>
    `<a href="${id}.html" ${id === catId ? 'aria-current="page"' : ''}>${c.name}<span>${c.items.length}</span></a>`).join('');

  const sortSel = $('#sort');
  const perSel = $('#per');
  const dirBtn = $('#dir');
  const grid = $('#products');
  const pager = $('#pager');

  const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
  function sorted() {
    const k = state.sort;
    const val = (p) => (k === 'pop' ? -p.pop : k === 'date' ? -p.date : k === 'price' ? p.price : p.name);
    const list = [...cat.items].sort((a, b) => {
      const r = k === 'name' ? collator.compare(a.name, b.name) : val(a) - val(b);
      return r || a.order - b.order;
    });
    return state.dir === 'desc' ? list.reverse() : list;
  }

  function syncURL() {
    const q = new URLSearchParams();
    if (state.sort !== 'pop') q.set('orden', SORTS[state.sort].param);
    if (state.dir !== SORTS[state.sort].dir) q.set('dir', state.dir);
    if (state.per !== 12) q.set('mostrar', state.per);
    if (state.page > 1) q.set('pag', state.page);
    for (const k of ['theme', 'shot']) if (params.has(k)) q.set(k, params.get(k));
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
  }

  function render() {
    const list = sorted();
    const pages = Math.max(1, Math.ceil(list.length / state.per));
    state.page = Math.min(state.page, pages);
    const from = (state.page - 1) * state.per;
    const shown = list.slice(from, from + state.per);

    sortSel.value = state.sort;
    perSel.value = String(state.per);
    const label = SORTS[state.sort][state.dir];
    dirBtn.innerHTML = `<i class="ph ph-sort-${state.dir === 'asc' ? 'ascending' : 'descending'}" aria-hidden="true"></i>`;
    dirBtn.setAttribute('aria-label', `Invertir orden. Ahora: ${label.toLowerCase()}`);
    dirBtn.title = label;
    $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));

    grid.className = 'products is-' + state.view;
    grid.innerHTML = shown.map((p) => productCard(p)).join('');
    $('#count').textContent = list.length > state.per
      ? `${from + 1}-${from + shown.length} de ${list.length} productos`
      : `${list.length} productos`;

    if (pages > 1) {
      const nums = Array.from({ length: pages }, (_, i) => i + 1);
      pager.hidden = false;
      pager.innerHTML = `
        <button class="tb-btn" type="button" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''} aria-label="Página anterior"><i class="ph ph-caret-left" aria-hidden="true"></i></button>
        ${nums.map((n) => `<button class="tb-btn pg-num" type="button" data-page="${n}" ${n === state.page ? 'aria-current="page"' : ''} aria-label="Página ${n}">${n}</button>`).join('')}
        <button class="tb-btn" type="button" data-page="${state.page + 1}" ${state.page === pages ? 'disabled' : ''} aria-label="Página siguiente"><i class="ph ph-caret-right" aria-hidden="true"></i></button>`;
    } else {
      pager.hidden = true;
      pager.innerHTML = '';
    }
    syncURL();
  }

  sortSel.addEventListener('change', () => { state.sort = sortSel.value; state.dir = SORTS[state.sort].dir; state.page = 1; render(); });
  dirBtn.addEventListener('click', () => { state.dir = state.dir === 'asc' ? 'desc' : 'asc'; state.page = 1; render(); });
  perSel.addEventListener('change', () => { state.per = +perSel.value; state.page = 1; render(); });
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; store.set('view', state.view); render(); }));
  pager.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (!b || b.disabled) return;
    state.page = +b.dataset.page;
    render();
    $('.cat-toolbar').scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
  });

  render();
};
