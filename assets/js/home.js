window.PAGES.home = function () {
  /* Comparador de tamaños a escala */
  const list = $('#size-list');
  const stage = $('#size-stage');
  const ref = $('#size-ref');
  const pr = $('#size-print');
  const info = $('#size-info');
  let current = '10x15';

  list.innerHTML = SIZES.map((s) => `
    <button class="size-opt" type="button" data-size="${s.id}" aria-pressed="${s.id === current}">
      <strong>${s.name}</strong><span>${fmt(s.price)}</span>
    </button>`).join('');

  function layout() {
    const s = sizeById(current);
    const cs = getComputedStyle(stage);
    const availH = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const availW = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 28;
    // La escala se ajusta al tamaño elegido; la copia 10×15 de referencia y la grilla de 5 cm muestran la proporción real.
    const showRef = s.id !== '10x15';
    const cm = Math.min(18, availH / Math.max(s.h, showRef ? 15 : 0), (availW - (showRef ? 28 : 0)) / (s.w + (showRef ? 10 : 0)));
    stage.style.setProperty('--cm', cm + 'px');
    ref.style.display = showRef ? '' : 'none';
    ref.style.width = 10 * cm + 'px';
    ref.style.height = 15 * cm + 'px';
    pr.style.width = s.w * cm + 'px';
    pr.style.height = s.h * cm + 'px';
    pr.style.padding = s.polaroid ? `${s.w * cm * .06}px ${s.w * cm * .06}px ${s.w * cm * .22}px` : '';
    $('#size-print-cap').textContent = s.name;
  }

  function renderInfo() {
    const s = sizeById(current);
    const best = Math.round(s.price * .8);
    info.innerHTML = `
      <div>
        <h3 class="h-sub" style="font-size:1.6rem">Revelado ${s.name}</h3>
        <p class="muted" style="margin-top:.3rem">${s.w} × ${s.h} cm${s.polaroid ? ', con marco estilo Polaroid' : ''}</p>
      </div>
      <div>
        <div class="price">${fmt(s.price)} <small>por copia</small></div>
        ${s.disc ? `<div class="price-from">desde ${fmt(best)} pidiendo 200 o más</div>` : '<div class="muted" style="font-size:.95rem">Precio fijo, sin descuento por cantidad.</div>'}
      </div>
      ${s.disc ? `<div class="tier-strip">${TIERS.map((t) => `<div><b>${fmt(s.price * (1 - t.pct / 100))}</b><span>desde ${t.min}</span></div>`).join('')}</div>` : ''}
      <ul class="size-facts">
        <li><i class="ph ph-clock" aria-hidden="true"></i>Listo en ${s.time}</li>
        <li><i class="ph ph-drop" aria-hidden="true"></i>Papel brillo o mate</li>
        <li><i class="ph ph-frame-corners" aria-hidden="true"></i>${s.polaroid ? 'Marco blanco incluido' : 'Con o sin borde blanco'}</li>
      </ul>
      <div><a class="btn btn-primary" href="revelar.html?t=${s.id}"><i class="ph ph-upload-simple" aria-hidden="true"></i>Subir fotos</a></div>`;
  }

  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-size]');
    if (!b) return;
    current = b.dataset.size;
    $$('.size-opt', list).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    layout();
    renderInfo();
  });
  addEventListener('resize', layout);
  layout();
  renderInfo();

  /* Antes / después */
  /* Antes / después: la línea va y viene sola para que se entienda sin tocar nada.
     Si la persona la arrastra, se queda donde la dejó y retoma a los 4 segundos. */
  const ba = $('#ba');
  const range = $('input', ba);
  const setPos = (v) => { ba.style.setProperty('--pos', v + '%'); range.value = v; };
  range.addEventListener('input', () => setPos(range.value));
  if (!prefersReduced()) {
    let visible = false, idleUntil = 0, phase = 0, last = 0, raf = 0;
    const PERIOD = 6000; // ida y vuelta completa, en ms
    const tick = (t) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min(t - last, 50) : 0;
      last = t;
      if (t > idleUntil) {
        phase += dt / PERIOD;
        // Seno: arranca en el centro y frena suave en los extremos (15% y 85%).
        setPos(Math.round((50 - 35 * Math.sin(phase * 2 * Math.PI)) * 10) / 10);
      }
      raf = requestAnimationFrame(tick);
    };
    const hold = () => { idleUntil = performance.now() + 4000; };
    ['pointerdown', 'input', 'keydown', 'focus'].forEach((ev) => range.addEventListener(ev, hold));
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      last = 0;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    }, { threshold: 0.3 }).observe(ba);
  }

  /* Reseñas: carrusel automático en loop infinito.
     Se duplican las tarjetas y, al llegar al final de la primera tanda, se vuelve al inicio sin salto visible. */
  const track = $('#reviews-track');
  const cards = $$('.review', track);
  const step = () => cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 16);

  if (prefersReduced() || cards.length < 2) {
    $$('[data-track]').forEach((b) => b.addEventListener('click', () => track.scrollBy({ left: Number(b.dataset.track) * step() })));
  } else {
    cards.forEach((c) => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.inert = true; track.appendChild(k); });
    track.classList.add('is-loop');
    const SPEED = 26; // px por segundo
    let pos = 0, last = 0, hover = false, touchHold = 0, tween = null, running = false;
    const period = () => track.children[cards.length].offsetLeft - cards[0].offsetLeft;

    function frame(t) {
      const dt = last ? Math.min(t - last, 64) / 1000 : 0;
      last = t;
      // Si la persona deslizó a mano, seguir desde donde dejó
      if (!tween && Math.abs(track.scrollLeft - pos) > 2) pos = track.scrollLeft;
      if (tween) {
        const k = Math.min(1, (t - tween.t0) / 650);
        pos = tween.from + (tween.to - tween.from) * (1 - Math.pow(1 - k, 3));
        if (k === 1) tween = null;
      } else if (!hover && t > touchHold) {
        pos += SPEED * dt;
      }
      const p = period();
      const shift = pos >= p ? -p : pos < 0 ? p : 0;
      if (shift) { pos += shift; if (tween) { tween.from += shift; tween.to += shift; } }
      track.scrollLeft = pos;
      if (running) requestAnimationFrame(frame);
    }
    const start = () => { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } };
    const stop = () => { running = false; };

    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(track);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    track.addEventListener('mouseenter', () => { hover = true; });
    track.addEventListener('mouseleave', () => { hover = false; });
    track.addEventListener('focusin', () => { hover = true; });
    track.addEventListener('focusout', () => { hover = false; });
    track.addEventListener('touchstart', () => { touchHold = Infinity; }, { passive: true });
    track.addEventListener('touchend', () => { touchHold = performance.now() + 2500; }, { passive: true });

    $$('[data-track]').forEach((b) => b.addEventListener('click', () => {
      const from = tween ? tween.to : pos;
      tween = { from: pos, to: from + Number(b.dataset.track) * step(), t0: performance.now() };
      start();
    }));
  }
};
