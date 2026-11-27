import { createElement } from 'react';
import { ArrowLeft } from 'lucide-react';
import { iconoCategoria } from '../../utils/catalogo';

export default function VistaCategorias({ grupos, conteos = {}, seleccionada = null, onElegir, onVolver,
                           unidad = { singular: 'servicio', plural: 'servicios' } }) {
  const lista = Array.isArray(grupos) ? grupos
    .filter((grupo) => grupo && typeof grupo.nombre === 'string' && Array.isArray(grupo.categorias))
    .map((grupo) => ({
      ...grupo,
      categorias: grupo.categorias.filter((categoria) => categoria
        && typeof categoria.slug === 'string' && typeof categoria.nombre === 'string'),
    })) : [];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <button type="button" onClick={onVolver} autoFocus
                className="flex w-full items-center gap-3 px-4 py-4 text-lg font-bold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <ArrowLeft size={26} aria-hidden /> Volver
        </button>
      </header>

      <main className="mx-auto max-w-md px-4 pb-10 pt-4">
        <h1 className="mb-4 text-2xl font-bold">Todas las categorías</h1>

        <div className="space-y-6">
          {lista.map((grupo) => (
            <section key={grupo.nombre} aria-labelledby={`grupo-${grupo.nombre}`}>
              <h2 id={`grupo-${grupo.nombre}`} className="mb-2 text-sm font-bold text-slate-600">{grupo.nombre}</h2>
              <ul className="grid grid-cols-3 gap-2">
                {grupo.categorias.map((c) => {
                  const activa = seleccionada === c.slug;
                  const n = Number(conteos?.[c.slug]) || 0;
                  return (
                    <li key={c.slug}>
                      <button type="button" aria-pressed={activa} onClick={() => onElegir(c.slug)}
                              className={`flex h-full w-full flex-col items-center gap-1 rounded-xl border px-1 py-3 text-center active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                                activa ? 'border-black bg-black text-white' : 'border-gray-200 bg-white text-slate-800'}`}>
                        {createElement(iconoCategoria(c.Icono ?? c.icono, c.nombre), { size: 24, 'aria-hidden': true })}
                        <span className="text-sm font-medium leading-tight">{c.nombre}</span>
                        <span className={`text-xs ${activa ? 'text-gray-300' : 'text-slate-500'}`}>
                          {n === 1 ? `1 ${unidad.singular}` : `${n} ${unidad.plural}`}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
