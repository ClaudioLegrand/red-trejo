import { MapPin } from 'lucide-react';
import { formatearPrecio } from '../../utils/formatos';
import PortadaClasificado from './PortadaClasificado';

export default function TarjetaClasificado({ clasificado, onAbrir }) {
  if (!clasificado || typeof clasificado !== 'object') return null;

  const {
    id, titulo = 'Sin título', precio, estado, barrio, categoria, imagen,
    fotos,
  } = clasificado;
  const portada = (Array.isArray(fotos) ? fotos.find(Boolean) : undefined) || imagen;

  return (
    <button type="button" onClick={() => onAbrir?.(clasificado)}
            className="block w-full overflow-hidden rounded-2xl border border-gray-200 bg-white text-left shadow-sm active:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
      <div className="relative">
        <PortadaClasificado key={portada || 'sin-foto'} imagen={portada} titulo={titulo}
                            categoria={categoria} identificador={id ?? titulo} />
        {estado && (
          <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800 shadow-sm">
            {estado === 'nuevo' ? 'Nuevo' : 'Usado'}
          </span>
        )}
      </div>

      <div className="space-y-0.5 p-3">
        <p className="text-xl font-bold leading-tight text-slate-900">{formatearPrecio(precio)}</p>
        <h3 className="line-clamp-2 text-sm leading-snug text-slate-800">{titulo}</h3>
        {barrio && (
          <p className="flex items-center gap-1 pt-0.5 text-xs text-slate-600">
            <MapPin size={12} aria-hidden className="shrink-0" /> <span className="truncate">{barrio}</span>
          </p>
        )}
      </div>
    </button>
  );
}

/* ───────── Vista de Detalle ───────── */
