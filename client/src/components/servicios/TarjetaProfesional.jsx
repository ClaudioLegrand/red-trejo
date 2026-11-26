import { useState } from 'react';
import { BadgeCheck, BriefcaseBusiness, ChevronRight, MessageCircle } from 'lucide-react';
import { linkWhatsApp } from '../../utils/formatos';
import { SECCIONES } from '../../utils/catalogo';
import { separarRubroDelTitulo } from '../../utils/textoPublicacion';
import { fondoProfesionalPorId, inicialesProfesional } from '../../utils/visualProfesional';
import Estrellas from './Estrellas';

const fotosDe = (profesional) => (
  Array.isArray(profesional?.fotos) ? profesional.fotos.filter(Boolean).slice(0, 3) : []
);
const mensajeWa = (nombre) => `Hola ${nombre}, te encontré en Red Trejo y quería consultarte.`;

function PortadaProfesional({ foto, nombre, identificador }) {
  const [imagenFallida, setImagenFallida] = useState(false);
  const degradado = fondoProfesionalPorId(identificador ?? nombre);

  return (
    <div className="h-36 w-full overflow-hidden bg-slate-50 sm:h-40">
      {foto && !imagenFallida ? (
        <img src={foto} alt="" loading="lazy" onError={() => setImagenFallida(true)}
             className="h-full w-full object-cover" />
      ) : (
        <div aria-hidden className={`grid h-full w-full place-items-center ${degradado}`}>
          <span className="grid h-16 w-16 place-items-center rounded-full border border-white/30 bg-white/20 text-xl font-bold text-white shadow-sm backdrop-blur-sm">
            {inicialesProfesional(nombre)}
          </span>
        </div>
      )}
    </div>
  );
}

function TarjetaGratis({ profesional, onAbrir }) {
  const { nombre = 'Sin nombre', categoria = '', promedio = 0, totalVotos = 0 } = profesional;
  const textoTitulo = separarRubroDelTitulo(nombre);
  const nombreVisible = textoTitulo.titulo || nombre;
  const categoriaVisible = textoTitulo.rubro || categoria;
  const categoriaPersonalizada = Boolean(textoTitulo.rubro) || !SECCIONES.servicios.porSlug[profesional.categoriaSlug];

  return (
    <button type="button" onClick={() => onAbrir?.(profesional)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-white p-4 text-left shadow-sm transition hover:border-slate-400 hover:shadow-md active:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-slate-900">{nombreVisible}</span>
        {categoriaVisible && (
          <span className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm text-slate-600">
            {categoriaPersonalizada && <BriefcaseBusiness size={14} aria-hidden className="shrink-0" />}
            <span className="truncate">{categoriaVisible}</span>
          </span>
        )}
        <span className="mt-2 block">
          {totalVotos > 0
            ? <Estrellas promedio={promedio} total={totalVotos} />
            : <span className="text-xs text-slate-400">Sin reseñas aún</span>}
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
    promedio = 0,
    totalVotos = 0,
  } = profesional;
  const textoTitulo = separarRubroDelTitulo(nombre);
  const nombreVisible = textoTitulo.titulo || nombre;
  const categoriaVisible = textoTitulo.rubro || categoria;
  const categoriaPersonalizada = Boolean(textoTitulo.rubro) || !SECCIONES.servicios.porSlug[profesional.categoriaSlug];
  const miniatura = fotosDe(profesional)[0] || profesional.imagen;
  const linkWa = linkWhatsApp(whatsapp || telefono, mensajeWa(nombreVisible));
  const claseTarjeta = verificado === true
    ? 'borde-dorado-animado__contenido'
    : 'overflow-hidden rounded-2xl border-2 border-amber-400 bg-white shadow-sm';

  const tarjeta = (
    <article className={claseTarjeta}>
      <button type="button" onClick={() => onAbrir?.(profesional)}
              className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
        <PortadaProfesional key={miniatura || 'sin-foto'} foto={miniatura} nombre={nombreVisible}
                            identificador={profesional.id ?? nombreVisible} />
        <div className="space-y-2 px-4 pb-4 pt-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold text-slate-900">{nombreVisible}</h3>
              <p className="flex items-center gap-1 truncate text-sm text-slate-600">
                {categoriaPersonalizada && <BriefcaseBusiness size={14} aria-hidden className="shrink-0" />}
                <span className="truncate">{categoriaVisible}</span>
              </p>
            </div>
            {verificado === true && (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                <BadgeCheck size={14} aria-hidden /> Verificado
              </span>
            )}
          </div>
          <Estrellas promedio={promedio} total={totalVotos} />
        </div>
      </button>

      {linkWa && (
        <div className="px-4 pb-4">
          <a href={linkWa} target="_blank" rel="noopener noreferrer"
             onClick={(event) => event.stopPropagation()}
             className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 font-bold text-white active:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600">
            <MessageCircle size={20} aria-hidden /> Contactar por WhatsApp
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
