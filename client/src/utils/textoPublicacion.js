const MARCADOR_RUBRO = ' [Rubro: ';
const MAX_TITULO = 120;

export function separarRubroDelTitulo(valor) {
  const titulo = String(valor ?? '').trim();
  const inicio = titulo.lastIndexOf(MARCADOR_RUBRO);
  if (inicio < 0 || !titulo.endsWith(']')) return { titulo, rubro: '' };

  const rubro = titulo.slice(inicio + MARCADOR_RUBRO.length, -1).trim();
  if (!rubro) return { titulo, rubro: '' };
  return { titulo: titulo.slice(0, inicio).trimEnd(), rubro };
}

export function longitudMaximaTitulo(rubro, maximoFormulario) {
  const nombreRubro = String(rubro ?? '').trim();
  if (!nombreRubro) return maximoFormulario;
  const sufijo = `${MARCADOR_RUBRO}${nombreRubro}]`;
  return Math.max(0, Math.min(maximoFormulario, MAX_TITULO - sufijo.length));
}

export function guardarTituloConRubro(valor, rubro) {
  const titulo = separarRubroDelTitulo(valor).titulo;
  const nombreRubro = String(rubro ?? '').trim();
  if (!nombreRubro) return titulo;

  const sufijo = `${MARCADOR_RUBRO}${nombreRubro}]`;
  if (titulo.length > longitudMaximaTitulo(nombreRubro, MAX_TITULO)) return titulo;
  return `${titulo}${sufijo}`;
}
