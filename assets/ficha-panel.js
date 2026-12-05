'use strict';
const hero = document.getElementById('pv-hero');
const title = document.querySelector('h1').textContent;
const views = document.querySelectorAll('[data-view]');

for (const button of views) {
  button.addEventListener('click', () => {
    const image = button.querySelector('img');
    hero.src = image.src;
    hero.alt = title + ' · ' + image.alt;
    for (const option of views) option.setAttribute('aria-pressed', String(option === button));
  });
}

const form = document.getElementById('pv-request');
const quantity = document.getElementById('pv-count');
const total = document.getElementById('pv-total');
const price = Number(form.dataset.price);
const currency = new Intl.NumberFormat('es-MX', {style:'currency', currency:'MXN',maximumFractionDigits:0});
quantity.addEventListener('input', () => {
  total.textContent = quantity.validity.valid ? currency.format(price * quantity.valueAsNumber) + ' MXN' : '—';
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const subject = 'Cotización EcoFlow · ' + title;
  const message = ['Hola, Photon Labs.', '', 'Quisiera cotizar ' + title + ' de EcoFlow.',
    'Modelo: ' + form.dataset.sku, 'Cantidad: ' + quantity.value,
    'Subtotal de referencia: ' + currency.format(price * quantity.valueAsNumber) + ' MXN.',
    '¿Me pueden confirmar disponibilidad, garantía, envío y precio final?'].join('\n');
  document.getElementById('pv-status').textContent = 'Revisa y envía la solicitud desde tu correo. También puedes escribir a contacto@photonlabs.mx con el código ' + form.dataset.sku + '.';
  location.href = 'mailto:contacto@photonlabs.mx?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
});
