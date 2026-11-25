import { useState } from 'react';
import { ArrowLeft, BadgeCheck, Clock, MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { linkWhatsApp, formatearPrecio } from '../../utils/formatos';
import Spinner from './Spinner';
import Estrellas from '../servicios/Estrellas';

const COLORES = ['bg-slate-700', 'bg-emerald-700', 'bg-blue-700', 'bg-amber-700', 'bg-rose-700', 'bg-indigo-700'];

const iniciales = (nombre = '') =>
  String(nombre).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

const colorDe = (clave) =>
  COLORES[[...String(clave ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORES.length];

const fechaCorta = (f) => {
  const [y, m, d] = String(f ?? '').slice(0, 10).split('-').map(Number);
  if (!y) return '';
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
};

function EstrellasFijas({ valor = 0, size = 16 }) {
  const v = Math.round(Number(valor) || 0);
  return (
    <span role="img" aria-label={`${v} de 5 estrellas`} className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= v ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
      ))}
    </span>
  );
}

function Portada({ imagenes, nombre, clave }) {
  if (imagenes.length > 0) {
    return (
      <div className="flex snap-x snap-mandatory overflow-x-auto hide-scrollbar">
        {imagenes.map((src, i) => (
          <img key={src + i} src={src} alt={`${nombre}, imagen ${i + 1} de ${imagenes.length}`}
               className="aspect-[4/3] w-full shrink-0 snap-center object-cover" />
        ))}
      </div>
    );
  }
  return (
    <div className={`flex h-40 items-center justify-center ${colorDe(clave ?? nombre)}`} aria-hidden>
      <span className="text-5xl font-bold text-white">{iniciales(nombre)}</span>
    </div>
  );
}

