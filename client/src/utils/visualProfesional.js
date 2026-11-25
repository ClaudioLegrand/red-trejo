const fondosProfesional = [
  'bg-gradient-to-br from-indigo-600 via-blue-700 to-cyan-800',
  'bg-gradient-to-br from-emerald-600 via-teal-700 to-cyan-800',
  'bg-gradient-to-br from-orange-600 via-rose-700 to-amber-800',
  'bg-gradient-to-br from-pink-600 via-fuchsia-700 to-rose-800',
  'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-800',
  'bg-gradient-to-br from-cyan-700 via-sky-800 to-slate-800',
  'bg-gradient-to-br from-amber-600 via-yellow-700 to-orange-800',
  'bg-gradient-to-br from-slate-600 via-slate-700 to-blue-900',
];

const conectores = new Set(['y', 'e', 'de', 'del', 'la', 'las', 'el', 'los']);

export function inicialesProfesional(nombre = '') {
  const palabras = String(nombre).trim().split(/\s+/).filter(Boolean);
  const significativas = palabras.filter((palabra) => !conectores.has(palabra.toLocaleLowerCase('es')));
  return (significativas.length ? significativas : palabras)
    .slice(0, 2)
    .map((palabra) => palabra[0].toLocaleUpperCase('es'))
    .join('') || 'RT';
}

export function fondoProfesionalPorId(identificador) {
  const texto = String(identificador ?? 'red-trejo');
  let hash = 0;
  for (let indice = 0; indice < texto.length; indice += 1) {
    hash = (hash * 31 + texto.charCodeAt(indice)) % fondosProfesional.length;
  }
  return fondosProfesional[hash];
}
