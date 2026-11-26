const MARCADOR_GALERIA = /\n?\[GALERIA:([^\]]*)\]\s*$/;
const MAX_IMAGENES_ADICIONALES = 5;

function urlSegura(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export function extraerGaleriaPublicidad(descripcion) {
  const texto = String(descripcion ?? '');
  const coincidencia = texto.match(MARCADOR_GALERIA);
  if (!coincidencia) return { descripcion: texto, galeria: [] };

  const galeria = coincidencia[1].split('|')
    .map((url) => urlSegura(url.trim()))
    .filter(Boolean)
    .slice(0, MAX_IMAGENES_ADICIONALES);
  return {
    descripcion: texto.slice(0, coincidencia.index).trimEnd(),
    galeria,
  };
}

export function guardarDescripcionConGaleria(descripcion, galeria) {
  const limpia = extraerGaleriaPublicidad(descripcion).descripcion.trimEnd();
  const imagenes = [...new Set((Array.isArray(galeria) ? galeria : [])
    .map((url) => urlSegura(String(url ?? '').trim()))
    .filter(Boolean))]
    .slice(0, MAX_IMAGENES_ADICIONALES);

  return imagenes.length
    ? `${limpia}\n[GALERIA:${imagenes.join('|')}]`
    : limpia;
}

export const MAX_GALERIA_PUBLICIDAD = MAX_IMAGENES_ADICIONALES;
