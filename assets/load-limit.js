'use strict';
// Keep active switches available so the visitor can always reduce demand.
function applyLoadLimit(supply, loads, notice) {
  const known = Number.isFinite(supply);
  const budget = known ? supply * .9 : 0;
  const used = loads.reduce((sum, item) => sum + (item.input.checked ? item.watts || 0 : 0), 0);
  const invalid = loads.some(item => item.input.checked && !Number.isFinite(item.watts));
  const remaining = budget - used;
  let blocked = 0;
  for (const {input, watts} of loads) {
    input.disabled = !input.checked && (!known || invalid || !Number.isFinite(watts) || watts > remaining + 1e-8);
    if (input.disabled) blocked++;
  }
  let message = '';
  if (!known || invalid) message = 'Encendido bloqueado. Revisa las potencias ingresadas.';
  else if (remaining <= 0 || blocked && loads.every(item=>item.input.checked || item.input.disabled))
    message = 'No se pueden encender más equipos. Apaga una carga o modifica la generación disponible.';
  else if (blocked) message = 'Los equipos deshabilitados superarían el margen disponible.';
  notice.hidden = !message;
  notice.textContent = message && (message + ' Reserva simulada del 10 %. Margen para encender equipos: ' + Math.max(0,Math.floor(remaining)) + ' W.');
  return {used, budget};
}
