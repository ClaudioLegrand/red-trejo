import { MapPin, Tag } from 'lucide-react';
import { formatearPrecio } from '../../utils/formatos';
import { SECCIONES } from '../../utils/catalogo';
import { separarRubroDelTitulo } from '../../utils/textoPublicacion';
import PortadaClasificado from './PortadaClasificado';

function contarVariantes(variantesCrudas) {
  if (!Array.isArray(variantesCrudas)) return 0;
  return variantesCrudas.filter((v) => v && typeof v.etiqueta === 'string' && v.etiqueta.trim() !== '').length;
}

export default function TarjetaClasificado({ clasificado, onAbrir }) {
  if (!clasificado || typeof clasificado !== 'object') return null;

  const {
    id, titulo = 'Sin título', precio, estado, barrio, categoria, imagen,
    fotos, variantes,
  } = clasificado;
  const textoTitulo = separarRubroDelTitulo(titulo);
  const tituloVisible = textoTitulo.titulo || titulo;
  const categoriaVisible = textoTitulo.rubro || categoria;
  const portada = (Array.isArray(fotos) ? fotos.find(Boolean) : undefined) || imagen;
  const categoriaPersonalizada = Boolean(textoTitulo.rubro) || !SECCIONES.clasificados.porSlug[clasificado.categoriaSlug];
  const ubicacion = String(barrio ?? '').trim();
  const cantidadVariantes = contarVariantes(variantes);

  return (
    <button type="button" onClick={() => onAbrir?.(clasificado)}
            className="block w-full overflow-hidden rounded-2xl border border-gray-200 bg-white text-left shadow-sm active:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
      <div className="relative">
        <PortadaClasificado key={portada || 'sin-foto'} imagen={portada} titulo={tituloVisible}
                            categoria={categoriaVisible} categoriaPersonalizada={categoriaPersonalizada}
                            identificador={id ?? titulo} />
        {estado && (
          <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800 shadow-sm">
            {estado === 'nuevo' ? 'Nuevo' : 'Usado'}
          </span>
        )}
      </div>

      <div className="space-y-0.5 p-3">
        <p className="text-xl font-bold leading-tight text-slate-900">{formatearPrecio(precio)}</p>
        <h3 className="line-clamp-2 text-sm leading-snug text-slate-800">{tituloVisible}</h3>
        {cantidadVariantes > 0 && (
          <p className="pt-0.5">
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {cantidadVariantes} {cantidadVariantes === 1 ? 'opción' : 'opciones'}
            </span>
          </p>
        )}
        {categoriaVisible && (
          <p className="flex items-center gap-1 pt-0.5 text-xs text-slate-500">
            {categoriaPersonalizada && <Tag size={12} aria-hidden className="shrink-0" />}
            <span className="truncate">{categoriaVisible}</span>
          </p>
        )}
        {ubicacion && (
          <p className="flex items-center gap-1 pt-0.5 text-xs text-slate-600">
            <MapPin size={12} aria-hidden className="shrink-0" /> <span className="truncate">{ubicacion}</span>
          </p>
        )}
      </div>
    </button>
  );
}