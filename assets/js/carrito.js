window.PAGES.carrito = function () {
  renderSteps(0);
  const root = $('#cart-root');

  function prodCard(l) {
    const it = l.item;
    const opts = Object.values(it.opts || {});
    const photos = it.photos || [];
    const thumb = photos.length
      ? photos.slice(0, 3).map((p) => `<span class="tp"><img src="${esc(p.src)}" alt=""></span>`).join('')
      : `<span class="tp tp-prod"><img src="${esc(it.img)}" alt=""></span>`;
    return `
      <article class="cart-item">
        <div class="ci-top">
          <div class="ci-thumb" aria-hidden="true">${thumb}</div>
          <div>
            <div class="ci-title">
              <div>
                <h3><a href="producto.html?p=${esc(it.slug)}">${esc(it.name)}</a></h3>
                <div class="ci-tags">
                  ${opts.map((o) => `<span class="badge">${esc(o)}</span>`).join('')}
                  ${photos.length ? `<span class="badge">${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'}</span>` : ''}
                </div>
              </div>
              <div class="ci-total"><b>${fmt(l.total)}</b></div>
            </div>
          </div>
        </div>
        <dl class="ci-detail">
          <div><dt>Cantidad</dt><dd>${l.qty}</dd></div>
          <div><dt>Precio por unidad</dt><dd>${fmt(it.unit)}</dd></div>
        </dl>
        <div class="ci-actions">
          <span class="ci-hint"></span>
          <span class="ci-btns">
            <a class="icon-btn" href="producto.html?p=${esc(it.slug)}&amp;edit=${it.id}"><i class="ph ph-pencil-simple" aria-hidden="true"></i>Editar</a>
            <button class="icon-btn danger" type="button" data-remove="${it.id}"><i class="ph ph-trash" aria-hidden="true"></i>Quitar</button>
          </span>
        </div>
      </article>`;
  }

  function itemCard(l) {
    if (l.prod) return prodCard(l);
    const it = l.item;
    const s = l.size;
    const thumbs = it.photos.slice(0, 3).map((p) => `<span class="tp"><img src="${esc(p.src)}" alt=""></span>`).join('');
    const nxt = s.disc ? nextTier(l.sizeQty) : null;
    return `
      <article class="cart-item">
        <div class="ci-top">
          <div class="ci-thumb" aria-hidden="true">${thumbs}</div>
          <div>
            <div class="ci-title">
              <div>
                <h3>Revelado ${s.name}</h3>
                <div class="ci-tags">
                  <span class="badge">${PAPERS[it.paper]}</span>
                  <span class="badge">${s.polaroid ? 'Marco Polaroid' : BORDERS[it.border]}</span>
                  <span class="badge">${it.photos.length} ${it.photos.length === 1 ? 'foto' : 'fotos'}</span>
                </div>
              </div>
              <div class="ci-total">${l.disc ? `<s>${fmt(l.gross)}</s>` : ''}<b>${fmt(l.total)}</b></div>
            </div>
          </div>
        </div>
        <dl class="ci-detail">
          <div><dt>Copias</dt><dd>${l.qty}</dd></div>
          <div><dt>Precio por copia</dt><dd>${fmt(s.price)}</dd></div>
          <div><dt>Descuento</dt><dd class="${l.tier ? 'ok' : ''}">${l.tier ? `${l.tier.pct}% (- ${fmt(l.disc)})` : s.disc ? 'Todavía no' : 'No aplica'}</dd></div>
          <div><dt>Listo en</dt><dd>${s.time}</dd></div>
        </dl>
        <div class="ci-actions">
          <span class="ci-hint">${nxt ? `Con <b>${nxt.min - l.sizeQty} copias ${s.name}</b> más pasás a ${nxt.pct}% OFF.` : l.tier ? `Tenés el descuento máximo en ${s.name}.` : 'Precio fijo para este tamaño.'}</span>
          <span class="ci-btns">
            <a class="icon-btn" href="revelar.html?edit=${it.id}"><i class="ph ph-pencil-simple" aria-hidden="true"></i>Editar</a>
            <button class="icon-btn danger" type="button" data-remove="${it.id}"><i class="ph ph-trash" aria-hidden="true"></i>Quitar</button>
          </span>
        </div>
      </article>`;
  }

  function minBlock(o) {
    if (!o.minAdj) {
      return `<div class="min-ok"><i class="ph ph-check-circle" aria-hidden="true"></i>Superaste la compra mínima de ${fmt(MIN_ORDER)}.</div>`;
    }
    const pct = Math.min(100, Math.round(o.products / MIN_ORDER * 100));
    return `
      <div class="min-alert" role="status">
        <div class="ma-head">
          <i class="ph ph-warning-circle" aria-hidden="true"></i>
          <div>
            <strong>La compra mínima es de ${fmt(MIN_ORDER)}</strong>
            <p>Tus productos suman ${fmt(o.products)}. Si no agregás más fotos, se cobra igual ${fmt(MIN_ORDER)}: te faltan ${fmt(o.minAdj)} para aprovecharlos.</p>
          </div>
        </div>
        <div class="min-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <div><a class="btn btn-dark btn-sm" href="revelar.html"><i class="ph ph-plus" aria-hidden="true"></i>Agregar más fotos</a></div>
      </div>`;
  }

  function couponBlock(c, o, error = '', value = '') {
    if (o.coupon) {
      return `<div class="coupon-on"><span><i class="ph ph-ticket" aria-hidden="true"></i>${esc(o.coupon.code)}: ${esc(o.coupon.label)}</span><button class="link-btn" type="button" data-coupon-remove style="color:inherit">Quitar</button></div>`;
    }
    return `
      <form class="field" id="coupon-form" novalidate>
        <label for="coupon">Código de descuento</label>
        <div class="coupon-row">
          <input class="input" id="coupon" name="coupon" autocomplete="off" placeholder="Ej: BIENVENIDA10" value="${esc(value)}" ${error ? 'aria-invalid="true"' : ''} aria-describedby="coupon-help coupon-err">
          <button class="btn btn-ghost" type="submit">Aplicar</button>
        </div>
        <span class="field-error" id="coupon-err" ${error ? '' : 'hidden'}>${esc(error)}</span>
        <span class="field-help" id="coupon-help">Para probar la demo usá BIENVENIDA10 o VERANO15.</span>
      </form>`;
  }

  function optCard(s, c) {
    const price = shipPrice(s, c);
    return `
          <label class="opt-card">
            <input type="radio" name="shipping" value="${s.id}" ${c.shipping === s.id ? 'checked' : ''}>
            <span class="radio" aria-hidden="true"></span>
            <i class="ph ph-${s.icon} opt-icon" aria-hidden="true"></i>
            <span class="opt-body"><strong>${s.name}</strong><span>${s.detail}${s.quote ? ' Cotizado para tu código postal.' : ''}</span></span>
            <span class="opt-price">${price ? fmt(price) : 'Gratis'}</span>
          </label>
          ${s.urgentOk && c.shipping === s.id ? `
          <label class="check opt-sub">
            <input type="checkbox" name="urgent" ${c.urgent ? 'checked' : ''}>
            <span><strong>Retiro urgente en ${URGENT_TIME}</strong> <span class="muted">(+ ${fmt(URGENT_PRICE)})</span></span>
          </label>` : ''}`;
  }

  function shippingBlock(c, cpError = '') {
    const opts = shippingFor(c.cp);
    const pick = opts.filter((s) => s.pickup);
    const send = opts.filter((s) => !s.pickup);
    return `
      <fieldset class="opt-group" style="border:0;padding:0;margin:0">
        <legend class="ship-legend">Retirás sin cargo</legend>
        ${pick.map((s) => optCard(s, c)).join('')}
      </fieldset>
      <div class="ship-send">
        <h3 class="ship-legend">Te lo enviamos</h3>
        <form class="field" id="cp-form" novalidate>
          <label for="cp">Código postal</label>
          <div class="coupon-row">
            <input class="input" id="cp" name="cp" inputmode="numeric" autocomplete="postal-code" placeholder="Ej: 1425" value="${esc(c.cp)}" ${cpError ? 'aria-invalid="true"' : ''} aria-describedby="cp-help cp-err">
            <button class="btn btn-ghost" type="submit">${c.cp ? 'Cambiar' : 'Ver envíos'}</button>
          </div>
          <span class="field-error" id="cp-err" ${cpError ? '' : 'hidden'}>${esc(cpError)}</span>
          <span class="field-help" id="cp-help">${c.cp ? `Zona: <b>${AREA_NAMES[cpArea(c.cp)]}</b>.` : 'Con tu código postal te mostramos los envíos y su precio.'}</span>
        </form>
        ${send.length ? `
        <fieldset class="opt-group" style="border:0;padding:0;margin:0">
          <legend class="sr-only">Envío a domicilio o a sucursal</legend>
          ${send.map((s) => optCard(s, c)).join('')}
        </fieldset>` : ''}
      </div>`;
  }

  function render(couponError = '', couponValue = '', cpError = '') {
    const c = getCart();
    document.body.classList.remove('has-paybar');
    if (!c.items.length) {
      root.innerHTML = `
        <div class="empty" style="margin:20px 0 88px">
          <div class="print" aria-hidden="true"><i class="ph ph-image"></i></div>
          <h2>Tu carrito está vacío</h2>
          <p>Subí tus fotos, elegí el tamaño y acá vas a ver el detalle y el precio final.</p>
          <a class="btn btn-primary" href="revelar.html"><i class="ph ph-upload-simple" aria-hidden="true"></i>Subir fotos</a>
        </div>`;
      return;
    }
    const o = priceOrder(c);
    root.innerHTML = `
      <div class="co-grid">
        <div>
          <section class="co-section" aria-label="Compra mínima">${minBlock(o)}</section>
          <section class="co-section" aria-labelledby="h-items">
            <h2 id="h-items">Productos <span class="muted" style="font-weight:600;font-size:1rem">${cartCountLabel(c)}</span></h2>
            <div>${o.lines.map(itemCard).join('')}</div>
            <div><a class="btn btn-ghost btn-sm" href="revelar.html"><i class="ph ph-plus" aria-hidden="true"></i>Agregar otro tamaño</a></div>
          </section>
          <section class="co-section" aria-labelledby="h-ship" id="envio">
            <h2 id="h-ship"><i class="ph ph-truck" aria-hidden="true"></i>¿Cómo lo recibís?</h2>
            ${shippingBlock(c, cpError)}
          </section>
          <section class="co-section" aria-labelledby="h-coupon">
            <h2 id="h-coupon"><i class="ph ph-ticket" aria-hidden="true"></i>Cupón de descuento</h2>
            ${couponBlock(c, o, couponError, couponValue)}
          </section>
        </div>
        <aside class="co-side">
          <div class="summary">
            <h2>Resumen</h2>
            ${totalsHTML(o)}
            ${o.minAdj ? `<p class="sum-note" style="color:var(--text)"><i class="ph ph-asterisk" aria-hidden="true"></i> Diferencia para llegar a la compra mínima de ${fmt(MIN_ORDER)}.</p>` : ''}
            ${c.shipping
              ? '<a class="btn btn-primary btn-block" href="datos.html">Continuar con tus datos</a>'
              : '<button class="btn btn-primary btn-block" type="button" data-need-ship>Continuar con tus datos</button><p class="field-help" style="text-align:center">Elegí cómo recibir tu pedido para continuar.</p>'}
            <a class="link-btn" href="revelar.html" style="justify-self:center">Seguir comprando</a>
          </div>
          <div class="side-trust" style="margin-top:16px;padding:0 4px">
            <div><i class="ph ph-shield-check" aria-hidden="true"></i>Ajustamos cada foto en luz, color y encuadre.</div>
            <div><i class="i-wa" aria-hidden="true"></i>¿Dudas? WhatsApp 11 3356-3406</div>
          </div>
        </aside>
      </div>
      <div class="paybar">
        <div><small>Total</small><b>${fmt(o.total)}</b></div>
        ${c.shipping ? '<a class="btn btn-primary" href="datos.html">Continuar</a>' : '<button class="btn btn-primary" type="button" data-need-ship>Elegir envío</button>'}
      </div>`;
    document.body.classList.add('has-paybar');
  }

  root.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-remove]');
    if (rm) {
      const c = getCart();
      c.items = c.items.filter((i) => i.id !== rm.dataset.remove);
      saveCart(c);
      toast('Quitaste el producto del carrito.', 'info');
      render();
      return;
    }
    if (e.target.closest('[data-coupon-remove]')) {
      const c = getCart(); c.coupon = null; saveCart(c); render();
      return;
    }
    if (e.target.closest('[data-need-ship]')) {
      $('#envio').scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
      toast('Elegí una forma de entrega.', 'error');
    }
  });

  root.addEventListener('submit', (e) => {
    if (e.target.id === 'cp-form') {
      e.preventDefault();
      const raw = e.target.elements.cp.value.trim();
      const cp = cpDigits(raw);
      if (!cp || +cp < 1000) { render('', '', raw ? 'Revisá el código postal: son 4 números, como 1425.' : 'Escribí tu código postal.'); $('#cp').value = raw; $('#cp').focus(); return; }
      const c = getCart();
      c.cp = cp;
      saveCart(c);
      const y = scrollY;
      render();
      scrollTo(0, y);
      const first = $('#envio .ship-send input[name="shipping"]');
      if (first) first.focus({ preventScroll: true });
      return;
    }
    if (e.target.id !== 'coupon-form') return;
    e.preventDefault();
    const code = e.target.elements.coupon.value.trim().toUpperCase();
    if (!code) { render('Escribí un código.', ''); $('#coupon').focus(); return; }
    if (!COUPONS[code]) { render('Ese cupón no existe o ya venció.', code); $('#coupon').focus(); return; }
    const c = getCart(); c.coupon = code; saveCart(c);
    toast(`Aplicaste el cupón ${code}.`);
    render();
  });

  root.addEventListener('change', (e) => {
    const c = getCart();
    if (e.target.name === 'shipping') { c.shipping = e.target.value; if (!SHIPPING.find((x) => x.id === c.shipping).urgentOk) c.urgent = false; }
    else if (e.target.name === 'urgent') c.urgent = e.target.checked;
    else return;
    saveCart(c);
    const y = scrollY;
    const sel = e.target.name === 'shipping' ? `input[name="shipping"][value="${e.target.value}"]` : 'input[name="urgent"]';
    render();
    scrollTo(0, y);
    const f = $(sel, root);
    if (f) f.focus({ preventScroll: true });
  });

  render();
};
