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
                  className={`snap-center min-w-[85%] shrink-0 overflow-hidden rounded-2xl text-left shadow-md shadow-slate-900/10 transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600 sm:min-w-[300px] md:min-w-0 md:w-full md:snap-none ${
                    b.imagen
                      ? 'border border-slate-200/70 ring-1 ring-black/5 bg-white'
                      : 'flex min-h-[144px] items-center gap-4 border border-rose-200/80 bg-rose-50 p-4 active:bg-rose-100 sm:min-h-[160px]'
                  }`}>
            {b.imagen ? (
              <span className="block w-full h-36 overflow-hidden bg-slate-100 sm:h-40">
                <img src={b.imagen} alt={`Publicidad de ${b.anunciante || 'comercio local'}`}
                     className="w-full h-full object-cover object-center" />
              </span>
            ) : (
              <>
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-rose-600 text-center text-white">
                  <span className="text-xl font-bold leading-none">{b.etiqueta}
                    <span className="mt-0.5 block text-[10px] font-medium">{b.sub}</span>
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-rose-700">Auspiciante</span>
                  <span className="block truncate text-lg font-bold text-slate-900">{b.anunciante || 'Comercio local'}</span>
                  <span className="block truncate text-sm text-slate-700">{b.titulo || 'Promoción local'}</span>
                  <span className="block truncate text-xs text-slate-600">{b.detalle}</span>
                </span>
              </>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

