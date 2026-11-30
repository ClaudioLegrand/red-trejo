import { useState } from 'react';
import { Tag } from 'lucide-react';
import { fondoProfesionalPorId } from '../../utils/visualProfesional';

export default function PortadaClasificado({
  imagen,
  titulo,
  categoria,
  categoriaPersonalizada = false,
  identificador,
  proporciones = 'aspect-square',
  ajusteImagen = 'object-cover',
  onImagenError,
}) {
  const [urlFallida, setUrlFallida] = useState(null);
  const [urlCargada, setUrlCargada] = useState(null);
  const degradado = fondoProfesionalPorId(identificador ?? titulo);
  const imagenFallida = Boolean(imagen) && urlFallida === imagen;
  const cargando = Boolean(imagen) && !imagenFallida && urlCargada !== imagen;

  return (
    <div className={`relative w-full overflow-hidden ${proporciones} ${
      imagen && !imagenFallida
        ? cargando ? 'animate-pulse bg-slate-200' : 'bg-slate-100/90'
        : degradado
    }`}>
      {imagen && !imagenFallida ? (
        <img
          src={imagen}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setUrlCargada(imagen)}
          onError={() => {
            setUrlFallida(imagen);
            onImagenError?.(imagen);
          }}
          className={`h-full w-full ${ajusteImagen}`}
        />
      ) : (
        <div aria-hidden className="grid h-full w-full place-items-center">
          <span className="flex flex-col items-center gap-2 rounded-full border border-white/30 bg-white/20 px-4 py-3 text-xs font-semibold text-white backdrop-blur-sm">
            {categoriaPersonalizada && <Tag size={22} aria-hidden />}
            {categoria || 'Sin foto'}
          </span>
        </div>
      )}
    </div>
  );
}