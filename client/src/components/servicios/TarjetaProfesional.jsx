import { BadgeCheck, MessageCircle, Phone } from 'lucide-react';
import { linkWhatsApp } from '../../utils/formatos';
import Estrellas from './Estrellas';

const fotosDe = (p) => (Array.isArray(p?.fotos) ? p.fotos.filter(Boolean).slice(0, 3) : []);
const mensajeWa = (nombre) => `Hola ${nombre}, te encontré en Red Trejo y quería consultarte.`;

/* ───────── Tarjetas de Profesionales ───────── */
function TarjetaGratis({ profesional, onAbrir }) {
  const { nombre = 'Sin nombre', categoria = '' } = profesional;
  return (
    <button type="button" onClick={() => onAbrir?.(profesional)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
      <span className="min-w-0 flex-1 truncate">
        <span className="font-semibold text-slate-900">{nombre}</span>
        <span className="text-sm text-slate-600"> · {categoria}</span>
      </span>
      <Phone size={18} aria-hidden className="shrink-0 text-slate-800" />
    </button>
  );
}

function TarjetaPremium({ profesional, onAbrir }) {
  const { nombre = 'Sin nombre', categoria = '', telefono = '', whatsapp, verificado, promedio = 0, totalVotos = 0 } = profesional;
  const miniatura = fotosDe(profesional)[0];
  const linkWa = linkWhatsApp(whatsapp || telefono, mensajeWa(nombre));

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-amber-400 bg-white shadow-sm">
      <button type="button" onClick={() => onAbrir?.(profesional)}
              className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
        {miniatura && <img src={miniatura} alt="" loading="lazy" className="h-32 w-full object-cover" />}
        <div className="space-y-1 px-4 pb-3 pt-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold text-slate-900">{nombre}</h3>
              <p className="truncate text-sm text-slate-600">{categoria}</p>
            </div>
            {verificado && (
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
             className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 font-bold text-white active:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600">
            <MessageCircle size={20} aria-hidden /> Contactar por WhatsApp
          </a>
        </div>
      )}
    </article>
  );
}

export default function TarjetaProfesional({ profesional, onAbrir }) {
  if (!profesional || typeof profesional !== 'object') return null;
  return profesional.plan === 'premium'
    ? <TarjetaPremium profesional={profesional} onAbrir={onAbrir} />
    : <TarjetaGratis profesional={profesional} onAbrir={onAbrir} />;
}

/* ───────── Tarjeta de Clasificados ───────── */
