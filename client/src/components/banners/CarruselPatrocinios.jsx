import { useEffect, useRef } from 'react';
import { api } from '../../services/api';

export default function CarruselPatrocinios({ banners, onAbrir }) {
  const pista = useRef(null);
  const pausa = useRef(false);
  const reanudarTimer = useRef(null);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const id = setInterval(() => {
      const el = pista.current;
      if (!el || pausa.current || window.matchMedia('(min-width: 768px)').matches) return;
      const items = Array.from(el.children);
      const centro = el.scrollLeft + el.clientWidth / 2;
      let actual = 0;
      let mejor = Infinity;
      items.forEach((it, i) => {
        const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - centro);
        if (d < mejor) { mejor = d; actual = i; }
      });
      const sig = items[(actual + 1) % items.length];
      el.scrollTo({ left: Math.max(0, sig.offsetLeft + sig.offsetWidth / 2 - el.clientWidth / 2), behavior: 'smooth' });
    }, 4000);

    return () => { clearInterval(id); clearTimeout(reanudarTimer.current); };
  }, [n]);

  const pausar = () => { clearTimeout(reanudarTimer.current); pausa.current = true; };
  const reanudar = () => { reanudarTimer.current = setTimeout(() => { pausa.current = false; }, 5000); };

  if (!n) return null;

  return (
    <section aria-label="Comercios que auspician Red Trejo" className="pt-3">
      <div ref={pista} onTouchStart={pausar} onTouchEnd={reanudar} onMouseEnter={pausar} onMouseLeave={reanudar}
           className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-2 hide-scrollbar md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
        {banners.map((b) => (
          <button key={b.id} type="button"
                  onClick={() => {
                    api.registrarClicBanner(b.id).catch(() => {});
                    onAbrir(b);
                  }}
                  className="snap-center min-w-[85%] shrink-0 flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-left shadow-sm active:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 sm:min-w-[300px] md:min-w-0 md:w-full md:snap-none">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-blue-700 text-center text-white">
              <span className="text-xl font-bold leading-none">{b.etiqueta}
                <span className="mt-0.5 block text-[10px] font-medium">{b.sub}</span>
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-blue-800">Auspiciante</span>
              <span className="block truncate text-lg font-bold text-slate-900">{b.anunciante}</span>
              <span className="block truncate text-sm text-slate-700">{b.titulo}</span>
              <span className="block truncate text-xs text-slate-600">{b.detalle}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

