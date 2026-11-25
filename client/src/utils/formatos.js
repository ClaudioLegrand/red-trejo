export function linkWhatsApp(numero = '', mensaje = '') {
  let d = String(numero).replace(/\D/g, '');
  if (d.startsWith('549')) d = d.slice(3);
  else if (d.startsWith('54')) d = d.slice(2);
  d = d.replace(/^0+/, '');
  if (d.length < 10) return null;
  return `https://wa.me/549${d}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;
}

export function formatearPrecio(precio) {
  if (precio === null || precio === undefined || precio === '' || !Number.isFinite(Number(precio))) return 'Consultar';
  if (Number(precio) === 0) return 'Gratis';
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(precio));
}
