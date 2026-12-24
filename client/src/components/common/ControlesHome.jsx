import { createElement, useEffect } from 'react';
import { Briefcase, ChevronRight, LayoutGrid, Package, Plus, Search, Tag, User, Wrench, X } from 'lucide-react';
import { iconoCategoria } from '../../utils/catalogo';

export function Buscador({ valor, onCambio, placeholder }) {
  return (
    <div className="relative px-4 pt-3 md:mx-auto md:max-w-2xl">
      <Search size={20} aria-hidden className="pointer-events-none absolute left-7 top-1/2 mt-1.5 -translate-y-1/2 text-slate-500" />
      <input type="text" value={valor} onChange={(e) => onCambio(e.target.value)}
             aria-label={placeholder} placeholder={placeholder}
             autoComplete="off" enterKeyHint="search"
             className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-11 pr-11 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600" />
      {valor && (
        <button type="button" onClick={() => onCambio('')} aria-label="Borrar búsqueda"
                className="absolute right-5 top-1/2 mt-1.5 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-slate-600 active:bg-gray-100">
          <X size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}

export function GrillaPopulares({ populares, seleccionada, onSeleccionar, onVerTodas }) {
  const base = 'flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border px-1 py-3 text-center active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';
  const lista = Array.isArray(populares) ? populares.filter((categoria) => categoria
    && typeof categoria.slug === 'string' && typeof categoria.nombre === 'string') : [];
  const normalizar = (valor) => String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esGeneral = (categoria) => /\b(varios|otros)\b/.test(
    normalizar(`${categoria.slug} ${categoria.nombre}`)
  );
  const ordenadas = [
    ...lista.filter((categoria) => !esGeneral(categoria)),
    ...lista.filter(esGeneral),
  ];
  return (
    <nav aria-label="Categorías populares" className="px-4 pt-3">
      <ul className="grid grid-cols-4 gap-2 md:grid-cols-8 md:gap-3">
        {ordenadas.map((c) => {
          const activa = seleccionada === c.slug;
          return (
            <li key={c.slug}>
              <button type="button" aria-pressed={activa} onClick={() => onSeleccionar(c.slug)}
                      className={`${base} ${activa ? 'border-black bg-black text-white' : 'border-gray-200 bg-white text-slate-800'}`}>
                {createElement(iconoCategoria(c.Icono ?? c.icono, c.nombre), { size: 22, 'aria-hidden': true })}
                <span className="line-clamp-2 break-words px-1 text-center text-[11px] leading-tight font-medium">{c.nombre}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={onVerTodas} className={`${base} border-slate-800 bg-white text-slate-900`}>
            <LayoutGrid size={22} aria-hidden />
            <span className="text-xs font-semibold leading-tight">Ver todas</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function BarraInferior({ tabActivo, onTab, onPublicar }) {
  const boton = 'flex flex-1 flex-col items-center gap-1 whitespace-nowrap px-1 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600';
  const tab = (id, Icono, texto) => {
    const activo = tabActivo === id;
    return (
      <button type="button" onClick={() => onTab(id)} aria-current={activo ? 'page' : undefined}
              className={`${boton} ${activo ? 'text-rose-600' : 'text-slate-500 hover:text-slate-700'}`}>
        <Icono size={24} aria-hidden strokeWidth={activo ? 2.5 : 2} />
        {texto}
      </button>
    );
  };

  return (
    <nav aria-label="Navegación principal"
         className="fixed bottom-0 z-50 flex w-full justify-around border-t border-gray-200 bg-white py-3 md:hidden"
         style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      {tab('servicios', Briefcase, 'Servicios')}
      {tab('clasificados', Tag, 'Compra / Venta')}
      <button type="button" onClick={onPublicar} className={`${boton} text-rose-600`}>
        <span className="grid h-6 w-10 place-items-center rounded-full bg-rose-600 text-white shadow-sm shadow-rose-600/25 transition-colors hover:bg-rose-700">
          <Plus size={20} aria-hidden strokeWidth={3} />
        </span>
        Publicar
      </button>
      {tab('perfil', User, 'Perfil')}
    </nav>
  );
}

export function HojaPublicar({ onElegir, onCerrar }) {
  useEffect(() => {
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  const opcion = 'flex w-full items-center gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 text-left transition-all hover:border-blue-300 hover:bg-white hover:shadow-md active:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[60]" onClick={onCerrar} aria-hidden />
      <section role="dialog" aria-modal="true" aria-label="¿Qué querés publicar?"
               onClick={(event) => event.stopPropagation()}
               className="fixed bottom-0 z-[70] w-full rounded-t-2xl bg-white p-6 md:bottom-auto md:left-1/2 md:top-1/2 md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:shadow-2xl">
        <div className="mx-auto max-w-md space-y-4 md:max-w-lg" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="mx-auto h-1.5 w-10 rounded-full bg-gray-300" aria-hidden />
          <div>
            <h2 className="text-left text-2xl font-extrabold leading-tight text-slate-900">¿Qué querés publicar?</h2>
            <p className="mt-1 text-sm text-slate-600">Elegí una opción para empezar.</p>
          </div>

          <div role="group" aria-label="Tipo de publicación" className="space-y-3">
            <button type="button" onClick={() => onElegir('servicio')} autoFocus className={opcion}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-slate-900 text-white">
                <Wrench size={26} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold text-slate-900">Servicio / Comercio</span>
                <span className="block text-sm leading-relaxed text-slate-600">Ofrecé un oficio, profesión o local.</span>
              </span>
              <ChevronRight size={22} aria-hidden className="shrink-0 text-slate-400" />
            </button>

            <button type="button" onClick={() => onElegir('producto')} className={opcion}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-600 text-white">
                <Package size={26} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold text-slate-900">Compra / Venta</span>
                <span className="block text-sm leading-relaxed text-slate-600">Publicá un producto o clasificado.</span>
              </span>
              <ChevronRight size={22} aria-hidden className="shrink-0 text-slate-400" />
            </button>
          </div>

          <button type="button" onClick={onCerrar}
                  className="w-full rounded-xl py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100">
            Cancelar
          </button>
        </div>
      </section>
    </>
  );
}

/* ═════════ HOME ═════════ */
