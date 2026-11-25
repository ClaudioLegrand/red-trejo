import { useState } from 'react';
import { fondoProfesionalPorId } from '../../utils/visualProfesional';

export default function PortadaClasificado({
  imagen,
  titulo,
  categoria,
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
          <span className="rounded-full border border-white/30 bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
            {categoria || 'Sin foto'}
          </span>
        </div>
      )}
    </div>
  );
}
