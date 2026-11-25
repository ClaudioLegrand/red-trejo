import { useState } from 'react';
import { ArrowLeft, MapPin, MessageCircle } from 'lucide-react';
import { formatearPrecio, linkWhatsApp } from '../../utils/formatos';
import { inicialesProfesional } from '../../utils/visualProfesional';
import PortadaClasificado from './PortadaClasificado';

const fechaCorta = (fecha) => {
  const [anio, mes, dia] = String(fecha ?? '').slice(0, 10).split('-').map(Number);
  if (!anio) return '';
  return new Date(anio, (mes || 1) - 1, dia || 1)
    .toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function DetalleClasificado({ datos, onVolver }) {
  const [imagenActiva, setImagenActiva] = useState(0);
  const nombre = datos.titulo || 'Sin título';
  const imagenes = [...new Set([
    ...(Array.isArray(datos.fotos) ? datos.fotos : []),
    datos.imagen,
  ].filter(Boolean))];
  const categoria = datos.categoria || '';
  const vendedor = datos.vendedor || 'Un vecino';
  const fecha = fechaCorta(datos.fecha);
  const linkWa = linkWhatsApp(datos.whatsapp, `Hola, vi tu publicación "${nombre}" en Red Trejo y me interesa.`);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <button type="button" onClick={onVolver} autoFocus
                className="flex w-full items-center gap-3 px-4 py-4 text-lg font-bold text-slate-900 active:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <ArrowLeft size={26} aria-hidden /> Volver
        </button>
      </header>

      <main className="flex-1">
        <PortadaClasificado
          key={`${datos.id ?? nombre}-${imagenes[imagenActiva] || 'sin-foto'}`}
          imagen={imagenes[imagenActiva]}
          titulo={nombre}
          categoria={categoria}
          identificador={datos.id ?? nombre}
          proporciones="aspect-[16/10]"
        />

        {imagenes.length > 1 && (
          <div className="flex gap-2 overflow-x-auto px-4 py-3" aria-label="Fotos del producto">
            {imagenes.map((imagen, indice) => (
              <button key={`${imagen}-${indice}`} type="button"
                      aria-label={`Ver foto ${indice + 1} de ${imagenes.length}`}
                      aria-pressed={imagenActiva === indice}
                      onClick={() => setImagenActiva(indice)}
                      className={`h-14 w-16 shrink-0 overflow-hidden rounded-xl border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                        imagenActiva === indice ? 'border-blue-600' : 'border-slate-200'}`}>
                <img src={imagen} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="relative z-10 -mt-5 rounded-t-3xl bg-white px-4 pb-24 pt-5">
          <div>
            <p className="text-2xl font-extrabold tabular-nums text-slate-900 sm:text-3xl">
              {formatearPrecio(datos.precio)}
            </p>
            <h1 className="mt-1 text-lg font-semibold text-slate-800">{nombre}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {categoria && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {categoria}
                </span>
              )}
              {datos.estado && (
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  datos.estado === 'nuevo' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                }`}>
                  {datos.estado === 'nuevo' ? 'Nuevo' : 'Usado'}
                </span>
              )}
              {datos.barrio && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin size={14} aria-hidden /> {datos.barrio}
                </span>
              )}
            </div>
          </div>

          {datos.descripcion && (
            <section className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
              <h2 className="mb-1 text-sm font-semibold text-slate-800">Descripción</h2>
              <p className="leading-relaxed text-slate-700">{datos.descripcion}</p>
            </section>
          )}

          <section className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5">
            <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-bold text-blue-800">
              {inicialesProfesional(vendedor)}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Publicado por</p>
              <p className="truncate font-semibold text-slate-800">{vendedor}</p>
              <p className="text-xs text-slate-500">{fecha}</p>
            </div>
          </section>
        </div>
      </main>

      {linkWa && (
        <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/70 bg-white/90 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md">
          <div className="mx-auto max-w-md">
            <a href={linkWa} target="_blank" rel="noopener noreferrer"
               className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-lg font-bold text-white active:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600">
              <MessageCircle size={22} aria-hidden /> Contactar al vendedor
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}
