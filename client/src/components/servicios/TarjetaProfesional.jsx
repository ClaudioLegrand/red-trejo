import { useState } from 'react';
import { BadgeCheck, BriefcaseBusiness, ChevronRight, Images, MessageCircle, Sparkles } from 'lucide-react';
import { registrarEventoMetrica } from '../../services/metricas';
import { linkWhatsApp } from '../../utils/formatos';
import { SECCIONES } from '../../utils/catalogo';
import { separarRubroDelTitulo } from '../../utils/textoPublicacion';
import { fondoProfesionalPorId, inicialesProfesional } from '../../utils/visualProfesional';
import Estrellas from './Estrellas';

const fotosDe = (profesional) => (
  Array.isArray(profesional?.fotos) ? profesional.fotos.filter(Boolean).slice(0, 6) : []
);
const mensajeWa = (nombre) => `Hola ${nombre}, te encontré en Red Trejo y quería consultarte.`;

function PortadaProfesional({ foto, nombre, identificador, verificado, abierto24, cantTrabajos }) {
  const [imagenFallida, setImagenFallida] = useState(false);
  const [cargando, setCargando] = useState(Boolean(foto));
  const degradado = fondoProfesionalPorId(identificador ?? nombre);

  return (
    <div className="relative h-40 w-full overflow-hidden bg-slate-100 sm:h-44">
      {foto && !imagenFallida ? (
        <>
          {cargando && (
            <div aria-hidden className="absolute inset-0 animate-pulse bg-slate-200/80" />
          )}
          <img
            src={foto}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setCargando(false)}
            onError={() => { setCargando(false); setImagenFallida(true); }}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        </>
      ) : (
        <div aria-hidden className={`grid h-full w-full place-items-center ${degradado}`}>
          <span className="grid h-16 w-16 place-items-center rounded-full border border-white/30 bg-white/20 text-xl font-bold text-white shadow-sm backdrop-blur-xs">
            {inicialesProfesional(nombre)}
          </span>
        </div>
      )}

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent"
      />

      {abierto24 && (
        <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
          Abierto 24hs
        </span>
      )}

      {verificado === true && (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-emerald-800 shadow-xs backdrop-blur-xs">
          <BadgeCheck size={13} aria-hidden className="text-emerald-600" /> Verificado
        </span>
      )}

      {cantTrabajos > 0 && (
        <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
          <Images size={12} aria-hidden /> +{cantTrabajos} {cantTrabajos === 1 ? 'trabajo' : 'trabajos'}
        </span>
      )}
    </div>
  );
}

function TarjetaGratis({ profesional, onAbrir }) {
  const { nombre = 'Sin nombre', categoria = '', urgencias24, promedio = 0, totalVotos = 0 } = profesional;
  const textoTitulo = separarRubroDelTitulo(nombre);
  const nombreVisible = textoTitulo.titulo || nombre;
  const categoriaVisible = textoTitulo.rubro || categoria;
  const categoriaPersonalizada = Boolean(textoTitulo.rubro) || !SECCIONES.servicios.porSlug[profesional.categoriaSlug];

  return (
    <button
      type="button"
      onClick={() => onAbrir?.(profesional)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-white p-4 text-left shadow-sm transition hover:border-slate-400 hover:shadow-md active:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-slate-900">{nombreVisible}</span>
        {categoriaVisible && (
          <span className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm text-slate-600">
            {categoriaPersonalizada && <BriefcaseBusiness size={14} aria-hidden className="shrink-0" />}
            <span className="truncate">{categoriaVisible}</span>
          </span>
        )}
        <span className="mt-2 flex flex-wrap items-center gap-2">
          {totalVotos > 0
            ? <Estrellas promedio={promedio} total={totalVotos} />
            : <span className="text-xs text-slate-400">Sin reseñas aún</span>}
          {urgencias24 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
              Abierto 24hs
            </span>
          )}
        </span>
      </span>
      <ChevronRight size={20} aria-hidden className="shrink-0 text-slate-500" />
    </button>
  );
}

function TarjetaPremium({ profesional, onAbrir }) {
  const {
    nombre = 'Sin nombre',
    categoria = '',
    telefono = '',
    whatsapp,
    verificado,
    urgencias24,
    promedio = 0,
    totalVotos = 0,
  } = profesional;
  const textoTitulo = separarRubroDelTitulo(nombre);
  const nombreVisible = textoTitulo.titulo || nombre;
  const categoriaVisible = textoTitulo.rubro || categoria;
  const categoriaPersonalizada = Boolean(textoTitulo.rubro) || !SECCIONES.servicios.porSlug[profesional.categoriaSlug];
  const fotos = fotosDe(profesional);
  const miniatura = fotos[0] || profesional.imagen;
  const cantTrabajos = Math.max(0, fotos.length - 1);
  const linkWa = linkWhatsApp(whatsapp || telefono, mensajeWa(nombreVisible));
  const claseTarjeta = verificado === true
    ? 'borde-dorado-animado__contenido'
    : 'overflow-hidden rounded-2xl border-2 border-amber-400 bg-white shadow-sm';

  const tarjeta = (
    <article className={`group ${claseTarjeta}`}>
      <button
        type="button"
        onClick={() => onAbrir?.(profesional)}
        className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <PortadaProfesional
          key={miniatura || 'sin-foto'}
          foto={miniatura}
          nombre={nombreVisible}
          identificador={profesional.id ?? nombreVisible}
          verificado={verificado}
          abierto24={Boolean(urgencias24)}
          cantTrabajos={cantTrabajos}
        />
        <div className="space-y-2.5 px-4 pb-3.5 pt-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-extrabold tracking-tight text-slate-900">{nombreVisible}</h3>
            {categoriaVisible && (
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-medium text-slate-600">
                {categoriaPersonalizada && <BriefcaseBusiness size={14} aria-hidden className="shrink-0 text-slate-400" />}
                <span className="truncate">{categoriaVisible}</span>
              </p>
            )}
          </div>

          {totalVotos > 0 ? (
            <Estrellas promedio={promedio} total={totalVotos} />
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              <Sparkles size={12} aria-hidden className="text-amber-500" /> Profesional destacado
            </span>
          )}
        </div>
      </button>

      {linkWa && (
        <div className="px-4 pb-4">
          <a
            href={linkWa}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => {
              event.stopPropagation();
              registrarEventoMetrica({
                tipo: 'whatsapp_click',
                destinoId: profesional.id,
                origen: 'tarjeta_profesional',
              });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 active:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <MessageCircle size={19} aria-hidden /> Contactar por WhatsApp
          </a>
        </div>
      )}
    </article>
  );

  return verificado === true
    ? <div className="borde-dorado-animado">{tarjeta}</div>
    : tarjeta;
}

export default function TarjetaProfesional({ profesional, onAbrir }) {
  if (!profesional || typeof profesional !== 'object') return null;
  return profesional.plan === 'premium' || profesional.verificado === true
    ? <TarjetaPremium profesional={profesional} onAbrir={onAbrir} />
    : <TarjetaGratis profesional={profesional} onAbrir={onAbrir} />;
}