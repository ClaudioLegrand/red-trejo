import { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';

const INTERVALO_ROTACION_MS = 2080;
const PAUSA_INTERACCION_MS = 5000;

function TarjetaTextoBanner({ banner }) {
  return (
    <>
      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-rose-600 text-center text-white">
        <span className="text-xl font-bold leading-none">
          {banner.etiqueta}
          <span className="mt-0.5 block text-[10px] font-medium">{banner.sub}</span>
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-rose-700">Auspiciante</span>
        <span className="block truncate text-lg font-bold text-slate-900">{banner.anunciante || 'Comercio local'}</span>
        <span className="block truncate text-sm text-slate-700">{banner.titulo || 'Promoción local'}</span>
        <span className="block truncate text-xs text-slate-600">{banner.detalle}</span>
      </span>
    </>
  );
}

function ImagenBanner({ src, alt, prioritaria, banner }) {
  const [estado, setEstado] = useState('cargando');

  if (estado === 'error') {
    return (
      <span className="flex min-h-[144px] w-full items-center gap-4 bg-rose-50 p-4 sm:min-h-[160px]">
        <TarjetaTextoBanner banner={banner} />
      </span>
    );
  }

  return (
    <span className={`block aspect-[2/1] w-full overflow-hidden md:aspect-auto md:h-40 ${
      estado === 'cargando' ? 'animate-pulse bg-slate-200' : 'bg-slate-100'
    }`}>
      <img
        src={src}
        alt={alt}
        loading={prioritaria ? 'eager' : 'lazy'}
        fetchPriority={prioritaria ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setEstado('listo')}
        onError={() => setEstado('error')}
        className="block h-full w-full object-cover object-center"
      />
    </span>
  );
}

export default function CarruselPatrocinios({ banners, onAbrir }) {
  const pista = useRef(null);
  const pausa = useRef(false);
  const reanudarTimer = useRef(null);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const id = setInterval(() => {
      const el = pista.current;
      if (!el || pausa.current || document.hidden || window.matchMedia('(min-width: 768px)').matches) return;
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
    }, INTERVALO_ROTACION_MS);

    return () => { clearInterval(id); clearTimeout(reanudarTimer.current); };
  }, [n]);

  const pausar = () => { clearTimeout(reanudarTimer.current); pausa.current = true; };
  const reanudar = () => {
    reanudarTimer.current = setTimeout(() => { pausa.current = false; }, PAUSA_INTERACCION_MS);
  };

  if (!n) return null;

  return (
    <section aria-label="Comercios que auspician Red Trejo" className="pt-3">
      <div ref={pista} onTouchStart={pausar} onTouchEnd={reanudar} onMouseEnter={pausar} onMouseLeave={reanudar}
           className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-2 hide-scrollbar md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
        {banners.map((b, indice) => (
          <button key={b.id} type="button"
                  onClick={() => {
                    api.registrarClicBanner(b.id).catch(() => {});
                    onAbrir(b);
                  }}
                  className={`isolate snap-center w-[85%] max-w-[85%] shrink-0 overflow-hidden rounded-2xl text-left shadow-md shadow-slate-900/10 transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600 sm:w-[320px] sm:max-w-[320px] md:w-full md:max-w-none md:snap-none ${
                    b.imagen
                      ? 'block border border-slate-200/70 ring-1 ring-black/5 bg-white'
                      : 'flex min-h-[144px] items-center gap-4 border border-rose-200/80 bg-rose-50 p-4 active:bg-rose-100 sm:min-h-[160px]'
                  }`}>
            {b.imagen ? (
              <ImagenBanner
                key={b.imagen}
                src={b.imagen}
                alt={`Publicidad de ${b.anunciante || 'comercio local'}`}
                prioritaria={indice === 0}
                banner={b}
              />
            ) : (
              <TarjetaTextoBanner banner={b} />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}