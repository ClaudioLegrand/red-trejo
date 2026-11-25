import { useEffect, useRef, useState } from 'react';
import { Phone, X } from 'lucide-react';

export function Hoja({ titulo, onCerrar, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center" onClick={onCerrar}>
      <section role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}
               onClick={(e) => e.stopPropagation()}
               className="max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 pb-8 outline-none sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">{titulo}</h2>
          <button onClick={onCerrar} aria-label="Cerrar"
                  className="grid h-11 w-11 place-items-center rounded-full text-slate-800 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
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
  return (
    <>
      <div role="tablist" className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 text-sm font-semibold">
        {[['entrada', 'Llegan al pueblo'], ['salida', 'Salen del pueblo']].map(([id, texto]) => (
          <button key={id} role="tab" aria-selected={sentido === id} onClick={() => setSentido(id)}
                  className={`rounded-lg py-2.5 ${sentido === id ? 'bg-slate-900 text-white' : 'text-slate-700'}`}>
            {texto}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
        {(colectivos[sentido] ?? []).map((f) => (
          <li key={JSON.stringify([sentido, f.hora, f.origen, f.destino])} className="flex items-baseline justify-between px-4 py-3">
            <span className="text-2xl font-bold tabular-nums text-slate-900">{f.hora}</span>
            <span className="text-sm text-slate-600">{sentido === 'entrada' ? `desde ${f.origen}` : `hacia ${f.destino}`}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-600">Horarios de lunes a viernes. Sábados y feriados pueden variar.</p>
    </>
  );
}

export function SosContenido({ emergencias }) {
  return (
    <ul className="space-y-2">
      {emergencias.map((e) => (
        <li key={JSON.stringify([e.nombre, e.telefono])}>
          <a href={`tel:${e.telefono}`}
             className="flex items-center justify-between rounded-xl border border-red-200 bg-white px-4 py-4 active:bg-red-50">
            <span className="font-semibold text-slate-900">{e.nombre}</span>
            <span className="flex items-center gap-2 text-lg font-bold text-red-700">
              <Phone size={18} aria-hidden /> {e.telefono.replace('+54352', '')}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

