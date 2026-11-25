import { useState } from 'react';
import { Star } from 'lucide-react';

export default function Estrellas({ promedio = 0, total = 0, onVotar, votado = false, size = 16 }) {
  const [hover, setHover] = useState(0);
  const activas = hover || Math.round(promedio);
  const texto = total > 0 ? `${Number(promedio).toFixed(1)} (${total})` : 'Sin calificaciones';
  const icono = (n) => (
    <Star key={n} size={size} className={n <= activas ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
  );

  if (!onVotar) {
    return (
      <span role="img" aria-label={`Calificación: ${texto}`} className="inline-flex items-center gap-1.5">
        <span className="flex">{[1, 2, 3, 4, 5].map(icono)}</span>
        <span className="text-sm text-slate-600">{texto}</span>
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2">
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" disabled={votado} aria-label={`Calificar con ${n} estrellas`}
                  onClick={() => onVotar(n)} onMouseEnter={() => !votado && setHover(n)}
                  className="p-1 disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            {icono(n)}
          </button>
        ))}
      </div>
      <span className="text-sm text-slate-600">{texto}</span>
      {votado && <span className="text-sm font-medium text-green-700">¡Gracias por calificar!</span>}
    </div>
  );
}
