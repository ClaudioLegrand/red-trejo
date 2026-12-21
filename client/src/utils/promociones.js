function fechaActualCordoba() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Cordoba',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
}

export function promocionVigente(publicacion) {
  const texto = typeof publicacion?.promocion === 'string' ? publicacion.promocion.trim() : '';
  if (!texto || publicacion.promoActiva === false) return false;

  const fechaHasta = typeof publicacion.promoHasta === 'string'
    ? publicacion.promoHasta.slice(0, 10)
    : '';
  if (fechaHasta && !/^\d{4}-\d{2}-\d{2}$/.test(fechaHasta)) return false;
  return !fechaHasta || fechaHasta >= fechaActualCordoba();
}
