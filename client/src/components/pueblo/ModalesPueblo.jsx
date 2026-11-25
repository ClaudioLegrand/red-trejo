import { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Info, Phone, X } from 'lucide-react';

export function Hoja({ titulo, subtitulo, Icono, tono = 'azul', onCerrar, children }) {
  const ref = useRef(null);
  const estiloIcono = tono === 'rose'
    ? 'bg-rose-100 text-rose-700'
    : 'bg-blue-100 text-blue-700';

  useEffect(() => {
    ref.current?.focus();
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center md:items-center md:p-4" onClick={onCerrar}>
      <section role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}
               onClick={(e) => e.stopPropagation()}
               className="max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-slate-200/80 bg-white p-5 pb-8 shadow-2xl outline-none sm:rounded-3xl md:max-w-lg md:rounded-3xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {Icono && (
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${estiloIcono}`}>
                <Icono size={22} aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900">{titulo}</h2>
              {subtitulo && <p className="mt-0.5 text-xs leading-4 text-slate-500">{subtitulo}</p>}
            </div>
          </div>
          <button onClick={onCerrar} aria-label="Cerrar"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <X size={22} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ColectivosContenido({ colectivos }) {
  const [sentido, setSentido] = useState('entrada');
  const horarios = colectivos[sentido] ?? [];
  return (
    <>
      <div role="tablist" aria-label="Sentido del recorrido" className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 text-sm font-semibold">
        {[['entrada', 'Llegan al pueblo', ArrowDownLeft], ['salida', 'Salen del pueblo', ArrowUpRight]].map(([id, texto, Icono]) => (
          <button key={id} role="tab" aria-selected={sentido === id} onClick={() => setSentido(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 transition ${
                    sentido === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
            <Icono size={16} aria-hidden /> {texto}
          </button>
        ))}
      </div>
      <ul className="space-y-2">
        {horarios.map((f) => (
          <li key={JSON.stringify([sentido, f.hora, f.origen, f.destino])}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3 py-3">
            <span className="rounded-xl bg-white px-3 py-2 text-lg font-bold tabular-nums text-slate-900 shadow-sm">
              {f.hora}
            </span>
            <span className="min-w-0 text-right">
              <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
                {sentido === 'entrada' ? 'Desde' : 'Hacia'}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-800">
                {sentido === 'entrada' ? f.origen : f.destino}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
        <Info size={15} aria-hidden className="mt-0.5 shrink-0" />
        Horarios de lunes a viernes. Sábados y feriados pueden variar.
      </p>
    </>
  );
}

export function SosContenido({ emergencias }) {
  return (
    <ul className="space-y-2">
      {emergencias.map((e) => (
        <li key={JSON.stringify([e.nombre, e.telefono])}>
          <a href={`tel:${e.telefono}`}
             className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3 py-3 transition hover:border-rose-200 hover:bg-rose-50/60 active:scale-[0.98]">
            <span className="min-w-0">
              <span className="block truncate font-semibold text-slate-900">{e.nombre}</span>
              <span className="mt-0.5 block text-xs text-slate-500">Tocar para llamar</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200/90 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100">
              <Phone size={16} aria-hidden className="text-rose-600" /> {e.telefono.replace('+54352', '')}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