function ResenasVecinos({ profesionalId, comentarios, onResena, usuario, onIniciarSesion }) {
  const [escribiendo, setEscribiendo] = useState(false);
  const [puntaje, setPuntaje] = useState(0);
  const [hover, setHover] = useState(0);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  const lista = Array.isArray(comentarios) ? comentarios.filter((c) => c && typeof c === 'object') : [];

  const limpiar = () => { setPuntaje(0); setHover(0); setTexto(''); setError(''); };
  const abrir = () => { setAviso(''); setEscribiendo(true); };
  const cancelar = () => { limpiar(); setEscribiendo(false); };

  const enviar = async () => {
    if (enviando) return;
    if (puntaje < 1) { setError('Elegí una puntuación de 1 a 5 estrellas.'); return; }
    setError('');
    setEnviando(true);
    try {
      await onResena?.(profesionalId, { calificacion: puntaje, texto });
      limpiar();
      setEscribiendo(false);
      setAviso('¡Gracias! Tu reseña ya aparece en la lista.');
    } catch (err) {
      if (err?.status === 401) setError('Tu sesión venció. Volvé a iniciar sesión.');
      else if (err?.status === 403) setError('No podés calificar tu propio servicio.');
      else if (err?.status === 409) setError('Ya dejaste una reseña para este servicio.');
      else setError('No pudimos enviar tu reseña. Probá de nuevo en un rato.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="titulo-resenas">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="titulo-resenas" className="text-lg font-bold">Reseñas de Vecinos</h2>
        {!escribiendo && (
          <button type="button" onClick={usuario ? abrir : onIniciarSesion}
                  className="shrink-0 rounded-full border border-slate-800 px-4 py-2 text-center text-sm font-semibold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            {usuario ? 'Dejar una reseña' : 'Iniciá sesión para reseñar'}
          </button>
        )}
      </div>

      {escribiendo ? (
        <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-slate-600">
            Publicando como <span className="font-semibold text-slate-900">{usuario?.nombre}</span>
          </p>
          {/* De acá para abajo dejás exactamente igual las estrellas, el textarea, los botones y la lista */}

          <div>
            <p id="resena-puntaje" className="mb-1 text-sm font-semibold">Tu puntuación</p>
            <div role="radiogroup" aria-labelledby="resena-puntaje" className="flex" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={puntaje === n}
                        aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                        disabled={enviando} onClick={() => { setPuntaje(n); setError(''); }} onMouseEnter={() => !enviando && setHover(n)}
                        className="p-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                  <Star size={34} className={n <= (hover || puntaje) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="resena-texto" className="mb-1 block text-sm font-semibold">Tu comentario</label>
            <textarea id="resena-texto" rows={4} value={texto} maxLength={300} disabled={enviando} onChange={(e) => setTexto(e.target.value)}
                      placeholder="Contá cómo fue tu experiencia"
                      className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600" />
            <p className="mt-1 text-right text-xs text-slate-500">{texto.length}/300</p>
          </div>

          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

          <div className="flex gap-2">
            <button type="button" disabled={enviando} onClick={cancelar}
                    className="flex-1 rounded-xl border border-gray-300 bg-white py-3 font-semibold text-slate-800 active:bg-gray-100 disabled:opacity-60">
              Cancelar
            </button>
            <button type="button" disabled={enviando} onClick={enviar}
                    className="flex-1 rounded-xl bg-slate-900 py-3 font-semibold text-white active:bg-slate-700 disabled:opacity-60">
              <span className="inline-flex items-center justify-center gap-2">
                {enviando && <Spinner />}
                {enviando ? 'Enviando...' : 'Enviar'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {aviso && <p role="status" className="mb-3 rounded-lg bg-green-100 px-3 py-2 text-sm font-semibold text-green-800">{aviso}</p>}

          {lista.length === 0 ? (
            <p className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-slate-700">
              Todavía no hay reseñas. ¡Sé el primero en opinar!
            </p>
          ) : (
            <ul className="space-y-2">
              {lista.map((c, i) => (
                <li key={c.id ?? i} className="rounded-xl border border-gray-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-slate-900">{c.nombre || 'Vecino anónimo'}</span>
                    {fechaCorta(c.fecha) && <span className="shrink-0 text-xs text-slate-500">{fechaCorta(c.fecha)}</span>}
                  </div>
                  <EstrellasFijas valor={c.calificacion} size={16} />
                  {c.texto && <p className="mt-1.5 leading-relaxed text-slate-700">{c.texto}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

export default function DetalleVista({ tipo, datos, onVolver, onResena, usuario, onIniciarSesion }) {
  if (!datos || typeof datos !== 'object') return null;

  const esPublicidad = tipo === 'publicidad';
  const esClasificado = tipo === 'clasificado';
  const esProfesional = !esPublicidad && !esClasificado;
  const nombre = (esPublicidad ? datos.anunciante : esClasificado ? datos.titulo : datos.nombre)
    || (esClasificado ? 'Sin título' : 'Sin nombre');
  const esPremium = esProfesional && datos.plan === 'premium';

  const imagenes = esPublicidad
    ? [datos.imagen].filter(Boolean)
    : [...new Set([...(Array.isArray(datos.fotos) ? datos.fotos : []), datos.imagen].filter(Boolean))].slice(0, 3);

  const linkWa = esPublicidad
    ? linkWhatsApp(datos.whatsapp, `Hola ${nombre}, vi la promoción en Red Trejo y quiero aprovecharla.`)
    : esClasificado
      ? linkWhatsApp(datos.whatsapp, `Hola, vi tu publicación "${nombre}" en Red Trejo y me interesa.`)
      : esPremium
        ? linkWhatsApp(datos.whatsapp || datos.telefono, `Hola ${nombre}, te encontré en Red Trejo y quería consultarte.`)
        : null;

  const textoBoton = esPublicidad ? 'Aprovechar oferta / WhatsApp' : esClasificado ? 'Contactar al vendedor' : 'Contactar por WhatsApp';

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <button type="button" onClick={onVolver} autoFocus
                className="flex w-full items-center gap-3 px-4 py-4 text-lg font-bold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <ArrowLeft size={26} aria-hidden /> Volver
        </button>
      </header>

      <main className="flex-1">
        <Portada imagenes={imagenes} nombre={nombre} clave={datos.id} />

        <div className="space-y-6 p-4">
          <div className="space-y-2">
            {esPublicidad && datos.etiqueta && (
              <span className="inline-flex rounded-full bg-blue-700 px-3 py-1 text-sm font-bold text-white">
                {datos.etiqueta} {datos.sub}
              </span>
            )}
            {esClasificado && <p className="text-3xl font-bold">{formatearPrecio(datos.precio)}</p>}
            <h1 className={esClasificado ? 'text-xl font-semibold' : 'text-2xl font-bold'}>{nombre}</h1>
            {esPublicidad && datos.titulo && <p className="text-lg text-slate-700">{datos.titulo}</p>}
            {!esPublicidad && datos.categoria && <p className="text-slate-600">{datos.categoria}</p>}

            {esClasificado && (
              <div className="flex flex-wrap items-center gap-2">
                {datos.estado && (
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-slate-800">
                    {datos.estado === 'nuevo' ? 'Nuevo' : 'Usado'}
                  </span>
                )}
                {datos.barrio && (
                  <span className="flex items-center gap-1 text-sm text-slate-700">
                    <MapPin size={16} aria-hidden /> {datos.barrio}
                  </span>
                )}
              </div>
            )}

            {esPremium && datos.verificado && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
                <BadgeCheck size={14} aria-hidden /> Profesional verificado
              </span>
            )}
            {esProfesional && (
              <div><Estrellas promedio={Number(datos.promedio) || 0} total={Number(datos.totalVotos) || 0} size={20} /></div>
            )}
          </div>

          {datos.descripcion && (
            <section>
              <h2 className="mb-1 text-sm font-semibold">
                {esPublicidad ? 'Sobre la promoción' : esClasificado ? 'Descripción' : 'Sobre el servicio'}
              </h2>
              <p className="leading-relaxed text-slate-700">{datos.descripcion}</p>
            </section>
          )}

          {esProfesional && datos.horarios && (
            <section>
              <h2 className="mb-1 text-sm font-semibold">Horarios de atención</h2>
              <p className="flex items-start gap-2 text-slate-700">
                <Clock size={18} aria-hidden className="mt-0.5 shrink-0" /> {datos.horarios}
              </p>
            </section>
          )}

          {esProfesional && datos.urgencias24 && (
            <p className="inline-flex rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-800">
              Atención de urgencias 24hs
            </p>
          )}

          {esProfesional && datos.direccion && (
            <section>
              <h2 className="mb-1 text-sm font-semibold">Dirección</h2>
              <p className="flex items-start gap-2 text-slate-700">
                <MapPin size={18} aria-hidden className="mt-0.5 shrink-0" /> {datos.direccion}
              </p>
            </section>
          )}

          {esClasificado && (datos.vendedor || fechaCorta(datos.fecha)) && (
            <section>
              <h2 className="mb-1 text-sm font-semibold">Publicado por</h2>
              <p className="text-slate-700">
                {datos.vendedor || 'Un vecino'}{fechaCorta(datos.fecha) ? ` · ${fechaCorta(datos.fecha)}` : ''}
              </p>
            </section>
          )}

          {esPublicidad && datos.condiciones && (
            <section>
              <h2 className="mb-1 text-sm font-semibold">Condiciones</h2>
              <p className="text-sm leading-relaxed text-slate-600">{datos.condiciones}</p>
            </section>
          )}

          {esProfesional && (
            <ResenasVecinos profesionalId={datos.id} comentarios={datos.comentarios} onResena={onResena}
                            usuario={usuario} onIniciarSesion={onIniciarSesion} />
          )}
        </div>
      </main>

      {(linkWa || esProfesional) && (
        <footer className="sticky bottom-0 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {linkWa ? (
            <a href={linkWa} target="_blank" rel="noopener noreferrer"
               className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-4 text-lg font-bold text-white active:bg-green-700">
              <MessageCircle size={22} aria-hidden /> {textoBoton}
            </a>
          ) : (
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-sm text-slate-600">
                {datos.telefono ? 'Tocá el número para copiarlo' : 'Este profesional no cargó teléfono'}
              </span>
              {datos.telefono && (
                <span className="flex items-center gap-2 text-xl font-bold tabular-nums">
                  <Phone size={18} aria-hidden className="text-slate-800" />
                  <span className="select-all">{datos.telefono}</span>
                </span>
              )}
            </div>
          )}
        </footer>
      )}
    </div>
  );
}

/* ───────── Vista Categorías ───────── */
