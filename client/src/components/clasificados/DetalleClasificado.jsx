import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ChevronLeft, ChevronRight, Expand, MapPin, MessageCircle, Share2, X,
} from 'lucide-react';
import { registrarEventoMetrica } from '../../services/metricas';
import { formatearPrecio, linkWhatsApp } from '../../utils/formatos';
import { SECCIONES } from '../../utils/catalogo';
import { separarRubroDelTitulo } from '../../utils/textoPublicacion';
import { inicialesProfesional } from '../../utils/visualProfesional';
import PortadaClasificado from './PortadaClasificado';

const fotosValidasDe = (datos) => [...new Set([
  ...(Array.isArray(datos.fotos) ? datos.fotos : []),
  datos.imagen,
].filter((foto) => typeof foto === 'string' && foto.trim() !== ''))];

const fechaCorta = (fecha) => {
  const [anio, mes, dia] = String(fecha ?? '').slice(0, 10).split('-').map(Number);
  if (!anio) return '';
  return new Date(anio, (mes || 1) - 1, dia || 1)
    .toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
};

function VisorFotos({ imagenes, indiceActivo, onElegir, onDescartar, onCerrar, onAnterior, onSiguiente }) {
  const inicioToque = useRef(null);
  const imagen = imagenes[indiceActivo];

  useEffect(() => {
    const alPresionarTecla = (event) => {
      if (event.key === 'Escape') onCerrar();
      if (event.key === 'ArrowLeft' && imagenes.length > 1) onAnterior();
      if (event.key === 'ArrowRight' && imagenes.length > 1) onSiguiente();
    };
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [imagenes.length, onAnterior, onCerrar, onSiguiente]);

  const iniciarDeslizamiento = (event) => {
    inicioToque.current = event.touches[0]?.clientX ?? null;
  };
  const finalizarDeslizamiento = (event) => {
    if (inicioToque.current === null || imagenes.length < 2) return;
    const desplazamiento = (event.changedTouches[0]?.clientX ?? inicioToque.current) - inicioToque.current;
    if (Math.abs(desplazamiento) > 50) {
      if (desplazamiento < 0) onSiguiente();
      else onAnterior();
    }
    inicioToque.current = null;
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Fotos del producto"
         className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 text-white"
         onClick={onCerrar}>
      <header className="flex items-center justify-between">
        <p className="text-sm font-medium">{indiceActivo + 1} de {imagenes.length}</p>
        <button type="button" onClick={onCerrar} aria-label="Cerrar visor de fotos"
                className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
          <X size={21} aria-hidden />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center"
           onTouchStart={iniciarDeslizamiento} onTouchEnd={finalizarDeslizamiento}
           onClick={(event) => event.stopPropagation()}>
        {imagenes.length > 1 && (
          <button type="button" onClick={onAnterior} aria-label="Foto anterior"
                  className="absolute left-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
            <ChevronLeft size={25} aria-hidden />
          </button>
        )}
        {imagen && (
          <img src={imagen} alt={`Foto ${indiceActivo + 1} de ${imagenes.length}`}
               onError={() => onDescartar(imagen)}
               className="mx-auto max-h-[82vh] max-w-[95vw] select-none object-contain" />
        )}
        {imagenes.length > 1 && (
          <button type="button" onClick={onSiguiente} aria-label="Foto siguiente"
                  className="absolute right-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
            <ChevronRight size={25} aria-hidden />
          </button>
        )}
      </div>

      {imagenes.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto py-1" onClick={(event) => event.stopPropagation()}>
          {imagenes.map((src, indice) => (
            <button key={`${src}-${indice}`} type="button"
                    aria-label={`Ver foto ${indice + 1} de ${imagenes.length}`}
                    aria-pressed={indiceActivo === indice}
                    onClick={() => onElegir(src)}
                    className={`h-14 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      indiceActivo === indice ? 'border-white' : 'border-white/30 opacity-75 hover:opacity-100'}`}>
              <img src={src} alt="" onError={() => onDescartar(src)}
                   className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : <div className="h-14" />}
    </div>
  );
}

export default function DetalleClasificado({ datos, onVolver }) {
  const [imagenes, setImagenes] = useState(fotosValidasDe(datos));
  const imagenesActuales = useRef(imagenes);
  const [fotoActiva, setFotoActiva] = useState(imagenes[0] ?? null);
  const [visorAbierto, setVisorAbierto] = useState(false);
  const [avisoCompartir, setAvisoCompartir] = useState('');
  const textoTitulo = separarRubroDelTitulo(datos.titulo);
  const nombre = textoTitulo.titulo || 'Sin título';
  const categoria = textoTitulo.rubro || datos.categoria || '';
  const vendedor = datos.vendedor || 'Un vecino';
  const ubicacion = String(datos.barrio ?? '').trim();
  const fecha = fechaCorta(datos.fecha);
  const indiceActivo = Math.max(0, imagenes.indexOf(fotoActiva));
  const imagenPrincipal = imagenes[indiceActivo];
  const linkWa = linkWhatsApp(datos.whatsapp, `Hola, vi tu publicación "${nombre}" en Red Trejo y me interesa.`);
  const variantes = Array.isArray(datos.variantes)
    ? datos.variantes.filter((v) => v && typeof v.etiqueta === 'string' && v.etiqueta.trim() !== '')
    : [];

  const descartarImagen = (url) => {
    const actuales = imagenesActuales.current;
    const indice = actuales.indexOf(url);
    if (indice < 0) return;
    const siguientes = actuales.filter((foto) => foto !== url);
    imagenesActuales.current = siguientes;
    setImagenes(siguientes);
    if (fotoActiva === url) setFotoActiva(siguientes[Math.min(indice, siguientes.length - 1)] ?? null);
  };

  const seleccionarImagen = (url) => setFotoActiva(url);
  const moverImagen = (direccion) => {
    if (imagenes.length < 2) return;
    const nuevoIndice = (indiceActivo + direccion + imagenes.length) % imagenes.length;
    setFotoActiva(imagenes[nuevoIndice]);
  };

  useEffect(() => {
    if (!avisoCompartir) return undefined;
    const temporizador = window.setTimeout(() => setAvisoCompartir(''), 2200);
    return () => window.clearTimeout(temporizador);
  }, [avisoCompartir]);

  const compartir = async () => {
    if (!datos.codigoPublico) {
      setAvisoCompartir('Enlace público no disponible. Actualizá e intentá nuevamente.');
      return;
    }
    const url = `${window.location.origin}/?producto=${encodeURIComponent(datos.codigoPublico)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: nombre,
          text: datos.descripcion || `Mirá "${nombre}" en Compra / Venta de Red Trejo.`,
          url,
        });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const campo = document.createElement('textarea');
        campo.value = url;
        campo.setAttribute('readonly', '');
        campo.style.position = 'fixed';
        campo.style.opacity = '0';
        document.body.appendChild(campo);
        campo.select();
        const copiado = document.execCommand('copy');
        campo.remove();
        if (!copiado) throw new Error('No se pudo copiar el enlace');
      }
      setAvisoCompartir('Enlace del producto copiado');
    } catch (error) {
      console.error('No se pudo compartir el producto:', error);
      setAvisoCompartir('No se pudo copiar el enlace');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 md:mx-auto md:my-6 md:min-h-0 md:max-w-3xl md:overflow-hidden md:rounded-3xl md:border md:border-slate-200/80 md:shadow-sm">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 px-4">
          <button type="button" onClick={onVolver} autoFocus
                  className="flex items-center gap-3 py-4 text-lg font-bold text-slate-900 active:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <ArrowLeft size={26} aria-hidden /> Volver
          </button>
          <button type="button" onClick={compartir}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <Share2 size={17} aria-hidden /> Compartir
          </button>
        </div>
      </header>

      <main className="flex-1">
        {imagenPrincipal ? (
          <div className="relative h-72 w-full overflow-hidden bg-slate-100/90 sm:h-80">
            <button type="button" onClick={() => setVisorAbierto(true)}
                    aria-label="Ampliar foto del producto"
                    className="flex h-full w-full items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
              <PortadaClasificado
                key={`${datos.id ?? nombre}-${imagenPrincipal}`}
                imagen={imagenPrincipal}
                titulo={nombre}
                categoria={categoria}
                categoriaPersonalizada={Boolean(textoTitulo.rubro) || !SECCIONES.clasificados.porSlug[datos.categoriaSlug]}
                identificador={datos.id ?? nombre}
                proporciones="h-full"
                ajusteImagen="object-contain"
                onImagenError={descartarImagen}
              />
              {imagenes.length > 1 && (
                <span className="absolute right-3 top-3 rounded-full bg-slate-900/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  {indiceActivo + 1} / {imagenes.length}
                </span>
              )}
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-sm">
                <Expand size={13} aria-hidden /> Ampliar
              </span>
            </button>
          </div>
        ) : (
          <PortadaClasificado
            titulo={nombre}
            categoria={categoria}
            categoriaPersonalizada={Boolean(textoTitulo.rubro) || !SECCIONES.clasificados.porSlug[datos.categoriaSlug]}
            identificador={datos.id ?? nombre}
            proporciones="h-72 sm:h-80"
          />
        )}

        {imagenes.length > 1 && (
          <div className="flex gap-2.5 overflow-x-auto px-4 py-3" aria-label="Fotos del producto">
            {imagenes.map((imagen, indice) => (
              <button key={`${imagen}-${indice}`} type="button"
                      aria-label={`Ver foto ${indice + 1} de ${imagenes.length}`}
                      aria-pressed={imagen === imagenPrincipal}
                      onClick={() => seleccionarImagen(imagen)}
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-slate-100 transition ${
                        imagen === imagenPrincipal
                          ? 'border-blue-600 ring-2 ring-blue-600/20'
                          : 'border-slate-200 opacity-75 hover:opacity-100'}`}>
                <img src={imagen} alt="" onError={() => descartarImagen(imagen)}
                     className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="relative z-10 -mt-4 rounded-t-3xl bg-white px-4 pb-24 pt-5 md:pb-6">
          <div>
            <p className="text-2xl font-extrabold tabular-nums text-slate-900 sm:text-3xl">
              {formatearPrecio(datos.precio)}
            </p>
            <h1 className="mt-0.5 text-lg font-semibold text-slate-800">{nombre}</h1>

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
            </div>
            {ubicacion && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} aria-hidden /> {ubicacion}
                </span>
              </div>
            )}
          </div>

            {variantes.length > 0 && (
              <section aria-labelledby="titulo-variantes" className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
                <h2 id="titulo-variantes" className="mb-2.5 text-sm font-semibold text-slate-800">
                  Opciones disponibles
                </h2>

                <ul className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 bg-white px-3.5">
                  {variantes.map((v, idx) => (
                    <li key={`${v.etiqueta}-${idx}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="font-medium text-slate-700">{v.etiqueta}</span>
                      <span className="shrink-0 font-bold tabular-nums text-slate-900">
                        {formatearPrecio(v.precio ?? datos.precio)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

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
          {datos.cuentaGestionada === true && (
            <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
              Perfil cargado por Red Trejo para el directorio local. Si sos el titular, contactanos para vincular tu Gmail y gestionarlo.
            </p>
          )}
        </div>
      </main>

      {linkWa && (
        <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/70 bg-white/90 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:border-t md:bg-slate-50/70 md:p-5 md:pb-5 md:backdrop-blur-none">
          <div className="mx-auto max-w-md">
            <a href={linkWa} target="_blank" rel="noopener noreferrer"
               onClick={() => registrarEventoMetrica({
                 tipo: 'whatsapp_click',
                 destinoId: datos.id,
                 origen: 'detalle_clasificado',
               })}
               className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-lg font-bold text-white active:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600">
              <MessageCircle size={22} aria-hidden /> Contactar al vendedor
            </a>
          </div>
        </footer>
      )}

      {avisoCompartir && (
        <p role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {avisoCompartir}
        </p>
      )}

      {visorAbierto && imagenPrincipal && (
        <VisorFotos
          imagenes={imagenes}
          indiceActivo={indiceActivo}
          onElegir={seleccionarImagen}
          onDescartar={descartarImagen}
          onCerrar={() => setVisorAbierto(false)}
          onAnterior={() => moverImagen(-1)}
          onSiguiente={() => moverImagen(1)}
        />
      )}
    </div>
  );
}
