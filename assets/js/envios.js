/* Envíos y retiro: costos y puntos de retiro salen de SHIPPING (app.js), así no se desactualizan. */
window.PAGES.envios = function () {
  $('#env-zones').innerHTML = SHIPPING.filter((s) => !s.pickup).map((s) => `
    <li>
      <i class="ph ph-${s.icon}" aria-hidden="true"></i>
      <span class="ez-name"><strong>${s.zone}</strong><small>${s.carrier}</small></span>
      <span class="ez-price">${s.quote ? '<small>según código postal</small>' : fmt(s.price)}</span>
    </li>`).join('');
  $('#env-urgent-price').textContent = fmt(URGENT_PRICE);
  $('#env-places').innerHTML = SHIPPING.filter((s) => s.pickup).map((s, i) => `
    <article class="env-place reveal${i ? ' d1' : ''}">
      <span class="tile-icon"><i class="ph ph-${s.icon}" aria-hidden="true"></i></span>
      <h3>${s.place}</h3>
      <p class="ep-address">${s.address}</p>
      <p class="ep-hours"><i class="ph ph-clock" aria-hidden="true"></i>${s.hours}</p>
      <a class="btn btn-ghost btn-sm" href="${s.maps}" target="_blank" rel="noopener"><i class="i-pin" aria-hidden="true"></i>Cómo llegar</a>
    </article>`).join('');
  initReveal();
};
