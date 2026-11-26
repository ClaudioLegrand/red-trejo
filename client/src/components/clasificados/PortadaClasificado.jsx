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
  const [imagenFallida, setImagenFallida] = useState(false);
  const degradado = fondoProfesionalPorId(identificador ?? titulo);

  return (
    <div className={`relative w-full overflow-hidden ${proporciones} ${
      imagen && !imagenFallida ? 'bg-slate-100/90' : degradado
    }`}>
      {imagen && !imagenFallida ? (
        <img src={imagen} alt="" loading="lazy"
             onError={() => {
               setImagenFallida(true);
               onImagenError?.(imagen);
             }}
             className={`h-full w-full ${ajusteImagen}`} />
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
