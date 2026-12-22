/* Ayuda: datos de envío y precios desde app.js, selector de celular y buscador de preguntas. */
window.PAGES.ayuda = function () {
  // Precios y puntos de retiro: salen de los mismos datos que el carrito.
  const ship = Object.fromEntries(SHIPPING.map((s) => [s.id, s]));
  $$('[data-ship]').forEach((el) => { el.textContent = fmt(ship[el.dataset.ship].price); });
  $$('[data-urgent]').forEach((el) => { el.textContent = fmt(URGENT_PRICE); });
  $$('[data-min]').forEach((el) => { el.textContent = fmt(MIN_ORDER); });
  const pickups = SHIPPING.filter((s) => s.pickup)
    .map((s) => `${s.address.replace(', CABA', '')}, en ${s.place === 'Centro' ? 'el Centro' : s.place}, de ${s.hours.toLowerCase()}`);
  $$('[data-pickups]').forEach((el) => { el.textContent = pickups.join(', o en '); });

  // iPhone o Android: muestra los pasos que corresponden.
  $$('input[name="os"]').forEach((r) => r.addEventListener('change', () => {
    $$('.wa-steps').forEach((ol) => { ol.hidden = ol.dataset.os !== r.value; });
  }));

  // Buscador y temas.
  const list = $('#help-list');
  const items = $$('details', list);
  const input = $('#help-q');
  const count = $('#help-count');
  const empty = $('#help-empty');
  let topic = '';
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  items.forEach((d) => { d.dataset.text = norm(d.textContent); });

  function apply() {
    const raw = input.value.trim();
    const words = norm(raw).split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach((d) => {
      const ok = (!topic || d.dataset.topic === topic) && words.every((w) => d.dataset.text.includes(w));
      d.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
    list.hidden = shown === 0;
    $('#help-empty-q').textContent = raw;
    count.textContent = !shown ? '' : words.length || topic ? (shown === 1 ? '1 pregunta' : `${shown} preguntas`) : '';
    // Si la búsqueda deja una o dos respuestas, se abren para leerlas sin otro clic.
    if (words.length) items.forEach((d) => { if (!d.hidden) d.open = shown <= 2; });
  }

  function setTopic(t) {
    topic = t;
    $$('.topic').forEach((x) => {
      const on = x.dataset.topic === t;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-pressed', on);
    });
  }

  $('#help-search').addEventListener('submit', (e) => {
    e.preventDefault();
    apply();
    $('#preguntas').scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' });
  });
  input.addEventListener('input', apply);
  $$('.topic').forEach((b) => b.addEventListener('click', () => { setTopic(b.dataset.topic); apply(); }));
  $('#help-clear').addEventListener('click', () => {
    input.value = '';
    setTopic('');
    apply();
    input.focus();
  });
};
