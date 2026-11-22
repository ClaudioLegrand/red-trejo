// RedTrejo.jsx — Home + Tarjetas + Detalle + Categorías + Perfil + Formularios + Panel Admin en un solo archivo (para probar en un artefacto).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair, ArrowLeft, BadgeCheck, Bike, BookOpen, Briefcase,
  Bus, Cake, Camera, Car, CircleDot, Clock,
  Cross, Droplets, Dumbbell, Flame, Footprints, GraduationCap,
  Hammer, Hand, HeartPulse, Languages, LayoutGrid, Leaf,
  LogOut, MapPin, MessageCircle, Package, PaintRoller, PawPrint,
  Pencil, Phone, PlugZap, Plus, Puzzle, Refrigerator,
  Ruler, Scissors, Search, Shield, Shirt, Siren,
  Smartphone, Sparkles, Star, Tag, Trash2, Truck,
  Tv, User, Users, UtensilsCrossed, Watch, Wrench,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { subirImagen } from '../services/cloudinary';
import { GoogleLogin } from '@react-oauth/google';

// src/components/ui/Interruptor.jsx
// Requiere: Tailwind. Toggle switch accesible (role="switch"), con zona táctil de 56 x 32 px.
//   activo:   boolean (azul = encendido, gris = apagado)
//   onCambio: (nuevoValor) => void
//   etiqueta: texto para lectores de pantalla (ej. "Mostrar en Red Trejo")

function Interruptor({ activo, onCambio, etiqueta }) {
  return (
    <button type="button" role="switch" aria-checked={Boolean(activo)} aria-label={etiqueta}
            onClick={() => onCambio?.(!activo)}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              activo ? 'bg-blue-600' : 'bg-gray-300'}`}>
      <span aria-hidden
            className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${activo ? 'translate-x-7' : 'translate-x-1'}`} />
    </button>
  );
}

// src/components/directorio/TarjetaProfesional.jsx
// Requiere: lucide-react y Tailwind (paleta por defecto).
//
// Exporta:
//   default  TarjetaProfesional({ profesional, onAbrir })  -> resumen fijo (gratis o premium)
//   Estrellas, linkWhatsApp                                 -> los usa también DetalleVista
//
// Las tarjetas NUNCA se expanden: al tocarlas llaman a onAbrir(profesional) y el padre cambia de vista.


/* ───────── Utilidades ───────── */

// WhatsApp Argentina: 549 + área sin 0 + número sin 15 (ej. 3525412233). Devuelve null si no es válido.
function linkWhatsApp(numero = '', mensaje = '') {
  let d = String(numero).replace(/\D/g, '');
  if (d.startsWith('549')) d = d.slice(3);
  else if (d.startsWith('54')) d = d.slice(2);
  d = d.replace(/^0+/, '');
  if (d.length < 10) return null;
  return `https://wa.me/549${d}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;
}

const fotosDe = (p) => (Array.isArray(p?.fotos) ? p.fotos.filter(Boolean).slice(0, 3) : []);
const mensajeWa = (nombre) => `Hola ${nombre}, te encontré en Red Trejo y quería consultarte.`;

/* ───────── Estrellas ─────────
   Sin onVotar: solo lectura (<span>, para poder estar dentro de una tarjeta clickeable).
   Con onVotar: botones para calificar. */
function Estrellas({ promedio = 0, total = 0, onVotar, votado = false, size = 16 }) {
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

/* ───────── Gratis: una sola línea ───────── */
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

/* ───────── Premium: miniatura, nombre, estrellas y contacto ─────────
   El área de resumen es un <button>; el botón de contacto queda afuera
   (no se anidan elementos interactivos). */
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

/* ───────── Export por defecto: elige el diseño según el plan ───────── */
function TarjetaProfesional({ profesional, onAbrir }) {
  if (!profesional || typeof profesional !== 'object') return null;
  return profesional.plan === 'premium'
    ? <TarjetaPremium profesional={profesional} onAbrir={onAbrir} />
    : <TarjetaGratis profesional={profesional} onAbrir={onAbrir} />;
}

// src/components/clasificados/TarjetaClasificado.jsx
// Requiere: lucide-react y Tailwind.
//
// Tarjeta estilo Marketplace: foto grande cuadrada, precio en negrita, título y barrio.
// Se muestra en una grilla de 2 columnas. Nunca se expande: al tocarla llama a onAbrir(clasificado).
//
// clasificado: { id, titulo, precio, estado: 'usado'|'nuevo', barrio, imagen, categoria }
// Todos los campos salvo el título son opcionales (sin foto se muestra un bloque gris con un ícono).


// 8900000 -> "$ 8.900.000". Sin precio válido: "Consultar". Precio 0: "Gratis".
function formatearPrecio(precio) {
  if (precio === null || precio === undefined || precio === '' || !Number.isFinite(Number(precio))) return 'Consultar';
  if (Number(precio) === 0) return 'Gratis';
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(precio));
}

function TarjetaClasificado({ clasificado, onAbrir }) {
  if (!clasificado || typeof clasificado !== 'object') return null;

  const { titulo = 'Sin título', precio, estado, barrio, imagen } = clasificado;

  return (
    <button type="button" onClick={() => onAbrir?.(clasificado)}
            className="block w-full overflow-hidden rounded-2xl border border-gray-200 bg-white text-left shadow-sm active:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
      <div className="relative aspect-square w-full bg-gray-200">
        {imagen ? (
          <img src={imagen} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-500" aria-hidden>
            <Tag size={36} />
          </div>
        )}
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

// src/components/directorio/DetalleVista.jsx
// Requiere: lucide-react, Tailwind y ./TarjetaProfesional.jsx
//
// Vista de detalle (no es un modal): el Home deja de renderizar todo lo demás y muestra solo esto.
//
//   tipo:  'profesional' | 'publicidad' | 'clasificado'
//   datos: profesional -> { id, nombre, categoria, telefono, plan, promedio, totalVotos, whatsapp,
//                           descripcion, horarios, verificado, fotos, imagen,
//                           comentarios: [{ id, nombre, calificacion, texto, fecha }] }
//          clasificado -> { id, titulo, precio, estado: 'usado'|'nuevo', barrio, categoria, imagen, fotos,
//                           descripcion, vendedor, fecha, whatsapp }
//          publicidad  -> { id, anunciante, titulo, descripcion, condiciones, imagen, etiqueta, sub, whatsapp }
//   onResena(idProfesional, { nombre, calificacion, texto })  -> el padre guarda la reseña
//   usuario / onIniciarSesion -> solo los usuarios con sesión pueden dejar reseñas; el resto es llevado a 'Perfil'
//   Todos los campos salvo el nombre son opcionales: cada bloque se dibuja solo si el dato existe.


const COLORES = ['bg-slate-700', 'bg-emerald-700', 'bg-blue-700', 'bg-amber-700', 'bg-rose-700', 'bg-indigo-700'];

const iniciales = (nombre = '') =>
  String(nombre).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

const colorDe = (clave) =>
  COLORES[[...String(clave ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORES.length];

// '2026-10-14' -> '14 oct 2026' (se arma con el calendario local para que no corra un día por la zona horaria)
const fechaCorta = (f) => {
  const [y, m, d] = String(f ?? '').slice(0, 10).split('-').map(Number);
  if (!y) return '';
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
};

/* Solo estrellas, sin texto ni botones */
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

/* Imagen(es) si existen; si no, bloque de color sólido con las iniciales. */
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

/* ───────── Reseñas de vecinos: lista <-> formulario ───────── */
function ResenasVecinos({ profesionalId, comentarios, onResena, usuario, onIniciarSesion }) {
  const [escribiendo, setEscribiendo] = useState(false);
  const [autor, setAutor] = useState('');
  const [puntaje, setPuntaje] = useState(0);
  const [hover, setHover] = useState(0);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const lista = Array.isArray(comentarios) ? comentarios.filter((c) => c && typeof c === 'object') : [];

  const limpiar = () => { setAutor(''); setPuntaje(0); setHover(0); setTexto(''); setError(''); };
  const abrir = () => { setAviso(''); setAutor((a) => a || usuario?.nombre || ''); setEscribiendo(true); };
  const cancelar = () => { limpiar(); setEscribiendo(false); };

  // Sin <form>: se usa onClick para que también funcione en entornos que no admiten formularios.
  const enviar = async () => {
    if (puntaje < 1) { setError('Elegí una puntuación de 1 a 5 estrellas.'); return; }
    try {
      await onResena?.(profesionalId, { nombre: autor, calificacion: puntaje, texto });
      limpiar();
      setEscribiendo(false);
      setAviso('¡Gracias! Tu reseña ya aparece en la lista.');
    } catch {
      setError('No pudimos enviar tu reseña. Probá de nuevo en un rato.');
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
          <div>
            <label htmlFor="resena-nombre" className="mb-1 block text-sm font-semibold">Tu nombre (opcional)</label>
            <input id="resena-nombre" type="text" value={autor} maxLength={40} onChange={(e) => setAutor(e.target.value)}
                   placeholder="Ej. María P."
                   className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </div>

          <div>
            <p id="resena-puntaje" className="mb-1 text-sm font-semibold">Tu puntuación</p>
            <div role="radiogroup" aria-labelledby="resena-puntaje" className="flex" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={puntaje === n}
                        aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                        onClick={() => { setPuntaje(n); setError(''); }} onMouseEnter={() => setHover(n)}
                        className="p-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                  <Star size={34} className={n <= (hover || puntaje) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="resena-texto" className="mb-1 block text-sm font-semibold">Tu comentario</label>
            <textarea id="resena-texto" rows={4} value={texto} maxLength={300} onChange={(e) => setTexto(e.target.value)}
                      placeholder="Contá cómo fue tu experiencia"
                      className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600" />
            <p className="mt-1 text-right text-xs text-slate-500">{texto.length}/300</p>
          </div>

          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

          <div className="flex gap-2">
            <button type="button" onClick={cancelar}
                    className="flex-1 rounded-xl border border-gray-300 bg-white py-3 font-semibold text-slate-800 active:bg-gray-100">
              Cancelar
            </button>
            <button type="button" onClick={enviar}
                    className="flex-1 rounded-xl bg-slate-900 py-3 font-semibold text-white active:bg-slate-700">
              Enviar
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

/* ───────── Vista de detalle ───────── */
function DetalleVista({ tipo, datos, onVolver, onResena, usuario, onIniciarSesion }) {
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

// src/components/directorio/VistaCategorias.jsx
// Requiere: lucide-react y Tailwind.
//
// Vista completa (reemplaza al Home mientras está abierta, igual que DetalleVista).
//   grupos:       [{ nombre: 'Hogar', categorias: [{ slug, nombre, Icono }] }]
//   conteos:      { [slug]: cantidad de profesionales }   (opcional)
//   seleccionada: slug activo o null
//   unidad:       { singular, plural } para el contador ('servicio' / 'artículo')
//   onElegir(slug) / onVolver()


function VistaCategorias({ grupos, conteos = {}, seleccionada = null, onElegir, onVolver,
                                         unidad = { singular: 'servicio', plural: 'servicios' } }) {
  const lista = Array.isArray(grupos) ? grupos.filter((g) => g && Array.isArray(g.categorias)) : [];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <button type="button" onClick={onVolver} autoFocus
                className="flex w-full items-center gap-3 px-4 py-4 text-lg font-bold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <ArrowLeft size={26} aria-hidden /> Volver
        </button>
      </header>

      <main className="mx-auto max-w-md px-4 pb-10 pt-4">
        <h1 className="mb-4 text-2xl font-bold">Todas las categorías</h1>

        <div className="space-y-6">
          {lista.map((grupo) => (
            <section key={grupo.nombre} aria-labelledby={`grupo-${grupo.nombre}`}>
              <h2 id={`grupo-${grupo.nombre}`} className="mb-2 text-sm font-bold text-slate-600">{grupo.nombre}</h2>
              <ul className="grid grid-cols-3 gap-2">
                {grupo.categorias.map((c) => {
                  const Icono = c.Icono;
                  const activa = seleccionada === c.slug;
                  const n = conteos[c.slug] ?? 0;
                  return (
                    <li key={c.slug}>
                      <button type="button" aria-pressed={activa} onClick={() => onElegir(c.slug)}
                              className={`flex h-full w-full flex-col items-center gap-1 rounded-xl border px-1 py-3 text-center active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                                activa ? 'border-black bg-black text-white' : 'border-gray-200 bg-white text-slate-800'}`}>
                        {Icono && <Icono size={24} aria-hidden />}
                        <span className="text-sm font-medium leading-tight">{c.nombre}</span>
                        <span className={`text-xs ${activa ? 'text-gray-300' : 'text-slate-500'}`}>
                          {n === 1 ? `1 ${unidad.singular}` : `${n} ${unidad.plural}`}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

// src/components/perfil/VistaPerfil.jsx
// Requiere: lucide-react y Tailwind. Se dibuja dentro del Home cuando la pestaña activa es 'perfil'
// (la cabecera y la barra inferior siguen visibles).
//
//   usuario:   null (visitante) | { nombre, email? }
//   aviso:     texto opcional para el visitante (ej. "Para publicar necesitás iniciar sesión.")
//   servicios / productos: [{ id, titulo, detalle, imagen?, Icono?, esGratis?, activo }]  -> lo que el usuario tiene publicado
//   onLogin() · onLogout() · onEditar(clase, id) · onEliminar(clase, id) · onAlternar(clase, id) · onMejorarPremium() · onAbrirAdmin() (solo si el usuario es administrador)
//   (clase: 'servicio' | 'producto')


const inicialesDe = (nombre = '') =>
  String(nombre).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

/* Logo de Google (colores oficiales) */
function IconoGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="h-6 w-6 shrink-0" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/* ───────── Bloque de resumen (cantidad de publicaciones) ───────── */
function Resumen({ Icono, numero, etiqueta }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-blue-600 shadow-sm">
        <Icono size={20} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-none text-slate-900">{numero}</p>
        <p className="mt-1 truncate text-xs text-slate-500">{etiqueta}</p>
      </div>
    </div>
  );
}

/* ───────── Tarjeta de una publicación ─────────
   La eliminación pide confirmación en una segunda línea de la misma tarjeta. */
function TarjetaPublicacion({ item, clase, onEditar, onEliminar, onAlternar }) {
  const [confirmando, setConfirmando] = useState(false);
  if (!item || typeof item !== 'object') return null;

  const titulo = item.titulo || 'Sin título';
  const activo = item.activo !== false;
  const Icono = item.Icono ?? (clase === 'servicio' ? Briefcase : Tag);
  const esServicio = clase === 'servicio';
  const botonIcono = 'grid h-10 w-10 shrink-0 place-items-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';

  return (
    <li className={`rounded-2xl border border-gray-200 bg-white p-3 ${activo ? '' : 'opacity-75'}`}>
      <div className="flex items-center gap-3">
        {/* Miniatura (o ícono de la categoría si no tiene foto) */}
        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-gray-100 text-slate-500">
          {item.imagen
            ? <img src={item.imagen} alt="" loading="lazy" className="h-full w-full object-cover" />
            : <Icono size={22} aria-hidden />}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-900">{titulo}</p>
          {item.detalle && <p className="truncate text-sm text-slate-500">{item.detalle}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {activo
              ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">Activo</span>
              : <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">Pausado</span>}
            {esServicio && item.esGratis !== false && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-slate-600">Gratis</span>
            )}
            {esServicio && item.esGratis === false && (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] text-blue-700">Premium</span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center">
          <button type="button" onClick={() => onEditar?.(clase, item.id)} aria-label={`Editar ${titulo}`} title="Editar"
                  className={`${botonIcono} text-gray-600 hover:bg-gray-100 active:bg-gray-100`}>
            <Pencil size={18} aria-hidden />
          </button>
          <button type="button" onClick={() => setConfirmando(true)} aria-label={`Eliminar ${titulo}`} title="Eliminar"
                  className={`${botonIcono} text-red-500 hover:bg-red-50 active:bg-red-50`}>
            <Trash2 size={18} aria-hidden />
          </button>
        </div>
      </div>

      {confirmando ? (
        <div role="alert" className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p className="text-sm font-semibold text-slate-900">¿Eliminar esta publicación?</p>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => setConfirmando(false)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100">
              Cancelar
            </button>
            <button type="button" onClick={() => { setConfirmando(false); onEliminar?.(clase, item.id); }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white active:bg-red-700">
              Eliminar
            </button>
          </div>
        </div>
      ) : (
        /* Visibilidad: un toque activa o pausa la publicación */
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <p className="text-sm text-slate-600">{activo ? 'Visible en Red Trejo' : 'Pausado: nadie lo ve'}</p>
          <Interruptor activo={activo} onCambio={() => onAlternar?.(clase, item.id)}
                       etiqueta={`${activo ? 'Pausar' : 'Activar'} ${titulo}`} />
        </div>
      )}
    </li>
  );
}

/* ───────── Usuario logueado ───────── */
function PerfilLogueado({ usuario, servicios, productos, onLogout, onEditar, onEliminar, onAlternar, onMejorarPremium, onAbrirAdmin }) {
  const [pestana, setPestana] = useState('servicios');   // 'servicios' | 'productos'
  const lista = (v) => (Array.isArray(v) ? v : []);
  const misServicios = lista(servicios);
  const misProductos = lista(productos);

  // El resumen cuenta lo activo y avisa cuántos están pausados.
  const resumen = (items, nombre) => {
    const activos = items.filter((x) => x?.activo !== false).length;
    const pausados = items.length - activos;
    return { numero: activos, etiqueta: `${nombre} activos${pausados > 0 ? ` · ${pausados} pausado${pausados === 1 ? '' : 's'}` : ''}` };
  };
  const resServicios = resumen(misServicios, 'Servicios');
  const resProductos = resumen(misProductos, 'Productos');

  const esServicios = pestana === 'servicios';
  const items = esServicios ? misServicios : misProductos;
  const clase = esServicios ? 'servicio' : 'producto';

  const boton = (id, texto, cantidad) => {
    const activa = pestana === id;
    return (
      <button type="button" role="tab" id={`perfil-tab-${id}`} aria-selected={activa} aria-controls="perfil-panel"
              onClick={() => setPestana(id)}
              className={`flex-1 rounded-lg py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                activa ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-600'}`}>
        {texto} ({cantidad})
      </button>
    );
  };

  return (
    <section className="space-y-4 px-4 pb-4 pt-4">
      {/* Tarjeta del usuario */}
      <div className="flex items-center justify-between rounded-2xl bg-gray-50 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-600 text-lg font-bold text-white" aria-hidden>
            {inicialesDe(usuario.nombre)}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-bold text-slate-900">{usuario.nombre || 'Vecino'}</h1>
            {usuario.email && <p className="truncate text-sm text-slate-500">{usuario.email}</p>}
          </div>
        </div>
        <button type="button" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión"
                className="flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-gray-600 hover:bg-gray-100 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <LogOut size={20} aria-hidden />
          <span className="text-[10px] font-medium">Salir</span>
        </button>
      </div>

      {/* Acceso discreto al panel de administración */}
      {onAbrirAdmin && (
        <button type="button" onClick={onAbrirAdmin}
                className="flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 active:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <Shield size={18} aria-hidden className="text-blue-600" /> Panel de Administrador
        </button>
      )}

      {/* Resumen */}
      <div className="grid grid-cols-2 gap-3">
        <Resumen Icono={Briefcase} numero={resServicios.numero} etiqueta={resServicios.etiqueta} />
        <Resumen Icono={Tag} numero={resProductos.numero} etiqueta={resProductos.etiqueta} />
      </div>

      {/* Pestañas internas (segmented control) */}
      <div role="tablist" aria-label="Mis publicaciones" className="flex rounded-xl bg-gray-100 p-1">
        {boton('servicios', 'Mis Servicios', misServicios.length)}
        {boton('productos', 'Mis Productos', misProductos.length)}
      </div>

      <div role="tabpanel" id="perfil-panel" aria-labelledby={`perfil-tab-${pestana}`} className="space-y-3">
        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-slate-600">
            {esServicios
              ? 'Todavía no ofrecés ningún servicio. Tocá Publicar para sumar el primero.'
              : 'Todavía no vendés ningún producto. Tocá Publicar para sumar el primero.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((it, i) => (
              <TarjetaPublicacion key={it?.id ?? i} item={it} clase={clase} onEditar={onEditar} onEliminar={onEliminar} onAlternar={onAlternar} />
            ))}
          </ul>
        )}

        {/* Upsell discreto, al final de la lista de servicios */}
        {esServicios && items.length > 0 && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
            <p className="text-sm font-medium text-slate-900">¿Querés aparecer primero y sumar botón de WhatsApp?</p>
            <button type="button" onClick={onMejorarPremium}
                    className="mt-1 text-sm font-semibold text-blue-600 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
              Mejorar a Premium →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ───────── Vista de Perfil ───────── */
function VistaPerfil({ usuario, aviso, servicios, productos, onLogin, onLogout, onEditar, onEliminar, onAlternar, onMejorarPremium, onAbrirAdmin }) {
  /* ── Visitante ── */
  if (!usuario) {
    return (
      <section className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <div className="grid h-20 w-20 place-items-center rounded-2xl bg-slate-900 text-3xl font-bold text-white" aria-hidden>RT</div>
        <h1 className="mt-4 text-3xl font-bold text-slate-900">Red Trejo</h1>
        <p className="mt-3 max-w-xs text-lg text-slate-700">
          Iniciá sesión para publicar tus servicios o productos y dejar reseñas
        </p>

        {aviso && (
          <p role="status" className="mt-4 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">{aviso}</p>
        )}

        <div className="mt-6 flex justify-center">
          <GoogleLogin
            onSuccess={(res) => onLogin(res.credential)}
            onError={() => console.error('Error al iniciar sesión con Google')}
            theme="outline"
            size="large"
            shape="pill"
            text="continue_with"
          />
        </div>
      </section>
    );
  }

  /* ── Usuario logueado ── */
  return (
    <PerfilLogueado usuario={usuario} servicios={servicios} productos={productos} onLogout={onLogout}
                    onEditar={onEditar} onEliminar={onEliminar} onAlternar={onAlternar} onMejorarPremium={onMejorarPremium} onAbrirAdmin={onAbrirAdmin} />
  );
}

// src/components/publicar/FormulariosPublicacion.jsx
// Requiere: lucide-react y Tailwind.
//
// Formularios simulados a pantalla completa (fondo blanco sólido, z-[80], scroll vertical propio).
// El Home deja de renderizarse mientras están abiertos (renderizado condicional): no hay capas debajo
// que compitan ni doble barra de scroll. Sin <form>: se usan onClick/onChange.
//
//   grupos:   [{ nombre, categorias: [{ slug, nombre }] }]   (opciones del <select>)
//   inicial:  item existente si se está editando, o null si es una publicación nueva
//   onCancelar()  ·  onGuardar(valores)
//
// Al final de cada formulario hay un interruptor "Mostrar en Red Trejo" (activo por defecto al crear):
// si se apaga, la publicación se guarda como borrador pausado y el botón principal dice "Guardar pausado".
//
// El botón principal del encabezado queda deshabilitado hasta completar los datos obligatorios (*),
// y una línea debajo dice qué falta.


const entrada = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600';

/* Teléfono argentino: código de área + número = 10 dígitos (sin 0 ni 15). Acepta 54 / 549, espacios y guiones. */
function telefonoValido(t) {
  let d = String(t ?? '').replace(/\D/g, '');
  if (d.startsWith('549')) d = d.slice(3);
  else if (d.startsWith('54')) d = d.slice(2);
  d = d.replace(/^0+/, '');
  return d.length === 10;
}

/* ───────── Piezas compartidas ───────── */
function Marco({ titulo, textoGuardar, puedeGuardar, faltantes, onCancelar, onGuardar, children }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo}
         className="fixed inset-0 z-[80] bg-white overflow-y-auto overscroll-contain">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto grid max-w-md grid-cols-[auto_1fr_auto] items-center gap-2 px-2 py-2">
          <button type="button" onClick={onCancelar} autoFocus
                  className="h-11 justify-self-start rounded-full px-3 text-base font-semibold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            Cancelar
          </button>
          <h1 className="truncate text-center text-base font-bold text-slate-900">{titulo}</h1>
          <button type="button" onClick={onGuardar} disabled={!puedeGuardar}
                  className="h-11 justify-self-end whitespace-nowrap rounded-full bg-slate-900 px-4 text-base font-bold text-white active:bg-slate-700 disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">
            {textoGuardar}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-md space-y-4 p-4 pb-12">
        <p className={`text-sm ${puedeGuardar ? 'text-green-800' : 'text-slate-600'}`} role="status">
          {puedeGuardar ? 'Todo listo para guardar.' : `Para guardar falta: ${faltantes.join(', ')}. (* obligatorio)`}
        </p>
        {children}
      </div>
    </div>
  );
}

function SeccionForm({ numero, titulo, children }) {
  return (
    <section aria-label={titulo} className="space-y-4 rounded-2xl bg-gray-50 p-4">
      <h2 className="text-base font-bold text-slate-900">{numero}. {titulo}</h2>
      {children}
    </section>
  );
}

function Campo({ id, etiqueta, ayuda, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-900">{etiqueta}</label>
      {children}
      {error ? <p role="alert" className="mt-1 text-sm font-semibold text-red-700">{error}</p>
             : ayuda && <p className="mt-1 text-xs text-slate-600">{ayuda}</p>}
    </div>
  );
}

function SelectorCategoria({ id, grupos, valor, onCambio }) {
  const lista = Array.isArray(grupos) ? grupos : [];
  return (
    <select id={id} value={valor} onChange={(e) => onCambio(e.target.value)} className={entrada}>
      <option value="">Elegí una categoría</option>
      {lista.map((g) => (
        <optgroup key={g.nombre} label={g.nombre}>
          {g.categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nombre}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

/* Fotos simuladas: se eligen archivos reales y se muestra la vista previa (no se suben a ningún servidor). */
function ZonaFotos({ fotos, onCambio, max, textoSubir }) {
  const ref = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [errorFoto, setErrorFoto] = useState('');

  const agregar = async (e) => {
    const archivos = Array.from(e.target.files ?? [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, max - fotos.length);
    e.target.value = '';
    if (!archivos.length) return;

    setSubiendo(true);
    setErrorFoto('');
    try {
      const urls = await Promise.all(archivos.map((f) => subirImagen(f)));
      onCambio([...fotos, ...urls]);
    } catch (err) {
      console.error(err);
      setErrorFoto('No se pudo subir la foto. Revisá tu conexión o la configuración de Cloudinary.');
    } finally {
      setSubiendo(false);
    }
  };

  const quitar = (i) => onCambio(fotos.filter((_, k) => k !== i));

  return (
    <div className="space-y-3">
      <input ref={ref} type="file" accept="image/*" multiple={max > 1} onChange={agregar} className="hidden" tabIndex={-1} />

      {fotos.length > 0 && (
        <ul className={`grid gap-2 ${max === 1 ? 'grid-cols-1' : 'grid-cols-3'}`}>
          {fotos.map((src, i) => (
            <li key={src} className="relative">
              <img src={src} alt={`Foto ${i + 1} elegida`}
                   className={`w-full rounded-xl object-cover ${max === 1 ? 'h-48' : 'aspect-square'}`} />
              <button type="button" onClick={() => quitar(i)} aria-label={`Quitar foto ${i + 1}`}
                      className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-white text-slate-900 shadow">
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {errorFoto && <p role="alert" className="text-sm font-semibold text-red-700">{errorFoto}</p>}

      {fotos.length < max && (
        <button type="button" disabled={subiendo} onClick={() => ref.current?.click()}
                className="flex w-full flex-col items-center gap-1 rounded-xl border-dashed border-2 border-gray-300 bg-white px-4 py-8 text-center text-slate-800 active:bg-gray-100 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <Camera size={34} aria-hidden />
          <span className="font-semibold">{subiendo ? 'Subiendo foto...' : textoSubir}</span>
          {max > 1 && <span className="text-xs text-slate-600">{fotos.length} de {max}</span>}
        </button>
      )}
    </div>
  );
}

/* ───────── Visibilidad: "Mostrar en Red Trejo" ───────── */
const etiquetaGuardar = (activo, edicion) => (!activo ? 'Guardar pausado' : edicion ? 'Guardar' : 'Publicar');

function SeccionVisibilidad({ activo, onCambio }) {
  return (
    <section aria-label="Visibilidad" className="rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-semibold text-slate-900">Mostrar en Red Trejo</p>
        <p className="text-xs text-slate-600">Si lo desactivás, se guarda como borrador pausado</p>
      </div>
      <Interruptor activo={activo} onCambio={onCambio} etiqueta="Mostrar en Red Trejo" />
    </section>
  );
}

/* ───────── Horarios ───────── */
const DIAS = [['lun', 'Lun'], ['mar', 'Mar'], ['mie', 'Mié'], ['jue', 'Jue'], ['vie', 'Vie'], ['sab', 'Sáb'], ['dom', 'Dom']];
const hora = (h) => (h ? `${Number(h.split(':')[0])}:${h.split(':')[1] ?? '00'}` : '');

// ['lun','mar','mie','jue','vie'] + 08:00 a 18:00 -> "Lun a Vie 8:00 a 18:00 · Urgencias 24hs"
function armarHorarios({ dias, desde, hasta, urgencias24 }) {
  const idx = DIAS.map(([k], i) => (dias.includes(k) ? i : -1)).filter((i) => i >= 0);
  const tramos = [];
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j += 1;
    tramos.push(j - i >= 2 ? `${DIAS[idx[i]][1]} a ${DIAS[idx[j]][1]}` : idx.slice(i, j + 1).map((n) => DIAS[n][1]).join(', '));
    i = j + 1;
  }
  const rango = desde && hasta ? `${hora(desde)} a ${hora(hasta)}` : '';
  return [[tramos.join(', '), rango].filter(Boolean).join(' '), urgencias24 ? 'Urgencias 24hs' : ''].filter(Boolean).join(' · ');
}

/* ───────── Nuevo Servicio ───────── */
function FormularioServicio({ grupos, inicial, onCancelar, onGuardar }) {
  const disp = inicial?.disponibilidad ?? {};
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [categoria, setCategoria] = useState(inicial?.categoriaSlug ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [telefono, setTelefono] = useState(inicial?.telefono ?? '');
  const [direccion, setDireccion] = useState(inicial?.direccion ?? '');
  const [dias, setDias] = useState(Array.isArray(disp.dias) ? disp.dias : []);
  const [desde, setDesde] = useState(disp.desde ?? '');
  const [hasta, setHasta] = useState(disp.hasta ?? '');
  const [urgencias24, setUrgencias24] = useState(Boolean(inicial?.urgencias24));
  const [fotos, setFotos] = useState(Array.isArray(inicial?.fotos) ? inicial.fotos.slice(0, 1) : []);
  const [verPlanes, setVerPlanes] = useState(false);
  const [interesPremium, setInteresPremium] = useState(Boolean(inicial?.interesPremium));
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true);   // activo por defecto al crear

  const telOk = telefonoValido(telefono);
  const faltantes = [
    !nombre.trim() && 'nombre',
    !categoria && 'categoría',
    !telOk && 'teléfono válido',
  ].filter(Boolean);

  const alternarDia = (k) => setDias((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d, k]));

  const guardar = () => {
    if (faltantes.length) return;
    const hayDisponibilidad = dias.length > 0 || urgencias24 || (desde && hasta);
    onGuardar({
      nombre: nombre.trim(), categoriaSlug: categoria, descripcion: descripcion.trim(),
      telefono: telefono.trim(), direccion: direccion.trim(),
      // Si no se tocó nada del horario al editar, se conserva el texto que ya tenía.
      horarios: hayDisponibilidad ? armarHorarios({ dias, desde, hasta, urgencias24 }) : (inicial?.horarios ?? ''),
      disponibilidad: { dias, desde, hasta, urgencias24 }, urgencias24,
      foto: fotos[0] ?? '', interesPremium, activo,
    });
  };

  return (
    <Marco titulo="Nuevo Servicio" textoGuardar={etiquetaGuardar(activo, Boolean(inicial))}
           puedeGuardar={faltantes.length === 0} faltantes={faltantes}
           onCancelar={onCancelar} onGuardar={guardar}>
      <SeccionForm numero={1} titulo="Información básica">
        <Campo id="srv-nombre" etiqueta="Nombre del profesional o negocio *">
          <input id="srv-nombre" type="text" value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)}
                 placeholder="Ej. Gómez Instalaciones" className={entrada} />
        </Campo>
        <Campo id="srv-categoria" etiqueta="Categoría *">
          <SelectorCategoria id="srv-categoria" grupos={grupos} valor={categoria} onCambio={setCategoria} />
        </Campo>
        <Campo id="srv-descripcion" etiqueta="Breve descripción">
          <textarea id="srv-descripcion" rows={3} value={descripcion} maxLength={150} onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Qué hacés y en qué zonas trabajás" className={`${entrada} resize-none`} />
          <p className="mt-1 text-right text-xs text-slate-600">{descripcion.length}/150</p>
        </Campo>
      </SeccionForm>

      <SeccionForm numero={2} titulo="Contacto">
        <Campo id="srv-telefono" etiqueta="Teléfono *" ayuda="Código de área + número, sin 0 ni 15 (ej. 3525412233)."
               error={telefono && !telOk ? 'El teléfono debe tener 10 dígitos: código de área + número, sin 0 ni 15.' : ''}>
          <input id="srv-telefono" type="tel" inputMode="tel" value={telefono} maxLength={20}
                 aria-invalid={Boolean(telefono) && !telOk} onChange={(e) => setTelefono(e.target.value)}
                 placeholder="3525412233" className={entrada} />
        </Campo>
        <Campo id="srv-direccion" etiqueta="Dirección (opcional)">
          <input id="srv-direccion" type="text" value={direccion} maxLength={80} onChange={(e) => setDireccion(e.target.value)}
                 placeholder="Ej. Av. San Martín 120" className={entrada} />
        </Campo>
      </SeccionForm>

      <SeccionForm numero={3} titulo="Horarios y disponibilidad">
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-slate-900">Días de atención</legend>
          <div className="grid grid-cols-4 gap-2">
            {DIAS.map(([k, texto]) => (
              <label key={k} className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-sm font-semibold ${
                dias.includes(k) ? 'border-black bg-black text-white' : 'border-gray-300 bg-white text-slate-800'}`}>
                <input type="checkbox" checked={dias.includes(k)} onChange={() => alternarDia(k)} className="h-4 w-4 accent-slate-900" />
                {texto}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Campo id="srv-desde" etiqueta="Desde">
            <input id="srv-desde" type="time" value={desde} onChange={(e) => setDesde(e.target.value)} className={entrada} />
          </Campo>
          <Campo id="srv-hasta" etiqueta="Hasta">
            <input id="srv-hasta" type="time" value={hasta} onChange={(e) => setHasta(e.target.value)} className={entrada} />
          </Campo>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-300 bg-white px-3 py-3 font-semibold text-slate-900">
          <input type="checkbox" checked={urgencias24} onChange={(e) => setUrgencias24(e.target.checked)} className="h-5 w-5 accent-slate-900" />
          Atención de Urgencias 24hs
        </label>

        {inicial?.horarios && dias.length === 0 && !urgencias24 && !(desde && hasta) && (
          <p className="text-xs text-slate-600">Horario actual: {inicial.horarios}. Se mantiene si no elegís días ni horas.</p>
        )}
      </SeccionForm>

      <SeccionForm numero={4} titulo="Imágenes">
        <ZonaFotos fotos={fotos} onCambio={setFotos} max={1} textoSubir="Subir foto principal (Atrae más clientes)" />
      </SeccionForm>

      {/* Opción Premium (simulada) */}
      <section aria-label="Opciones Premium" className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-400 text-slate-900">
            <Star size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-slate-900">Destacar mi perfil</h2>
            <p className="text-sm text-slate-700">Aparece primero y agrega botón de WhatsApp directo</p>
          </div>
        </div>
        <button type="button" onClick={() => setVerPlanes((v) => !v)} aria-expanded={verPlanes}
                className="mt-3 w-full rounded-xl border-2 border-slate-900 bg-white py-3 font-semibold text-slate-900 active:bg-gray-100">
          Ver planes
        </button>
        {verPlanes && (
          <div className="mt-3 space-y-3 rounded-xl bg-white p-3 text-sm text-slate-700">
            <p>Los planes Premium se habilitarán pronto. Publicá gratis ahora y dejá tu interés: te avisamos cuando estén disponibles.</p>
            <label className="flex cursor-pointer items-center gap-3 font-semibold text-slate-900">
              <input type="checkbox" checked={interesPremium} onChange={(e) => setInteresPremium(e.target.checked)} className="h-5 w-5 accent-slate-900" />
              Me interesa el plan Premium
            </label>
          </div>
        )}
      </section>

      <SeccionVisibilidad activo={activo} onCambio={setActivo} />
    </Marco>
  );
}

/* ───────── Nuevo Producto ───────── */
function FormularioProducto({ grupos, inicial, onCancelar, onGuardar }) {
  const fotosIniciales = Array.isArray(inicial?.fotos) && inicial.fotos.length
    ? inicial.fotos : [inicial?.imagen].filter(Boolean);
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [precio, setPrecio] = useState(inicial?.precio != null ? String(inicial.precio) : '');
  const [estado, setEstado] = useState(inicial?.estado ?? '');
  const [categoria, setCategoria] = useState(inicial?.categoriaSlug ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [telefono, setTelefono] = useState(inicial?.whatsapp ?? '');
  const [fotos, setFotos] = useState(fotosIniciales.slice(0, 3));
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true);   // activo por defecto al crear

  const faltantes = [
    !titulo.trim() && 'título',
    precio === '' && 'precio',
    !estado && 'estado (nuevo o usado)',
    !categoria && 'categoría',
  ].filter(Boolean);

  const guardar = () => {
    if (faltantes.length) return;
    onGuardar({ titulo: titulo.trim(), precio: Number(precio), estado, categoriaSlug: categoria,
                descripcion: descripcion.trim(), telefono: telefono.trim(), fotos, activo });
  };

  return (
    <Marco titulo="Nuevo Producto" textoGuardar={etiquetaGuardar(activo, Boolean(inicial))}
           puedeGuardar={faltantes.length === 0} faltantes={faltantes}
           onCancelar={onCancelar} onGuardar={guardar}>
      <SeccionForm numero={1} titulo="Lo que vendés">
        <Campo id="prd-titulo" etiqueta="Título del producto *">
          <input id="prd-titulo" type="text" value={titulo} maxLength={70} onChange={(e) => setTitulo(e.target.value)}
                 placeholder="Ej: Bicicleta de montaña 29" className={entrada} />
        </Campo>
        <Campo id="prd-precio" etiqueta="Precio ($) *" ayuda="Solo números. Poné 0 si lo regalás.">
          <div className="relative">
            <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-semibold text-slate-600">$</span>
            <input id="prd-precio" type="text" inputMode="numeric" value={precio} maxLength={10}
                   onChange={(e) => setPrecio(e.target.value.replace(/\D/g, ''))} placeholder="280000"
                   className={`${entrada} pl-8`} />
          </div>
        </Campo>
        <div>
          <p id="prd-estado" className="mb-1 text-sm font-semibold text-slate-900">Estado *</p>
          <div role="radiogroup" aria-labelledby="prd-estado" className="grid grid-cols-2 gap-2">
            {[['nuevo', 'Nuevo'], ['usado', 'Usado']].map(([valor, texto]) => (
              <button key={valor} type="button" role="radio" aria-checked={estado === valor} onClick={() => setEstado(valor)}
                      className={`rounded-lg border py-3 font-semibold ${estado === valor ? 'border-black bg-black text-white' : 'border-gray-300 bg-white text-slate-800'}`}>
                {texto}
              </button>
            ))}
          </div>
        </div>
      </SeccionForm>

      <SeccionForm numero={2} titulo="Categoría y detalles">
        <Campo id="prd-categoria" etiqueta="Categoría *">
          <SelectorCategoria id="prd-categoria" grupos={grupos} valor={categoria} onCambio={setCategoria} />
        </Campo>
        <Campo id="prd-descripcion" etiqueta="Descripción detallada" ayuda="Contá el estado, el uso, medidas o características.">
          <textarea id="prd-descripcion" rows={5} value={descripcion} maxLength={400} onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Ej: 21 velocidades, frenos a disco, usada pocas veces." className={`${entrada} resize-none`} />
          <p className="mt-1 text-right text-xs text-slate-600">{descripcion.length}/400</p>
        </Campo>
        <Campo id="prd-telefono" etiqueta="Teléfono para contactarte (opcional)"
               ayuda="Sin teléfono, los interesados no podrán escribirte por WhatsApp.">
          <input id="prd-telefono" type="tel" inputMode="tel" value={telefono} maxLength={20}
                 onChange={(e) => setTelefono(e.target.value)} placeholder="3525412233" className={entrada} />
        </Campo>
      </SeccionForm>

      <SeccionForm numero={3} titulo="Fotos">
        <ZonaFotos fotos={fotos} onCambio={setFotos} max={3} textoSubir="Subir fotos (hasta 3)" />
      </SeccionForm>

      <SeccionVisibilidad activo={activo} onCambio={setActivo} />
    </Marco>
  );
}

// src/components/admin/AdminPublicidadPueblo.jsx
// Requiere: lucide-react, Tailwind y ../ui/Interruptor
// Secciones "Publicidad" y "Pueblo" del PanelAdmin. Todo vive dentro de la página (sin capas flotantes).
//
// Los formularios trabajan sobre un borrador local y recién al tocar "Guardar" actualizan la app principal
// (que lee el mismo estado del Home, así que el cambio se ve al instante).


const entradaForm = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600';
const botonPrimario = 'rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white active:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const botonSecundario = 'rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-slate-800 active:bg-gray-100';

const fechaLarga = (iso) => {
  const [y, m, d] = String(iso ?? '').slice(0, 10).split('-').map(Number);
  return y ? new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
};

function CampoAdmin({ id, etiqueta, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-900">{etiqueta}</label>
      {children}
    </div>
  );
}

/* ═════════ PUBLICIDAD ═════════ */
function FormularioPatrocinio({ inicial, onCancelar, onGuardar }) {
  const [v, setV] = useState({
    anunciante: inicial?.anunciante ?? '', titulo: inicial?.titulo ?? '', detalle: inicial?.detalle ?? '',
    etiqueta: inicial?.etiqueta ?? '', sub: inicial?.sub ?? '', whatsapp: inicial?.whatsapp ?? '',
    descripcion: inicial?.descripcion ?? '', condiciones: inicial?.condiciones ?? '', vence: inicial?.vence ?? '',
  });
  const poner = (campo) => (e) => setV((x) => ({ ...x, [campo]: e.target.value }));
  const completo = v.anunciante.trim() && v.titulo.trim() && v.vence;

  return (
    <section aria-label={inicial ? 'Editar patrocinio' : 'Nuevo patrocinio'} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4">
      <h2 className="font-bold text-slate-900">{inicial ? 'Editar patrocinio' : 'Nuevo patrocinio'}</h2>
      <CampoAdmin id="pat-anunciante" etiqueta="Comercio *">
        <input id="pat-anunciante" className={entradaForm} value={v.anunciante} onChange={poner('anunciante')} placeholder="Ej. Ferretería Centro" />
      </CampoAdmin>
      <CampoAdmin id="pat-titulo" etiqueta="Título *">
        <input id="pat-titulo" className={entradaForm} value={v.titulo} onChange={poner('titulo')} placeholder="Ej. Todo para tu instalación" />
      </CampoAdmin>
      <div className="grid grid-cols-2 gap-3">
        <CampoAdmin id="pat-etiqueta" etiqueta="Etiqueta (ej. 15%)">
          <input id="pat-etiqueta" className={entradaForm} value={v.etiqueta} maxLength={6} onChange={poner('etiqueta')} placeholder="15%" />
        </CampoAdmin>
        <CampoAdmin id="pat-sub" etiqueta="Texto chico (ej. OFF)">
          <input id="pat-sub" className={entradaForm} value={v.sub} maxLength={8} onChange={poner('sub')} placeholder="OFF" />
        </CampoAdmin>
      </div>
      <CampoAdmin id="pat-detalle" etiqueta="Detalle corto">
        <input id="pat-detalle" className={entradaForm} value={v.detalle} onChange={poner('detalle')} placeholder="Nombrando a Red Trejo" />
      </CampoAdmin>
      <CampoAdmin id="pat-descripcion" etiqueta="Descripción de la promoción">
        <textarea id="pat-descripcion" rows={3} className={`${entradaForm} resize-none`} value={v.descripcion} onChange={poner('descripcion')} />
      </CampoAdmin>
      <CampoAdmin id="pat-condiciones" etiqueta="Condiciones (opcional)">
        <input id="pat-condiciones" className={entradaForm} value={v.condiciones} onChange={poner('condiciones')} />
      </CampoAdmin>
      <CampoAdmin id="pat-whatsapp" etiqueta="WhatsApp del comercio">
        <input id="pat-whatsapp" type="tel" inputMode="tel" className={entradaForm} value={v.whatsapp} onChange={poner('whatsapp')} placeholder="3525400123" />
      </CampoAdmin>
      <CampoAdmin id="pat-vence" etiqueta="Fecha de vencimiento *">
        <input id="pat-vence" type="date" className={entradaForm} value={v.vence} onChange={poner('vence')} />
      </CampoAdmin>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancelar} className={botonSecundario}>Cancelar</button>
        <button type="button" disabled={!completo} onClick={() => onGuardar({ ...v, etiqueta: v.etiqueta.trim() || '%' })} className={botonPrimario}>Guardar</button>
      </div>
      {!completo && <p className="text-xs text-slate-600">Completá comercio, título y fecha de vencimiento (*).</p>}
    </section>
  );
}

function SeccionPublicidad({ datos, acciones }) {
  const [editando, setEditando] = useState(null);   // null | 'nuevo' | id del patrocinio
  const { patrocinios, hoy } = datos;

  if (editando !== null) {
    const inicial = editando === 'nuevo' ? null : patrocinios.find((b) => b.id === editando) ?? null;
    return (
      <FormularioPatrocinio inicial={inicial} onCancelar={() => setEditando(null)}
                            onGuardar={(v) => { acciones.guardarPatrocinio(v, inicial?.id ?? null); setEditando(null); }} />
    );
  }

  return (
    <>
      <button type="button" onClick={() => setEditando('nuevo')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white active:bg-blue-700">
        <Plus size={18} aria-hidden /> Agregar patrocinio
      </button>

      <ul className="space-y-2">
        {patrocinios.map((b) => {
          const vencido = Boolean(b.vence) && b.vence < hoy;
          const activo = b.activo !== false;
          return (
            <li key={b.id} className={`rounded-2xl border border-gray-200 bg-white p-3 ${activo && !vencido ? '' : 'opacity-75'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900">{b.anunciante}</p>
                  <p className="truncate text-sm text-slate-500">{b.titulo}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {vencido
                      ? <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] text-red-700">Vencido</span>
                      : activo
                        ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">Activo</span>
                        : <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">Pausado</span>}
                    {b.vence && <span className="text-xs text-slate-500">Vence: {fechaLarga(b.vence)}</span>}
                  </div>
                </div>
                <button type="button" onClick={() => setEditando(b.id)} aria-label={`Editar ${b.anunciante}`} title="Editar"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-gray-600 hover:bg-gray-100 active:bg-gray-100">
                  <Pencil size={18} aria-hidden />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                <p className="text-sm text-slate-600">
                  {vencido ? 'Vencido: editá la fecha para volver a mostrarlo' : activo ? 'Se muestra en el carrusel' : 'Pausado: no se muestra'}
                </p>
                <Interruptor activo={activo} onCambio={() => acciones.alternarPatrocinio(b.id)} etiqueta={`${activo ? 'Pausar' : 'Activar'} ${b.anunciante}`} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ═════════ PUEBLO ═════════ */
let contadorFilas = 0;
const claveFila = () => { contadorFilas += 1; return `f${contadorFilas}`; };

function TarjetaPueblo({ titulo, ayuda, children }) {
  return (
    <section aria-label={titulo} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4">
      <div>
        <h2 className="font-bold text-slate-900">{titulo}</h2>
        {ayuda && <p className="text-xs text-slate-600">{ayuda}</p>}
      </div>
      {children}
    </section>
  );
}

function FormFarmacia({ farmacia, onGuardar }) {
  const [v, setV] = useState({ nombre: farmacia?.nombre ?? '', direccion: farmacia?.direccion ?? '', telefono: farmacia?.telefono ?? '' });
  const poner = (campo) => (e) => setV((x) => ({ ...x, [campo]: e.target.value }));
  return (
    <TarjetaPueblo titulo="Farmacia de turno de hoy" ayuda="Se muestra en la tira verde de la app.">
      <CampoAdmin id="far-nombre" etiqueta="Nombre *">
        <input id="far-nombre" className={entradaForm} value={v.nombre} onChange={poner('nombre')} />
      </CampoAdmin>
      <CampoAdmin id="far-direccion" etiqueta="Dirección">
        <input id="far-direccion" className={entradaForm} value={v.direccion} onChange={poner('direccion')} />
      </CampoAdmin>
      <CampoAdmin id="far-telefono" etiqueta="Teléfono">
        <input id="far-telefono" type="tel" inputMode="tel" className={entradaForm} value={v.telefono} onChange={poner('telefono')} placeholder="+543525400000" />
      </CampoAdmin>
      <button type="button" disabled={!v.nombre.trim()} onClick={() => onGuardar({ nombre: v.nombre.trim(), direccion: v.direccion.trim(), telefono: v.telefono.trim() })}
              className={`${botonPrimario} w-full`}>
        Guardar farmacia
      </button>
    </TarjetaPueblo>
  );
}

function FormColectivos({ colectivos, onGuardar }) {
  const copiar = (lista = []) => lista.map((x) => ({ ...x, k: claveFila() }));
  const [filas, setFilas] = useState({ entrada: copiar(colectivos?.entrada), salida: copiar(colectivos?.salida) });

  const editar = (sentido, k, campo, valor) =>
    setFilas((f) => ({ ...f, [sentido]: f[sentido].map((x) => (x.k === k ? { ...x, [campo]: valor } : x)) }));
  const quitar = (sentido, k) => setFilas((f) => ({ ...f, [sentido]: f[sentido].filter((x) => x.k !== k) }));
  const agregar = (sentido) => setFilas((f) => ({ ...f, [sentido]: [...f[sentido], { k: claveFila(), hora: '', [sentido === 'entrada' ? 'origen' : 'destino']: '' }] }));

  const guardar = () => {
    const limpiar = (lista, lugar) => lista
      .filter((x) => x.hora && String(x[lugar] ?? '').trim())
      .map((x) => ({ hora: x.hora, [lugar]: x[lugar].trim() }))
      .sort((a, b) => a.hora.localeCompare(b.hora));
    onGuardar({ entrada: limpiar(filas.entrada, 'origen'), salida: limpiar(filas.salida, 'destino') });
  };

  const bloque = (sentido, titulo, lugar, placeholder) => (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold text-slate-900">{titulo}</legend>
      {filas[sentido].map((f) => (
        <div key={f.k} className="flex items-center gap-2">
          <input type="time" aria-label="Hora" value={f.hora} onChange={(e) => editar(sentido, f.k, 'hora', e.target.value)} className={`${entradaForm} w-32 shrink-0`} />
          <input type="text" aria-label={placeholder} value={f[lugar] ?? ''} onChange={(e) => editar(sentido, f.k, lugar, e.target.value)}
                 placeholder={placeholder} className={entradaForm} />
          <button type="button" onClick={() => quitar(sentido, f.k)} aria-label="Quitar horario" title="Quitar"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-red-500 hover:bg-red-50 active:bg-red-50">
            <Trash2 size={18} aria-hidden />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => agregar(sentido)} className="text-sm font-semibold text-blue-600 hover:underline">+ Agregar horario</button>
    </fieldset>
  );

  return (
    <TarjetaPueblo titulo="Horarios de colectivos" ayuda="Las filas incompletas se descartan y el resto se ordena por hora.">
      {bloque('entrada', 'Llegan al pueblo', 'origen', 'Desde (ej. Córdoba)')}
      {bloque('salida', 'Salen del pueblo', 'destino', 'Hacia (ej. Córdoba)')}
      <button type="button" onClick={guardar} className={`${botonPrimario} w-full`}>Guardar horarios</button>
    </TarjetaPueblo>
  );
}

function FormSos({ emergencias, onGuardar }) {
  const [filas, setFilas] = useState(() => (emergencias ?? []).map((x) => ({ ...x, k: claveFila() })));
  const editar = (k, campo, valor) => setFilas((f) => f.map((x) => (x.k === k ? { ...x, [campo]: valor } : x)));

  return (
    <TarjetaPueblo titulo="Teléfonos S.O.S" ayuda="Son los números que se llaman con un toque desde el botón SOS.">
      <div className="space-y-2">
        {filas.map((f) => (
          <div key={f.k} className="flex items-center gap-2">
            <input type="text" aria-label="Nombre" value={f.nombre} onChange={(e) => editar(f.k, 'nombre', e.target.value)} placeholder="Policía" className={entradaForm} />
            <input type="tel" inputMode="tel" aria-label="Teléfono" value={f.telefono} onChange={(e) => editar(f.k, 'telefono', e.target.value)} placeholder="101" className={`${entradaForm} w-36 shrink-0`} />
            <button type="button" onClick={() => setFilas((l) => l.filter((x) => x.k !== f.k))} aria-label="Quitar teléfono" title="Quitar"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-red-500 hover:bg-red-50 active:bg-red-50">
              <Trash2 size={18} aria-hidden />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setFilas((l) => [...l, { k: claveFila(), nombre: '', telefono: '' }])}
              className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
        <Phone size={14} aria-hidden /> + Agregar teléfono
      </button>
      <button type="button" onClick={() => onGuardar(filas.filter((x) => x.nombre.trim() && x.telefono.trim()).map(({ nombre, telefono }) => ({ nombre: nombre.trim(), telefono: telefono.trim() })))}
              className={`${botonPrimario} w-full`}>
        Guardar teléfonos
      </button>
    </TarjetaPueblo>
  );
}

function SeccionPueblo({ datos, acciones }) {
  return (
    <>
      <FormFarmacia farmacia={datos.farmacia} onGuardar={acciones.guardarFarmacia} />
      <FormColectivos colectivos={datos.colectivos} onGuardar={acciones.guardarColectivos} />
      <FormSos emergencias={datos.emergencias} onGuardar={acciones.guardarSos} />
    </>
  );
}

// src/components/admin/PanelAdmin.jsx
// Requiere: lucide-react, Tailwind, ../ui/Interruptor y ./AdminPublicidadPueblo
//
// Panel de administración (simulado). El Home lo muestra con renderizado condicional: reemplaza a toda la app
// y no usa capas flotantes (solo la cabecera pegajosa z-10 de la propia página).
//
//   estado:   { tab, usuarioId, busqueda }   -> vive en el Home para no perderse al abrir un formulario
//   onEstado(parche)
//   datos:    { usuarios, profesionales, clasificados, patrocinios, registros, farmacia, colectivos,
//               emergencias, hoy, nombreCategoria(slug) }
//   acciones: ver el Home (alternarActivo, alternarPremium, editar, eliminar, nuevoServicio, ...)
//   aviso:    texto breve de confirmación (toast)   ·   onVolver(): vuelve a la app


const SECCIONES_ADMIN = [['resumen', 'Resumen'], ['servicios', 'Servicios'], ['usuarios', 'Usuarios'], ['publicidad', 'Publicidad'], ['pueblo', 'Pueblo']];

const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const formatoFecha = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
};
const formatoFechaHora = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

const botonIconoAdmin = 'grid h-10 w-10 shrink-0 place-items-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';

/* ───────── Piezas chicas ───────── */
function Insignia({ tipo, children }) {
  const estilos = {
    ok: 'bg-emerald-50 text-emerald-700', pausa: 'bg-gray-100 text-gray-500',
    premium: 'bg-blue-50 text-blue-700', alerta: 'bg-red-50 text-red-700', neutro: 'bg-gray-100 text-slate-600',
  };
  return <span className={`rounded-full px-2 py-0.5 text-[11px] ${estilos[tipo] ?? estilos.neutro}`}>{children}</span>;
}

function FilaInterruptor({ titulo, subtitulo, activo, onCambio, etiqueta }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{titulo}</p>
        {subtitulo && <p className="text-xs text-slate-500">{subtitulo}</p>}
      </div>
      <Interruptor activo={activo} onCambio={onCambio} etiqueta={etiqueta} />
    </div>
  );
}

function BuscadorAdmin({ valor, onCambio, placeholder }) {
  return (
    <div className="relative">
      <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input type="text" value={valor} onChange={(e) => onCambio(e.target.value)} aria-label={placeholder} placeholder={placeholder}
             className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600" />
    </div>
  );
}

/* ═════════ RESUMEN ═════════ */
function Metrica({ Icono, numero, etiqueta }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><Icono size={20} aria-hidden /></span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-none text-slate-900">{numero}</p>
        <p className="mt-1 truncate text-xs text-slate-500">{etiqueta}</p>
      </div>
    </div>
  );
}

function SeccionResumen({ datos }) {
  const { usuarios, profesionales, clasificados, registros } = datos;
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Metrica Icono={Users} numero={usuarios.length} etiqueta="Usuarios totales" />
        <Metrica Icono={Briefcase} numero={profesionales.filter((p) => p.activo === true).length} etiqueta="Servicios activos" />
        <Metrica Icono={Star} numero={profesionales.filter((p) => p.plan === 'premium').length} etiqueta="Clientes Premium" />
        <Metrica Icono={Tag} numero={clasificados.filter((c) => c.activo === true).length} etiqueta="Productos en venta" />
      </div>

      <section aria-label="Actividad reciente" className="rounded-2xl border border-gray-200 bg-white p-4">
        <h2 className="mb-2 font-bold text-slate-900">Actividad reciente (Registros)</h2>
        {registros.length === 0 ? (
          <p className="text-sm text-slate-600">Todavía no hay actividad.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {registros.slice(0, 10).map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 py-2">
                <p className="text-sm text-slate-800">{r.texto}</p>
                <time dateTime={r.fecha} className="shrink-0 text-xs text-slate-500">{formatoFechaHora(r.fecha)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* ═════════ SERVICIOS ═════════ */
function FilaServicio({ p, categoria, acciones }) {
  const [confirmando, setConfirmando] = useState(false);
  const activo = p.activo === true;
  const premium = p.plan === 'premium';

  return (
    <li className={`rounded-2xl border border-gray-200 bg-white p-3 ${activo ? '' : 'opacity-75'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-bold text-slate-900">{p.nombre || 'Sin nombre'}</p>
          <p className="truncate text-sm text-slate-500">{categoria} · {p.propietario ?? 'Sin dueño'}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="pausa">Pausado</Insignia>}
            {premium ? <Insignia tipo="premium">Premium</Insignia> : <Insignia tipo="neutro">Gratis</Insignia>}
          </div>
        </div>
        <div className="flex shrink-0">
          <button type="button" onClick={() => acciones.editar('servicio', p.id)} aria-label={`Editar ${p.nombre}`} title="Editar"
                  className={`${botonIconoAdmin} text-gray-600 hover:bg-gray-100 active:bg-gray-100`}><Pencil size={18} aria-hidden /></button>
          <button type="button" onClick={() => setConfirmando(true)} aria-label={`Eliminar ${p.nombre}`} title="Eliminar"
                  className={`${botonIconoAdmin} text-red-500 hover:bg-red-50 active:bg-red-50`}><Trash2 size={18} aria-hidden /></button>
        </div>
      </div>

      {confirmando ? (
        <div role="alert" className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p className="text-sm font-semibold text-slate-900">¿Eliminar este servicio?</p>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => setConfirmando(false)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100">Cancelar</button>
            <button type="button" onClick={() => { setConfirmando(false); acciones.eliminar('servicio', p.id); }} className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white active:bg-red-700">Eliminar</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
          <FilaInterruptor titulo={activo ? 'Activo' : 'Pausado'} subtitulo="Visible en la app" activo={activo}
                           onCambio={() => acciones.alternarActivo('servicio', p.id)} etiqueta={`${activo ? 'Pausar' : 'Activar'} ${p.nombre}`} />
          <FilaInterruptor titulo={premium ? 'Premium · Verificado' : 'Gratuito'} subtitulo="Aparece primero, con WhatsApp y sello" activo={premium}
                           onCambio={() => acciones.alternarPremium(p.id)} etiqueta={`${premium ? 'Quitar' : 'Dar'} Premium a ${p.nombre}`} />
        </div>
      )}
    </li>
  );
}

function SeccionServicios({ datos, acciones, estado, onEstado }) {
  const q = sinTildes(estado.busqueda).split(/\s+/).filter(Boolean);
  const lista = datos.profesionales.filter((p) => {
    if (q.length === 0) return true;
    const texto = sinTildes(`${p.nombre} ${datos.nombreCategoria(p.categoriaSlug)} ${p.propietario ?? ''}`);
    return q.every((w) => texto.includes(w));
  });

  return (
    <>
      <button type="button" onClick={acciones.nuevoServicio}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white active:bg-blue-700">
        <Plus size={18} aria-hidden /> Cargar servicio manualmente
      </button>
      <BuscadorAdmin valor={estado.busqueda} onCambio={(busqueda) => onEstado({ busqueda })} placeholder="Buscar servicio, rubro o dueño" />
      <p className="text-sm text-slate-600">{lista.length} {lista.length === 1 ? 'servicio' : 'servicios'}</p>
      <ul className="space-y-2">
        {lista.map((p) => <FilaServicio key={p.id} p={p} categoria={datos.nombreCategoria(p.categoriaSlug)} acciones={acciones} />)}
      </ul>
      {lista.length === 0 && <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-slate-600">No hay servicios con esa búsqueda.</p>}
    </>
  );
}

/* ═════════ USUARIOS ═════════ */
function DetalleUsuario({ usuario, publicaciones, datos, acciones, onVolver }) {
  const [confirmando, setConfirmando] = useState(false);
  const filas = [
    ...publicaciones.servicios.map((p) => ({ clase: 'servicio', id: p.id, titulo: p.nombre, detalle: datos.nombreCategoria(p.categoriaSlug), activo: p.activo === true })),
    ...publicaciones.productos.map((c) => ({ clase: 'producto', id: c.id, titulo: c.titulo, detalle: 'Producto', activo: c.activo === true })),
  ];

  return (
    <>
      <button type="button" onClick={onVolver}
              className="flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-blue-600 hover:underline">
        <ArrowLeft size={16} aria-hidden /> Usuarios
      </button>

      <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-600 text-lg font-bold text-white" aria-hidden>
            {String(usuario.nombre).trim().charAt(0).toUpperCase() || '?'}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-bold text-slate-900">{usuario.nombre}</h2>
            <p className="truncate text-sm text-slate-500">{usuario.email}</p>
            <p className="text-xs text-slate-500">Alta: {formatoFecha(usuario.alta)}</p>
          </div>
        </div>

        {usuario.suspendido && <p role="status" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">Cuenta suspendida: sus publicaciones no se ven en la app.</p>}

        {confirmando ? (
          <div role="alert" className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">{usuario.suspendido ? '¿Reactivar esta cuenta?' : '¿Suspender esta cuenta?'}</p>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => setConfirmando(false)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100">Cancelar</button>
              <button type="button" onClick={() => { setConfirmando(false); acciones.suspender(usuario.id); }}
                      className={`rounded-lg px-3 py-1.5 text-sm font-semibold text-white ${usuario.suspendido ? 'bg-blue-600 active:bg-blue-700' : 'bg-red-600 active:bg-red-700'}`}>
                {usuario.suspendido ? 'Reactivar' : 'Suspender'}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmando(true)}
                  className={`w-full rounded-xl border py-2.5 font-semibold ${usuario.suspendido ? 'border-blue-600 text-blue-600 active:bg-blue-50' : 'border-red-300 text-red-600 active:bg-red-50'}`}>
            {usuario.suspendido ? 'Reactivar cuenta' : 'Suspender cuenta'}
          </button>
        )}
      </section>

      <section aria-label="Publicaciones del usuario">
        <h3 className="mb-2 font-bold text-slate-900">Publicaciones ({filas.length})</h3>
        {filas.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-slate-600">Este usuario todavía no publicó nada.</p>
        ) : (
          <ul className="space-y-2">
            {filas.map((f) => (
              <li key={`${f.clase}-${f.id}`} className={`rounded-2xl border border-gray-200 bg-white p-3 ${f.activo ? '' : 'opacity-75'}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{f.titulo}</p>
                    <p className="truncate text-sm text-slate-500">{f.detalle}</p>
                    <div className="mt-1">{f.activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="pausa">Pausado</Insignia>}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={() => acciones.editar(f.clase, f.id)} aria-label={`Editar ${f.titulo}`} title="Editar"
                            className={`${botonIconoAdmin} text-gray-600 hover:bg-gray-100 active:bg-gray-100`}><Pencil size={18} aria-hidden /></button>
                    <Interruptor activo={f.activo} onCambio={() => acciones.alternarActivo(f.clase, f.id)} etiqueta={`${f.activo ? 'Pausar' : 'Activar'} ${f.titulo}`} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Moderacion({ datos, acciones }) {
  const resenas = datos.profesionales
    .flatMap((p) => (Array.isArray(p.comentarios) ? p.comentarios.map((c) => ({ c, profId: p.id, servicio: p.nombre })) : []))
    .sort((a, b) => String(b.c.fecha ?? '').localeCompare(String(a.c.fecha ?? '')))
    .slice(0, 8);

  return (
    <section aria-label="Moderación de reseñas y productos" className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4">
      <h2 className="font-bold text-slate-900">Moderación de Reseñas y Productos</h2>

      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Reseñas recientes</h3>
        {resenas.length === 0 ? <p className="text-sm text-slate-600">No hay reseñas.</p> : (
          <ul className="divide-y divide-gray-100">
            {resenas.map(({ c, profId, servicio }) => (
              <li key={`${profId}-${c.id}`} className="flex items-start justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{c.nombre || 'Vecino anónimo'} · {c.calificacion}★</p>
                  {c.texto && <p className="line-clamp-2 text-sm text-slate-600">{c.texto}</p>}
                  <p className="text-xs text-slate-500">Sobre {servicio}</p>
                </div>
                <button type="button" onClick={() => acciones.eliminarResena(profId, c.id)} aria-label={`Eliminar reseña de ${c.nombre || 'vecino anónimo'}`} title="Eliminar reseña"
                        className={`${botonIconoAdmin} text-red-500 hover:bg-red-50 active:bg-red-50`}><Trash2 size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Productos publicados</h3>
        {datos.clasificados.length === 0 ? <p className="text-sm text-slate-600">No hay productos.</p> : (
          <ul className="divide-y divide-gray-100">
            {datos.clasificados.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{c.titulo}</p>
                  <p className="truncate text-xs text-slate-500">{c.propietario ?? 'Sin dueño'}{c.activo === true ? '' : ' · pausado'}</p>
                </div>
                <button type="button" onClick={() => acciones.eliminar('producto', c.id)} aria-label={`Eliminar ${c.titulo}`} title="Eliminar producto"
                        className={`${botonIconoAdmin} text-red-500 hover:bg-red-50 active:bg-red-50`}><Trash2 size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function SeccionUsuarios({ datos, acciones, estado, onEstado }) {
  const { usuarios, profesionales, clasificados } = datos;
  const publicacionesDe = (u) => ({
    servicios: profesionales.filter((p) => p.propietario === u.nombre),
    productos: clasificados.filter((c) => c.propietario === u.nombre),
  });
  const seleccionado = estado.usuarioId ? usuarios.find((u) => u.id === estado.usuarioId) : null;

  if (seleccionado) {
    return <DetalleUsuario usuario={seleccionado} publicaciones={publicacionesDe(seleccionado)} datos={datos}
                           acciones={acciones} onVolver={() => onEstado({ usuarioId: null })} />;
  }

  return (
    <>
      <section aria-label="Usuarios registrados">
        <h2 className="mb-2 font-bold text-slate-900">Usuarios registrados ({usuarios.length})</h2>
        <ul className="space-y-2">
          {usuarios.map((u) => {
            const { servicios, productos } = publicacionesDe(u);
            const total = servicios.length + productos.length;
            return (
              <li key={u.id}>
                <button type="button" onClick={() => onEstado({ usuarioId: u.id })}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3 text-left active:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-slate-900">{u.nombre}</span>
                    <span className="block truncate text-sm text-slate-500">{u.email}</span>
                    <span className="block text-xs text-slate-500">Alta: {formatoFecha(u.alta)} · {total} {total === 1 ? 'publicación' : 'publicaciones'}</span>
                  </span>
                  {u.suspendido && <Insignia tipo="alerta">Suspendido</Insignia>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <Moderacion datos={datos} acciones={acciones} />
    </>
  );
}

/* ═════════ PANEL ═════════ */
function PanelAdmin({ estado, onEstado, datos, acciones, aviso, onVolver }) {
  const tab = estado?.tab ?? 'resumen';

  return (
    <div className="min-h-screen bg-gray-50 text-slate-900">
      {/* Cabecera y pestañas: un solo bloque pegajoso, fondo blanco sólido */}
      <div className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <h1 className="text-lg font-bold text-slate-900">Admin · Red Trejo</h1>
          <button type="button" onClick={onVolver}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <ArrowLeft size={16} aria-hidden /> Volver a la app
          </button>
        </div>
        <nav aria-label="Secciones del panel" className="mx-auto max-w-md">
          <div role="tablist" className="flex gap-2 overflow-x-auto px-4 pb-3 hide-scrollbar">
            {SECCIONES_ADMIN.map(([id, texto]) => {
              const activa = tab === id;
              return (
                <button key={id} type="button" role="tab" aria-selected={activa} onClick={() => onEstado({ tab: id, usuarioId: null })}
                        className={`px-4 py-2 rounded-full border text-sm whitespace-nowrap ${activa ? 'border-blue-600 bg-blue-600 font-medium text-white' : 'border-gray-300 bg-white text-slate-800'}`}>
                  {texto}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <main className="mx-auto max-w-md space-y-4 px-4 py-4 pb-20">
        {tab === 'resumen' && <SeccionResumen datos={datos} />}
        {tab === 'servicios' && <SeccionServicios datos={datos} acciones={acciones} estado={estado} onEstado={onEstado} />}
        {tab === 'usuarios' && <SeccionUsuarios datos={datos} acciones={acciones} estado={estado} onEstado={onEstado} />}
        {tab === 'publicidad' && <SeccionPublicidad datos={datos} acciones={acciones} />}
        {tab === 'pueblo' && <SeccionPueblo datos={datos} acciones={acciones} />}
      </main>

      {/* Aviso breve de confirmación (sin capa propia: queda fijo abajo, lejos de la cabecera) */}
      {aviso && (
        <p role="status" className="fixed inset-x-4 bottom-4 mx-auto max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-center font-semibold text-white shadow-lg">
          {aviso}
        </p>
      )}
    </div>
  );
}

// src/pages/Home.jsx
// Requiere: lucide-react, Tailwind (paleta por defecto) y los componentes:
//   4-TarjetaProfesional, 6-DetalleVista, 7-VistaCategorias, 8-TarjetaClasificado,
//   10-VistaPerfil, 11-FormulariosPublicacion, 12-Interruptor, 13-PanelAdmin, 14-AdminPublicidadPueblo
//
// Estado principal:
//   usuario     null (visitante) | { nombre, email? }   -> autenticación simulada
//   tabActivo   'servicios' | 'clasificados' | 'perfil'  -> pestaña de la barra inferior
//   vistaActual null | { tipo, id? }                     -> si tiene datos, REEMPLAZA al Home y a la barra inferior:
//        'profesional' | 'clasificado' | 'publicidad' (detalle), 'categorias' (todas, por rubro),
//        'form-servicio' | 'form-producto' (formularios a pantalla completa; con id = edición),
//        'admin' (PanelAdmin; si desde ahí se abre un formulario, al cerrarlo se vuelve al panel: `volverA`)
//   publicarAbierto -> hoja inferior "¿Qué querés publicar?" (solo con sesión iniciada)
//
// Capas (de abajo hacia arriba): cabecera y barra inferior z-50 · fondo oscuro de la hoja de publicar z-[60]
//        · hoja de publicar z-[70] (siempre ENCIMA de su fondo) · hojas SOS/colectivos z-[70]
//        · formularios a pantalla completa z-[80] (el Home no se dibuja mientras están abiertos).
// Clase .hide-scrollbar: se define abajo en un <style>. En tu proyecto pasala a index.css y borrá el <style>.

/* ═════════ CATEGORÍAS ═════════
   `claves` = palabras que la gente escribe en el buscador ("auto" -> Mecánicos). */
const GRUPOS_SERVICIOS = [
  { nombre: 'Hogar', categorias: [
    { slug: 'plomeros', nombre: 'Plomeros', Icono: Wrench, claves: ['plomero', 'plomeria', 'agua', 'caneria', 'destapacion'] },
    { slug: 'electricistas', nombre: 'Electricistas', Icono: PlugZap, claves: ['electricista', 'luz', 'electricidad', 'tablero'] },
    { slug: 'albaniles', nombre: 'Albañiles', Icono: Hammer, claves: ['albanil', 'construccion', 'obra', 'revoque'] },
    { slug: 'pintores', nombre: 'Pintores', Icono: PaintRoller, claves: ['pintor', 'pintura'] },
    { slug: 'carpinteria', nombre: 'Carpintería', Icono: Ruler, claves: ['carpintero', 'madera', 'muebles'] },
    { slug: 'jardineria', nombre: 'Jardinería', Icono: Leaf, claves: ['jardinero', 'jardin', 'poda', 'cesped'] },
    { slug: 'gasistas', nombre: 'Gasistas', Icono: Flame, claves: ['gasista', 'gas', 'estufa', 'calefon'] },
    { slug: 'limpieza', nombre: 'Limpieza', Icono: Sparkles, claves: ['limpiar', 'domestica', 'casa'] },
  ] },
  { nombre: 'Vehículos', categorias: [
    { slug: 'mecanicos', nombre: 'Mecánicos', Icono: Car, claves: ['mecanico', 'auto', 'coche', 'moto', 'taller'] },
    { slug: 'fletes', nombre: 'Fletes', Icono: Truck, claves: ['flete', 'mudanza', 'camion', 'transporte'] },
    { slug: 'gomeria', nombre: 'Gomería', Icono: CircleDot, claves: ['gomero', 'cubierta', 'neumatico', 'auto'] },
    { slug: 'lavadero', nombre: 'Lavadero', Icono: Droplets, claves: ['lavado', 'auto'] },
  ] },
  { nombre: 'Educación', categorias: [
    { slug: 'profesores', nombre: 'Profesores', Icono: GraduationCap, claves: ['profe', 'profesor', 'clases', 'particular'] },
    { slug: 'apoyo-escolar', nombre: 'Apoyo escolar', Icono: BookOpen, claves: ['escuela', 'tarea', 'primaria'] },
    { slug: 'idiomas', nombre: 'Idiomas', Icono: Languages, claves: ['ingles', 'idioma', 'frances'] },
  ] },
  { nombre: 'Belleza y salud', categorias: [
    { slug: 'peluquerias', nombre: 'Peluquerías', Icono: Scissors, claves: ['peluquero', 'peluquera', 'corte', 'pelo'] },
    { slug: 'manicuria', nombre: 'Manicuría', Icono: Hand, claves: ['unas', 'manicura', 'belleza'] },
    { slug: 'kinesiologia', nombre: 'Kinesiología', Icono: HeartPulse, claves: ['kinesiologo', 'masajes', 'rehabilitacion'] },
  ] },
  { nombre: 'Comida y compras', categorias: [
    { slug: 'delivery', nombre: 'Delivery', Icono: Bike, claves: ['reparto', 'cadete', 'pedidos'] },
    { slug: 'viandas', nombre: 'Viandas', Icono: UtensilsCrossed, claves: ['comida', 'almuerzo', 'menu'] },
    { slug: 'panaderia', nombre: 'Panadería y tortas', Icono: Cake, claves: ['pan', 'tortas', 'facturas', 'pastelero'] },
  ] },
  { nombre: 'Otros servicios', categorias: [
    { slug: 'costura', nombre: 'Costura', Icono: Shirt, claves: ['costurera', 'arreglos', 'ropa'] },
    { slug: 'fotografia', nombre: 'Fotografía', Icono: Camera, claves: ['fotografo', 'fotos', 'eventos'] },
    { slug: 'mascotas', nombre: 'Mascotas', Icono: PawPrint, claves: ['veterinario', 'perro', 'gato', 'paseador'] },
  ] },
];

const GRUPOS_CLASIFICADOS = [
  { nombre: 'Vehículos', categorias: [
    { slug: 'vehiculos', nombre: 'Vehículos', Icono: Car, claves: ['auto', 'autos', 'camioneta', 'moto', 'motos', 'bici', 'bicicleta', 'rodado'] },
    { slug: 'repuestos', nombre: 'Repuestos', Icono: Wrench, claves: ['repuesto', 'cubierta', 'bateria', 'accesorio'] },
  ] },
  { nombre: 'Hogar', categorias: [
    { slug: 'muebles', nombre: 'Muebles', Icono: Armchair, claves: ['mesa', 'silla', 'sillon', 'cama', 'ropero', 'placard'] },
    { slug: 'electrodomesticos', nombre: 'Electrodomésticos', Icono: Refrigerator, claves: ['heladera', 'lavarropas', 'cocina', 'microondas'] },
    { slug: 'herramientas', nombre: 'Herramientas', Icono: Hammer, claves: ['taladro', 'amoladora', 'bosch', 'herramienta'] },
    { slug: 'jardin', nombre: 'Jardín', Icono: Leaf, claves: ['planta', 'maceta', 'cortadora'] },
  ] },
  { nombre: 'Moda', categorias: [
    { slug: 'ropa', nombre: 'Ropa', Icono: Shirt, claves: ['campera', 'remera', 'pantalon', 'vestido', 'abrigo'] },
    { slug: 'calzado', nombre: 'Calzado', Icono: Footprints, claves: ['zapatillas', 'botas', 'zapatos'] },
    { slug: 'accesorios', nombre: 'Accesorios', Icono: Watch, claves: ['reloj', 'cartera', 'mochila', 'lentes'] },
  ] },
  { nombre: 'Tecnología', categorias: [
    { slug: 'electronica', nombre: 'Electrónica', Icono: Tv, claves: ['tele', 'televisor', 'smart', 'consola', 'notebook', 'compu'] },
    { slug: 'celulares', nombre: 'Celulares', Icono: Smartphone, claves: ['celular', 'telefono', 'iphone', 'samsung'] },
  ] },
  { nombre: 'Otros', categorias: [
    { slug: 'deportes', nombre: 'Deportes', Icono: Dumbbell, claves: ['pesas', 'pelota', 'gimnasio'] },
    { slug: 'juguetes', nombre: 'Juguetes', Icono: Puzzle, claves: ['juego', 'nene', 'bebe'] },
    { slug: 'varios', nombre: 'Varios', Icono: Package, claves: ['otros', 'usado'] },
  ] },
];

// Arma, para cada módulo, los índices que usa el Home. La 8.ª celda de la grilla siempre es "Ver todas".
const armarCatalogo = (grupos, slugsPopulares) => {
  const categorias = grupos.flatMap((g) => g.categorias.map((c) => ({ ...c, grupo: g.nombre })));
  const porSlug = Object.fromEntries(categorias.map((c) => [c.slug, c]));
  return { grupos, porSlug, populares: slugsPopulares.map((s) => porSlug[s]).filter(Boolean) };
};

/* ═════════ CONFIGURACIÓN POR PESTAÑA ═════════ */
const SECCIONES = {
  servicios: {
    ...armarCatalogo(GRUPOS_SERVICIOS, ['plomeros', 'electricistas', 'albaniles', 'mecanicos', 'profesores', 'peluquerias', 'delivery']),
    placeholder: '¿Qué servicio buscás? (ej. plomero, auto...)',
    tituloTodos: 'Todos los servicios',
    unidad: { singular: 'servicio', plural: 'servicios' },
    vacioCategoria: 'Todavía no hay nadie en esta categoría. ¿Trabajás de esto? Tocá Publicar para sumarte gratis.',
  },
  clasificados: {
    ...armarCatalogo(GRUPOS_CLASIFICADOS, ['vehiculos', 'ropa', 'electronica', 'muebles', 'deportes', 'herramientas', 'varios']),
    placeholder: '¿Qué estás buscando comprar?',
    tituloTodos: 'Todos los artículos',
    unidad: { singular: 'artículo', plural: 'artículos' },
    vacioCategoria: 'Todavía no hay artículos en esta categoría. ¿Tenés algo para vender? Tocá Publicar.',
  },
};

/* ═════════ DATOS DE EJEMPLO (reemplazar por la API) ═════════ */
const FARMACIA_HOY = { nombre: 'Farmacia Central', direccion: 'Av. San Martín 120', telefono: '+543525400000' };

const EMERGENCIAS = [
  { nombre: 'Policía', telefono: '101' },
  { nombre: 'Dispensario', telefono: '+543525411111' },
  { nombre: 'Bomberos', telefono: '100' },
];

const COLECTIVOS = {
  entrada: [{ hora: '07:10', origen: 'Córdoba' }, { hora: '13:40', origen: 'Córdoba' }, { hora: '19:25', origen: 'San Francisco' }],
  salida: [{ hora: '06:30', destino: 'Córdoba' }, { hora: '12:15', destino: 'Córdoba' }, { hora: '18:00', destino: 'San Francisco' }],
};

const foto = (color) =>
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="%23${color}"/></svg>`;

// Imagen cuadrada de relleno con una etiqueta (solo para el mock; en producción van las fotos reales).
const placeholder = (color, texto) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#${color}"/>` +
    `<text x="50%" y="50%" fill="white" font-family="sans-serif" font-size="34" font-weight="bold" text-anchor="middle" dominant-baseline="middle">${texto}</text></svg>`,
  )}`;

// imagen y condiciones son opcionales (b2 no tiene ninguno de los dos).
const PATROCINIOS = [
  { id: 'b1', activo: true, vence: '2026-12-31', anunciante: 'Ferretería Centro', titulo: 'Todo para tu instalación', detalle: 'Nombrando a Red Trejo',
    etiqueta: '15%', sub: 'OFF', whatsapp: '3525400123', imagen: foto('0f766e'),
    descripcion: 'Presentá este cupón en caja y obtené 15% de descuento en materiales de plomería, electricidad y pintura. Incluye asesoramiento gratuito para tu instalación.',
    condiciones: 'Válido nombrando a Red Trejo. No acumulable con otras promociones. Hasta agotar stock.' },
  { id: 'b2', activo: true, vence: '2026-12-15', anunciante: 'Panadería La Espiga', titulo: 'Facturas recién horneadas', detalle: 'Todos los martes',
    etiqueta: '2x1', sub: 'martes', whatsapp: '3525400456',
    descripcion: 'Los martes llevás dos docenas de facturas y pagás una. Pedidos por WhatsApp hasta las 9 para retirar calentitas.' },
  { id: 'b3', activo: true, vence: '2026-11-30', anunciante: 'Kiosco Don Pepe', titulo: 'Recargas y librería', detalle: 'Lunes a sábados',
    etiqueta: '10%', sub: 'OFF', whatsapp: '3525400789',
    descripcion: 'Descuento en artículos de librería y útiles escolares durante toda la semana.',
    condiciones: 'Solo en compras en el local.' },
];

// ── Módulo SERVICIOS ──
// Teléfonos de ejemplo: área + número, sin 0 ni 15. Verificá el código de área real del pueblo.
// Los gratuitos 9 y 11 vienen con datos incompletos a propósito (sin teléfono / sin calificaciones).
const datosServicios = [
  { id: 1, activo: true, categoriaSlug: 'plomeros', nombre: 'Gómez Instalaciones', telefono: '3525418899', whatsapp: '3525418899', plan: 'premium',
    verificado: true, promedio: 4.7, totalVotos: 31, horarios: 'Lun a Vie 8 a 18 · Sáb 8 a 12',
    descripcion: 'Instalaciones de agua y gas, destapaciones y reparaciones. Trabajo en el pueblo y zona rural, con presupuesto sin cargo.',
    fotos: [foto('0f766e'), foto('b45309'), foto('1e293b')],
    comentarios: [
      { id: 'c1', nombre: 'María P.', calificacion: 5, texto: 'Vino el mismo día y arregló la pérdida de la cocina. Muy prolijo y puntual.', fecha: '2026-11-02' },
      { id: 'c2', nombre: 'Jorge R.', calificacion: 5, texto: 'Excelente trabajo en la instalación del termotanque. Lo recomiendo.', fecha: '2026-10-20' },
      { id: 'c3', nombre: 'Analía S.', calificacion: 4, texto: 'Buen servicio, tardó un poco en venir pero todo quedó perfecto.', fecha: '2026-09-28' },
    ] },
  { id: 2, activo: true, categoriaSlug: 'electricistas', nombre: 'Luz y Fuerza Trejo', telefono: '3525467788', whatsapp: '3525467788', plan: 'premium',
    verificado: true, promedio: 4.9, totalVotos: 18, horarios: 'Todos los días 7 a 20',
    descripcion: 'Instalaciones domiciliarias, tableros y urgencias eléctricas las 24 horas.', fotos: [foto('b45309'), foto('0f766e')],
    comentarios: [
      { id: 'c4', nombre: 'Carlos D.', calificacion: 5, texto: 'Me salvó un domingo a la noche cuando se fue la luz de toda la casa.', fecha: '2026-10-11' },
    ] },
  { id: 3, activo: true, categoriaSlug: 'peluquerias', nombre: 'Estilo Sol', telefono: '3525499001', whatsapp: '3525499001', plan: 'premium',
    verificado: false, promedio: 4.5, totalVotos: 22, horarios: 'Mar a Sáb 9 a 19',
    descripcion: 'Cortes, color y peinados. Con turno previo.', fotos: [foto('1e293b')] },
  { id: 4, activo: true, categoriaSlug: 'plomeros', nombre: 'Ricardo Gómez', telefono: '3525412233', plan: 'gratuito', promedio: 3.8, totalVotos: 12,
    comentarios: [
      { id: 'c5', nombre: 'Lucas T.', calificacion: 4, texto: 'Cumplió con lo pactado.', fecha: '2026-08-15' },
      { id: 'c6', nombre: 'Vecina del centro', calificacion: 3, texto: 'Hizo el arreglo pero hubo que llamarlo dos veces.', fecha: '2026-07-03' },
    ] },
  { id: 5, activo: true, categoriaSlug: 'plomeros', nombre: 'Daniel Ferreyra', telefono: '3525456677', plan: 'gratuito', promedio: 4.2, totalVotos: 5 },
  { id: 6, activo: true, categoriaSlug: 'electricistas', nombre: 'Marcelo Paz', telefono: '3525433445', plan: 'gratuito', promedio: 0, totalVotos: 0 },
  { id: 7, activo: true, categoriaSlug: 'profesores', nombre: 'Lucía Montenegro', telefono: '3525422110', plan: 'gratuito', promedio: 5, totalVotos: 3,
    descripcion: 'Clases particulares de matemática y física para secundaria.' },
  { id: 8, activo: true, categoriaSlug: 'albaniles', nombre: 'Hnos. Sosa', telefono: '3525477123', plan: 'gratuito', promedio: 4.4, totalVotos: 9 },
  { id: 9, activo: true, categoriaSlug: 'pintores', nombre: 'Julián Rivarola', plan: 'gratuito', promedio: 4.0, totalVotos: 4 },
  { id: 10, activo: true, categoriaSlug: 'mecanicos', nombre: 'Taller El Pibe', telefono: '3525455321', plan: 'gratuito', promedio: 4.6, totalVotos: 14,
    descripcion: 'Mecánica general, frenos y service de autos y motos.' },
  { id: 11, activo: true, categoriaSlug: 'fletes', nombre: 'Fletes Aguirre', plan: 'gratuito' },
  // Publicado por el usuario de prueba (aparece en Perfil > Mis Servicios al iniciar sesión)
  { id: 12, activo: true, categoriaSlug: 'carpinteria', nombre: 'Carpintería Pérez', telefono: '3525411122', plan: 'gratuito',
    promedio: 0, totalVotos: 0, horarios: 'Lun a Vie 9 a 17', propietario: 'Usuario de Prueba',
    descripcion: 'Muebles a medida, placares y reparaciones.' },
];

// ── Módulo CLASIFICADOS (compra / venta entre vecinos) ──
// Precios en pesos, de ejemplo. El 105 no tiene descripción y el 106 no tiene foto, a propósito.
const datosClasificados = [
  { id: 101, activo: true, categoriaSlug: 'vehiculos', titulo: 'Fiat Palio 1.4 Attractive 2012', precio: 8900000, estado: 'usado', barrio: 'Barrio Centro',
    imagen: placeholder('1e293b', 'Fiat Palio'), vendedor: 'Roberto F.', whatsapp: '3525455001', fecha: '2026-11-12',
    descripcion: 'Único dueño, 120.000 km, VTV al día y papeles en regla. Acepto prueba mecánica. Se escuchan ofertas razonables.' },
  { id: 102, activo: true, categoriaSlug: 'vehiculos', titulo: 'Bicicleta mountain bike rodado 29', precio: 280000, estado: 'usado', barrio: 'Barrio Norte',
    imagen: placeholder('0f766e', 'Bicicleta'), vendedor: 'Matías G.', whatsapp: '3525455002', fecha: '2026-11-14',
    descripcion: '21 velocidades, frenos a disco. La usé poco, está impecable. Incluye candado.' },
  { id: 103, activo: true, categoriaSlug: 'ropa', titulo: 'Campera de cuero negra talle M', precio: 45000, estado: 'usado', barrio: 'Barrio Sur',
    imagen: placeholder('b45309', 'Campera'), vendedor: 'Laura S.', whatsapp: '3525455003', fecha: '2026-11-10',
    descripcion: 'Cuero vacuno, muy buen estado. Talle M, la tengo que vender porque no me queda.' },
  { id: 104, activo: true, categoriaSlug: 'muebles', titulo: 'Mesa de comedor con 4 sillas', precio: 150000, estado: 'usado', barrio: 'Barrio Centro',
    imagen: placeholder('475569', 'Mesa y sillas'), vendedor: 'Elena M.', whatsapp: '3525455004', fecha: '2026-11-08',
    descripcion: 'Madera maciza, 1,40 m. Las sillas tienen asiento tapizado. Retiro por mi domicilio.' },
  { id: 105, activo: true, categoriaSlug: 'herramientas', titulo: 'Taladro percutor Bosch 650W', precio: 95000, estado: 'nuevo', barrio: 'Barrio Las Rosas',
    imagen: placeholder('be123c', 'Taladro'), vendedor: 'Pablo D.', whatsapp: '3525455005', fecha: '2026-11-15' },
  { id: 106, activo: true, categoriaSlug: 'electronica', titulo: 'Smart TV 43" Samsung', precio: 320000, estado: 'usado', barrio: 'Barrio Norte',
    vendedor: 'Silvia R.', whatsapp: '3525455006', fecha: '2026-11-16',
    descripcion: 'Funciona perfecto, con control remoto original. Sin caja.' },
  // Publicado por el usuario de prueba (aparece en Perfil > Mis Productos al iniciar sesión)
  { id: 107, activo: true, categoriaSlug: 'jardin', titulo: 'Cortadora de césped eléctrica', precio: 65000, estado: 'usado', barrio: 'Barrio Centro',
    imagen: placeholder('15803d', 'Cortadora'), vendedor: 'Usuario de Prueba', propietario: 'Usuario de Prueba', whatsapp: '3525411122',
    fecha: '2026-11-17', descripcion: 'Funciona perfecto, la uso poco. Incluye alargue.' },
];

// ── Usuarios, dueños de cada publicación y registro de actividad (datos de ejemplo del panel de administración) ──
const USUARIOS_MOCK = [
  { id: 'u1', nombre: 'Usuario de Prueba', email: 'usuario@gmail.com', alta: '2026-09-12' },
  { id: 'u2', nombre: 'Ricardo Gómez', email: 'ricardo.gomez@gmail.com', alta: '2026-06-03' },
  { id: 'u3', nombre: 'Mariano Paz', email: 'mariano.paz@gmail.com', alta: '2026-07-21' },
  { id: 'u4', nombre: 'Sol Benítez', email: 'sol.benitez@gmail.com', alta: '2026-08-02' },
  { id: 'u5', nombre: 'Daniel Ferreyra', email: 'daniel.ferreyra@gmail.com', alta: '2026-08-15' },
  { id: 'u6', nombre: 'Lucía Montenegro', email: 'lucia.montenegro@gmail.com', alta: '2026-08-30' },
  { id: 'u7', nombre: 'Luis Sosa', email: 'luis.sosa@gmail.com', alta: '2026-09-01' },
  { id: 'u8', nombre: 'Julián Rivarola', email: 'julian.rivarola@gmail.com', alta: '2026-09-05' },
  { id: 'u9', nombre: 'Gustavo Peralta', email: 'gustavo.peralta@gmail.com', alta: '2026-09-18' },
  { id: 'u10', nombre: 'Hugo Aguirre', email: 'hugo.aguirre@gmail.com', alta: '2026-09-25' },
  { id: 'u11', nombre: 'Roberto Fernández', email: 'roberto.fernandez@gmail.com', alta: '2026-10-02' },
  { id: 'u12', nombre: 'Matías García', email: 'matias.garcia@gmail.com', alta: '2026-10-09' },
  { id: 'u13', nombre: 'Laura Sosa', email: 'laura.sosa@gmail.com', alta: '2026-10-14' },
  { id: 'u14', nombre: 'Elena Moreno', email: 'elena.moreno@gmail.com', alta: '2026-10-21' },
  { id: 'u15', nombre: 'Pablo Díaz', email: 'pablo.diaz@gmail.com', alta: '2026-11-16' },
  { id: 'u16', nombre: 'Silvia Ríos', email: 'silvia.rios@gmail.com', alta: '2026-11-19' },
].map((u) => ({ ...u, suspendido: false }));

// id de la publicación -> nombre del usuario dueño (las que ya tienen `propietario` lo conservan)
const PROPIETARIOS = {
  1: 'Ricardo Gómez', 2: 'Mariano Paz', 3: 'Sol Benítez', 4: 'Ricardo Gómez', 5: 'Daniel Ferreyra', 6: 'Mariano Paz',
  7: 'Lucía Montenegro', 8: 'Luis Sosa', 9: 'Julián Rivarola', 10: 'Gustavo Peralta', 11: 'Hugo Aguirre',
  101: 'Roberto Fernández', 102: 'Matías García', 103: 'Laura Sosa', 104: 'Elena Moreno', 105: 'Pablo Díaz', 106: 'Silvia Ríos',
};

const REGISTROS_MOCK = [
  { id: 'r1', fecha: '2026-11-19T21:14:00', texto: 'Nuevo usuario registrado: Silvia Ríos' },
  { id: 'r2', fecha: '2026-11-19T18:02:00', texto: 'Nueva reseña en Gómez Instalaciones (5★)' },
  { id: 'r3', fecha: '2026-11-19T10:40:00', texto: 'Servicio pausado: Marcelo Paz' },
  { id: 'r4', fecha: '2026-11-18T20:15:00', texto: 'Nuevo servicio publicado: Carpintería Pérez' },
  { id: 'r5', fecha: '2026-11-18T09:30:00', texto: 'Cliente Premium activado: Estilo Sol' },
  { id: 'r6', fecha: '2026-11-17T16:45:00', texto: 'Producto publicado: Cortadora de césped eléctrica' },
  { id: 'r7', fecha: '2026-11-16T12:10:00', texto: 'Nuevo usuario registrado: Pablo Díaz' },
];

const POR_PAGINA = 10;

const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const conPropietario = (x) => ({ ...x, propietario: x.propietario ?? PROPIETARIOS[x.id] });

// Texto del aviso al guardar, según sea nueva o edición y según esté activa o pausada.
const mensajeGuardado = (activo, edicion) => (edicion
  ? (activo ? 'Cambios guardados' : 'Cambios guardados · publicación pausada')
  : (activo ? 'Publicado con éxito' : 'Guardado como borrador pausado'));

// Descarta nulos, no-objetos y registros sin id/categoría antes de que lleguen a las tarjetas.
const limpiar = (lista) =>
  (Array.isArray(lista) ? lista : []).filter((p) => p && typeof p === 'object' && p.id != null && p.categoriaSlug);

// Minúsculas y sin tildes: "Albañil" y "albanil" son lo mismo para el buscador.
const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const conCategoria = (tab, item) => ({ ...item, categoria: SECCIONES[tab].porSlug[item.categoriaSlug]?.nombre ?? '' });

const textoBuscable = (tab, item) => {
  const cat = SECCIONES[tab].porSlug[item.categoriaSlug];
  const partes = tab === 'servicios'
    ? [item.nombre, item.descripcion]
    : [item.titulo, item.descripcion, item.barrio, item.estado];
  return normalizar([...partes, cat?.nombre, cat?.grupo, ...(cat?.claves ?? [])].join(' '));
};

const ESTILO_SCROLL = (
  <style>{`.hide-scrollbar{-ms-overflow-style:none;scrollbar-width:none}.hide-scrollbar::-webkit-scrollbar{display:none}`}</style>
);

/* ═════════ COMPONENTES ═════════ */

/* Hoja inferior (SOS / colectivos): contenido breve, no es una vista de detalle */
function Hoja({ titulo, onCerrar, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center" onClick={onCerrar}>
      <section role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}
               onClick={(e) => e.stopPropagation()}
               className="max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 pb-8 outline-none sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">{titulo}</h2>
          <button onClick={onCerrar} aria-label="Cerrar"
                  className="grid h-11 w-11 place-items-center rounded-full text-slate-800 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <X size={22} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function ColectivosContenido({ colectivos }) {
  const [sentido, setSentido] = useState('entrada');
  return (
    <>
      <div role="tablist" className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 text-sm font-semibold">
        {[['entrada', 'Llegan al pueblo'], ['salida', 'Salen del pueblo']].map(([id, texto]) => (
          <button key={id} role="tab" aria-selected={sentido === id} onClick={() => setSentido(id)}
                  className={`rounded-lg py-2.5 ${sentido === id ? 'bg-slate-900 text-white' : 'text-slate-700'}`}>
            {texto}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
        {(colectivos[sentido] ?? []).map((f) => (
          <li key={f.hora + (f.origen || f.destino)} className="flex items-baseline justify-between px-4 py-3">
            <span className="text-2xl font-bold tabular-nums text-slate-900">{f.hora}</span>
            <span className="text-sm text-slate-600">{sentido === 'entrada' ? `desde ${f.origen}` : `hacia ${f.destino}`}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-600">Horarios de lunes a viernes. Sábados y feriados pueden variar.</p>
    </>
  );
}

function SosContenido({ emergencias }) {
  return (
    <ul className="space-y-2">
      {emergencias.map((e) => (
        <li key={e.nombre}>
          <a href={`tel:${e.telefono}`}
             className="flex items-center justify-between rounded-xl border border-red-200 bg-white px-4 py-4 active:bg-red-50">
            <span className="font-semibold text-slate-900">{e.nombre}</span>
            <span className="flex items-center gap-2 text-lg font-bold text-red-700">
              <Phone size={18} aria-hidden /> {e.telefono.replace('+54352', '')}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/* Carrusel de publicidad: auto-play cada 4 s + deslizable a mano */
function CarruselPatrocinios({ banners, onAbrir }) {
  const pista = useRef(null);
  const pausa = useRef(false);
  const reanudarTimer = useRef(null);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const id = setInterval(() => {
      const el = pista.current;
      if (!el || pausa.current) return;
      const items = Array.from(el.children);
      // Tarjeta más cercana al centro actual -> la siguiente (y vuelve a la primera al final)
      const centro = el.scrollLeft + el.clientWidth / 2;
      let actual = 0;
      let mejor = Infinity;
      items.forEach((it, i) => {
        const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - centro);
        if (d < mejor) { mejor = d; actual = i; }
      });
      const sig = items[(actual + 1) % items.length];
      el.scrollTo({ left: Math.max(0, sig.offsetLeft + sig.offsetWidth / 2 - el.clientWidth / 2), behavior: 'smooth' });
    }, 4000);

    return () => { clearInterval(id); clearTimeout(reanudarTimer.current); };
  }, [n]);

  // Si el usuario toca o apoya el mouse, el auto-play espera 5 s antes de seguir.
  const pausar = () => { clearTimeout(reanudarTimer.current); pausa.current = true; };
  const reanudar = () => { reanudarTimer.current = setTimeout(() => { pausa.current = false; }, 5000); };

  if (!n) return null;

  return (
    <section aria-label="Comercios que auspician Red Trejo" className="pt-3">
      <div ref={pista} onTouchStart={pausar} onTouchEnd={reanudar} onMouseEnter={pausar} onMouseLeave={reanudar}
           className="relative flex overflow-x-auto snap-x snap-mandatory hide-scrollbar gap-3 px-4 pb-2">
        {banners.map((b) => (
          <button key={b.id} type="button" onClick={() => onAbrir(b)}
                  className="snap-center min-w-[85%] sm:min-w-[300px] shrink-0 flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-left shadow-sm active:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-blue-700 text-center text-white">
              <span className="text-xl font-bold leading-none">{b.etiqueta}
                <span className="mt-0.5 block text-[10px] font-medium">{b.sub}</span>
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-blue-800">Auspiciante</span>
              <span className="block truncate text-lg font-bold text-slate-900">{b.anunciante}</span>
              <span className="block truncate text-sm text-slate-700">{b.titulo}</span>
              <span className="block truncate text-xs text-slate-600">{b.detalle}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* Buscador (el texto de ayuda cambia según la pestaña) */
function Buscador({ valor, onCambio, placeholder }) {
  return (
    <div className="relative px-4 pt-3">
      <Search size={20} aria-hidden className="pointer-events-none absolute left-7 top-1/2 mt-1.5 -translate-y-1/2 text-slate-500" />
      <input type="text" value={valor} onChange={(e) => onCambio(e.target.value)}
             aria-label={placeholder} placeholder={placeholder}
             autoComplete="off" enterKeyHint="search"
             className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-11 pr-11 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600" />
      {valor && (
        <button type="button" onClick={() => onCambio('')} aria-label="Borrar búsqueda"
                className="absolute right-5 top-1/2 mt-1.5 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-slate-600 active:bg-gray-100">
          <X size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}

/* Grilla de populares (7 + "Ver todas") */
function GrillaPopulares({ populares, seleccionada, onSeleccionar, onVerTodas }) {
  const base = 'flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border px-1 py-3 text-center active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';
  return (
    <nav aria-label="Categorías populares" className="px-4 pt-3">
      <ul className="grid grid-cols-4 gap-2">
        {populares.map((c) => {
          const Icono = c.Icono;
          const activa = seleccionada === c.slug;
          return (
            <li key={c.slug}>
              <button type="button" aria-pressed={activa} onClick={() => onSeleccionar(c.slug)}
                      className={`${base} ${activa ? 'border-black bg-black text-white' : 'border-gray-200 bg-white text-slate-800'}`}>
                <Icono size={22} aria-hidden />
                <span className="break-words text-xs font-medium leading-tight">{c.nombre}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={onVerTodas} className={`${base} border-slate-800 bg-white text-slate-900`}>
            <LayoutGrid size={22} aria-hidden />
            <span className="text-xs font-semibold leading-tight">Ver todas</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

/* Barra de navegación inferior fija. Solo se dibuja en el Home: las demás vistas tienen su propia barra. */
function BarraInferior({ tabActivo, onTab, onPublicar }) {
  const boton = 'flex flex-1 flex-col items-center gap-1 whitespace-nowrap px-1 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';
  const tab = (id, Icono, texto) => {
    const activo = tabActivo === id;
    return (
      <button type="button" onClick={() => onTab(id)} aria-current={activo ? 'page' : undefined}
              className={`${boton} ${activo ? 'text-blue-700' : 'text-slate-600'}`}>
        <Icono size={24} aria-hidden strokeWidth={activo ? 2.5 : 2} />
        {texto}
      </button>
    );
  };

  return (
    <nav aria-label="Navegación principal"
         className="fixed bottom-0 w-full bg-white border-t border-gray-200 z-50 flex justify-around py-3"
         style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      {tab('servicios', Briefcase, 'Servicios')}
      {tab('clasificados', Tag, 'Compra / Venta')}
      <button type="button" onClick={onPublicar} className={`${boton} text-blue-700`}>
        <span className="grid h-6 w-10 place-items-center rounded-full bg-blue-600 text-white">
          <Plus size={20} aria-hidden strokeWidth={3} />
        </span>
        Publicar
      </button>
      {tab('perfil', User, 'Perfil')}
    </nav>
  );
}

/* Hoja inferior "¿Qué querés publicar?" (con sesión iniciada).
   Fondo oscuro z-[60] (cierra al tocar afuera) y hoja z-[70]: la hoja siempre queda por encima y recibe los toques. */
function HojaPublicar({ onElegir, onCerrar }) {
  useEffect(() => {
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  const opcion = 'flex w-full items-center gap-4 rounded-2xl border-2 border-slate-900 bg-white p-4 text-left active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[60]" onClick={onCerrar} aria-hidden />
      <section role="dialog" aria-modal="true" aria-label="¿Qué querés publicar?"
               className="fixed bottom-0 w-full bg-white rounded-t-2xl z-[70] p-6">
        <div className="mx-auto max-w-md space-y-3" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="mx-auto h-1.5 w-10 rounded-full bg-gray-300" aria-hidden />
          <h2 className="pb-1 text-center text-xl font-bold text-slate-900">¿Qué querés publicar?</h2>

          <button type="button" onClick={() => onElegir('servicio')} autoFocus className={opcion}>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-900 text-white">
              <Wrench size={26} aria-hidden />
            </span>
            <span>
              <span className="block text-lg font-bold text-slate-900">Ofrecer un Servicio</span>
              <span className="block text-sm text-slate-600">Tu oficio o profesión. Es gratis.</span>
            </span>
          </button>

          <button type="button" onClick={() => onElegir('producto')} className={opcion}>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-blue-600 text-white">
              <Package size={26} aria-hidden />
            </span>
            <span>
              <span className="block text-lg font-bold text-slate-900">Vender un Producto</span>
              <span className="block text-sm text-slate-600">Algo que ya no usás: autos, ropa, muebles...</span>
            </span>
          </button>

          <button type="button" onClick={onCerrar}
                  className="w-full rounded-xl py-3 font-semibold text-slate-700 active:bg-gray-100">
            Cancelar
          </button>
        </div>
      </section>
    </>
  );
}

/* ═════════ HOME ═════════ */
export default function Home() {
  const [usuario, setUsuario] = useState(() => {
    try {
      const guardado = localStorage.getItem('redtrejo_usuario');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });
  const [tabActivo, setTabActivo] = useState('servicios');
  const [vistaActual, setVistaActual] = useState(null);
  const [panel, setPanel] = useState(null);
  const [publicarAbierto, setPublicarAbierto] = useState(false);
  const [avisoPerfil, setAvisoPerfil] = useState('');
  const [toast, setToast] = useState('');
  const [filtros, setFiltros] = useState({
    servicios: { categoria: null, busqueda: '' },
    clasificados: { categoria: null, busqueda: '' },
  });
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [profesionales, setProfesionales] = useState([]);
  const [clasificados, setClasificados] = useState([]);

  // Estado de la plataforma
  const [volverA, setVolverA] = useState(null);
  const [admin, setAdmin] = useState({ tab: 'resumen', usuarioId: null, busqueda: '' });
  const [usuarios, setUsuarios] = useState([]);
  const [patrocinios, setPatrocinios] = useState([]);
  const [registros, setRegistros] = useState([]);

  const cargarDatosAdmin = async () => {
    try {
      const data = await api.obtenerDatosAdmin();
      setUsuarios(data.usuarios ?? []);
      setProfesionales(
        (data.profesionales ?? []).map((p) => ({
          ...p,
          disponibilidad: typeof p.disponibilidad === 'string' ? JSON.parse(p.disponibilidad) : p.disponibilidad,
        }))
      );
      setClasificados((data.clasificados ?? []).map((c) => ({ ...c, propietario: c.vendedor })));
      setPatrocinios(data.patrocinios ?? []);
      setRegistros(data.registros ?? []);
    } catch (err) {
      console.error('Error cargando datos de admin:', err);
      setToast('No se pudieron cargar los datos de administración');
    }
  };
  const [farmacia, setFarmacia] = useState(null);
  const [colectivos, setColectivos] = useState({ entrada: [], salida: [] });
  const [emergencias, setEmergencias] = useState([]);
  const centinela = useRef(null);
  const scrollGuardado = useRef(0);
  const scrollAdmin = useRef(0);

  // Carga inicial desde tu servidor Spring Boot -> MySQL (Aiven)
  useEffect(() => {
    async function cargarTodo() {
      try {
        const [pueblo, banners, profs, clas] = await Promise.all([
          api.obtenerPueblo(),
          api.obtenerBanners(),
          api.obtenerProfesionales(),
          api.obtenerClasificados(),
        ]);
        if (pueblo?.farmacia) setFarmacia(pueblo.farmacia);
        if (pueblo?.colectivos) setColectivos(pueblo.colectivos);
        if (pueblo?.emergencias) setEmergencias(pueblo.emergencias);
        setPatrocinios(banners);
        setProfesionales(
          profs.map((p) => ({
            ...p,
            disponibilidad: typeof p.disponibilidad === 'string' ? JSON.parse(p.disponibilidad) : p.disponibilidad,
          }))
        );
        setClasificados(clas.map((c) => ({ ...c, propietario: c.vendedor })));
      } catch (err) {
        console.error('Error cargando datos desde Spring Boot:', err);
        setToast('No se pudo conectar con el servidor Java');
      }
    }
    cargarTodo();
  }, []);

  const tabDatos = tabActivo === 'clasificados' ? 'clasificados' : 'servicios';
  const seccion = SECCIONES[tabDatos];
  const { categoria: categoriaSel, busqueda } = filtros[tabDatos];
  const setFiltro = (parche) => setFiltros((f) => ({ ...f, [tabDatos]: { ...f[tabDatos], ...parche } }));
  const esPerfil = tabActivo === 'perfil';

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const registrar = (texto) =>
    setRegistros((l) => [{ id: `r${Date.now()}${Math.random()}`, fecha: new Date().toISOString(), texto }, ...l].slice(0, 50));

  const datosVista = useMemo(() => {
    if (!vistaActual) return null;
    const { tipo, id } = vistaActual;
    if (tipo === 'categorias' || tipo === 'admin') return {};
    if (tipo === 'form-servicio') return id == null ? {} : (profesionales.find((x) => x.id === id) ?? null);
    if (tipo === 'form-producto') return id == null ? {} : (clasificados.find((x) => x.id === id) ?? null);
    if (tipo === 'publicidad') return patrocinios.find((x) => x.id === id) ?? null;
    if (tipo === 'clasificado') {
      const c = clasificados.find((x) => x.id === id);
      return c ? conCategoria('clasificados', c) : null;
    }
    const p = profesionales.find((x) => x.id === id);
    return p ? conCategoria('servicios', p) : null;
  }, [vistaActual, profesionales, clasificados, patrocinios]);
  const enOtraVista = Boolean(vistaActual && datosVista);

  const abrir = async (tipo, id) => {
    scrollGuardado.current = window.scrollY;
    setVistaActual({ tipo, id });
    if (tipo === 'profesional' && id != null) {
      try {
        const detalle = await api.obtenerProfesional(id);
        setProfesionales((lista) =>
          lista.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...detalle,
                  disponibilidad:
                    typeof detalle.disponibilidad === 'string'
                      ? JSON.parse(detalle.disponibilidad)
                      : detalle.disponibilidad,
                }
              : p
          )
        );
      } catch (err) {
        console.error('Error cargando detalle del profesional:', err);
      }
    }
  };

  const cerrarVista = () => {
    if (volverA === 'admin') { setVolverA(null); setVistaActual({ tipo: 'admin' }); }
    else setVistaActual(null);
  };
  const volver = cerrarVista;

  const abrirAdmin = () => {
    scrollGuardado.current = window.scrollY;
    scrollAdmin.current = 0;
    setAdmin((a) => ({ ...a, usuarioId: null }));
    setVistaActual({ tipo: 'admin' });
    cargarDatosAdmin();
  };
  const abrirDesdeAdmin = (tipo, id) => {
    scrollAdmin.current = window.scrollY;
    setVolverA('admin');
    setVistaActual({ tipo, id });
  };

  useLayoutEffect(() => {
    if (!enOtraVista) window.scrollTo(0, scrollGuardado.current);
    else if (vistaActual.tipo === 'admin') window.scrollTo(0, scrollAdmin.current);
    else window.scrollTo(0, 0);
  }, [enOtraVista, vistaActual]);

  const cambiarTab = (tab) => {
    if (tab === tabActivo) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    scrollGuardado.current = 0;
    setTabActivo(tab);
    setVisibles(POR_PAGINA);
    if (tab !== 'perfil') setAvisoPerfil('');
    window.scrollTo(0, 0);
  };

  const irAPerfil = (aviso = '') => {
    setPublicarAbierto(false);
    scrollGuardado.current = 0;
    setVistaActual(null);
    setAvisoPerfil(aviso);
    setTabActivo('perfil');
    window.scrollTo(0, 0);
  };

  /* ── Autenticación real con Google + JWT ── */
  const iniciarSesion = async (credential) => {
    try {
      const data = await api.loginGoogle(credential);
      localStorage.setItem('redtrejo_token', data.token);
      localStorage.setItem('redtrejo_usuario', JSON.stringify(data.usuario));
      setUsuario(data.usuario);
      setAvisoPerfil('');
      setToast(`¡Hola, ${data.usuario.nombre}!`);
      if (data.usuario.esAdmin) {
        cargarDatosAdmin();
      }
    } catch (err) {
      console.error(err);
      setToast('No se pudo iniciar sesión con Google');
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem('redtrejo_token');
    localStorage.removeItem('redtrejo_usuario');
    setUsuario(null);
    setPublicarAbierto(false);
  };

  const alPublicar = () => {
    if (!usuario) { irAPerfil('Para publicar necesitás iniciar sesión.'); return; }
    setPublicarAbierto(true);
  };
  const elegirTipo = (clase) => {
    setPublicarAbierto(false);
    abrir(clase === 'servicio' ? 'form-servicio' : 'form-producto');
  };

  /* ── Guardar en Java (Spring Boot -> Aiven) ── */
  const guardarServicio = async (v, id) => {
    const payload = {
      usuarioId: usuario?.id ?? 1,
      categoriaSlug: v.categoriaSlug,
      nombre: v.nombre,
      telefono: v.telefono,
      whatsapp: v.telefono,
      descripcion: v.descripcion || null,
      direccion: v.direccion || null,
      horarios: v.horarios || null,
      disponibilidad: v.disponibilidad ? JSON.stringify(v.disponibilidad) : null,
      urgencias24: Boolean(v.urgencias24),
      interesPremium: Boolean(v.interesPremium),
      activo: Boolean(v.activo),
      fotos: v.foto ? [v.foto] : [],
    };
    try {
      const guardado = id != null
        ? await api.editarProfesional(id, payload)
        : await api.crearProfesional(payload);

      const adaptado = {
        ...guardado,
        disponibilidad: v.disponibilidad,
        fotos: v.foto ? [v.foto] : guardado.fotos ?? [],
      };

      if (id != null) setProfesionales((l) => l.map((p) => (p.id === id ? { ...p, ...adaptado } : p)));
      else setProfesionales((l) => [adaptado, ...l]);

      setToast(mensajeGuardado(v.activo, id != null));
      registrar(`${id != null ? 'Servicio editado' : 'Nuevo servicio publicado'}: ${v.nombre}`);
      cerrarVista();
    } catch {
      setToast('Error al guardar el servicio en el servidor');
    }
  };

  const guardarProducto = async (v, id) => {
    const payload = {
      usuarioId: usuario?.id ?? 1,
      categoriaSlug: v.categoriaSlug,
      titulo: v.titulo,
      precio: v.precio,
      estado: v.estado,
      descripcion: v.descripcion || null,
      whatsapp: v.telefono || null,
      activo: Boolean(v.activo),
      fotos: Array.isArray(v.fotos) ? v.fotos : [],
    };
    try {
      const guardado = id != null
        ? await api.editarClasificado(id, payload)
        : await api.crearClasificado(payload);

      const adaptado = {
        ...guardado,
        propietario: guardado.vendedor,
        imagen: v.fotos[0] || guardado.imagen,
        fotos: v.fotos.length ? v.fotos : guardado.fotos ?? [],
      };

      if (id != null) setClasificados((l) => l.map((c) => (c.id === id ? { ...c, ...adaptado } : c)));
      else setClasificados((l) => [adaptado, ...l]);

      setToast(mensajeGuardado(v.activo, id != null));
      registrar(`${id != null ? 'Producto editado' : 'Producto publicado'}: ${v.titulo}`);
      cerrarVista();
    } catch {
      setToast('Error al guardar el producto en el servidor');
    }
  };

  /* ── Perfil: lo que el usuario tiene publicado ── */
  const filasServicios = useMemo(() => (!usuario ? [] : profesionales
    .filter((p) => p.propietario === usuario.nombre)
    .map((p) => {
      const cat = SECCIONES.servicios.porSlug[p.categoriaSlug];
      return { id: p.id, titulo: p.nombre || 'Sin nombre', detalle: cat?.nombre ?? '',
               imagen: Array.isArray(p.fotos) ? p.fotos[0] : undefined, Icono: cat?.Icono, esGratis: p.plan !== 'premium',
               activo: p.activo === true };
    })),
  [usuario, profesionales]);

  const filasProductos = useMemo(() => (!usuario ? [] : clasificados
    .filter((c) => c.propietario === usuario.nombre)
    .map((c) => ({ id: c.id, titulo: c.titulo || 'Sin título',
                   detalle: `${formatearPrecio(c.precio)}${c.estado ? ` · ${c.estado === 'nuevo' ? 'Nuevo' : 'Usado'}` : ''}`,
                   imagen: c.imagen ?? (Array.isArray(c.fotos) ? c.fotos[0] : undefined),
                   Icono: SECCIONES.clasificados.porSlug[c.categoriaSlug]?.Icono, activo: c.activo === true }))),
  [usuario, clasificados]);

  const alternarActivo = async (clase, id) => {
    const actual = (clase === 'servicio' ? profesionales : clasificados).find((x) => x.id === id);
    const nuevoValor = !actual?.activo;
    try {
      if (clase === 'servicio') {
        await api.cambiarActivoProfesional(id, nuevoValor);
        setProfesionales((l) => l.map((x) => (x.id === id ? { ...x, activo: nuevoValor } : x)));
      } else {
        await api.cambiarActivoClasificado(id, nuevoValor);
        setClasificados((l) => l.map((x) => (x.id === id ? { ...x, activo: nuevoValor } : x)));
      }
      setToast(nuevoValor ? 'Publicación activada: ya se ve en Red Trejo' : 'Publicación pausada: ya no se ve en Red Trejo');
      registrar(`${clase === 'servicio' ? 'Servicio' : 'Producto'} ${nuevoValor ? 'activado' : 'pausado'}: ${actual?.nombre ?? actual?.titulo ?? ''}`);
    } catch {
      setToast('Error al cambiar el estado en el servidor');
    }
  };

  const editarPublicacion = (clase, id) => abrir(clase === 'servicio' ? 'form-servicio' : 'form-producto', id);

  const eliminarPublicacion = async (clase, id) => {
    const quitada = (clase === 'servicio' ? profesionales : clasificados).find((x) => x.id === id);
    try {
      if (clase === 'servicio') {
        await api.eliminarProfesional(id);
        setProfesionales((l) => l.filter((p) => p.id !== id));
      } else {
        await api.eliminarClasificado(id);
        setClasificados((l) => l.filter((c) => c.id !== id));
      }
      registrar(`${clase === 'servicio' ? 'Servicio' : 'Producto'} eliminado: ${quitada?.nombre ?? quitada?.titulo ?? ''}`);
      setToast('Publicación eliminada');
    } catch {
      setToast('Error al eliminar en el servidor');
    }
  };

  /* ── Filtros del Home ── */
  const seleccionar = (slug) => {
    setFiltro({ categoria: slug === null || categoriaSel === slug ? null : slug });
    setVisibles(POR_PAGINA);
  };

  const elegirDesdeTodas = (slug) => {
    scrollGuardado.current = 0;
    setFiltro({ categoria: slug });
    setVisibles(POR_PAGINA);
    setVistaActual(null);
  };

  const cambiarBusqueda = (texto) => { setFiltro({ busqueda: texto }); setVisibles(POR_PAGINA); };

  const itemsTab = useMemo(() => {
    const suspendidos = new Set(usuarios.filter((u) => u.suspendido).map((u) => u.nombre));
    return (tabDatos === 'servicios' ? profesionales : clasificados)
      .filter((it) => it.activo === true && !suspendidos.has(it.propietario));
  }, [tabDatos, profesionales, clasificados, usuarios]);

  const patrociniosVisibles = patrocinios.filter((b) => b.activo !== false && (!b.vence || b.vence >= hoyLocal()));

  const filtrados = useMemo(() => {
    const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
    const base = itemsTab.filter((it) => {
      if (categoriaSel && it.categoriaSlug !== categoriaSel) return false;
      if (palabras.length === 0) return true;
      const texto = textoBuscable(tabDatos, it);
      return palabras.every((w) => texto.includes(w));
    });
    return [...base].sort(tabDatos === 'servicios'
      ? (a, b) => (b.plan === 'premium') - (a.plan === 'premium') || (b.promedio ?? 0) - (a.promedio ?? 0)
      : (a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
  }, [itemsTab, tabDatos, categoriaSel, busqueda]);

  const conteos = useMemo(() => {
    const c = {};
    itemsTab.forEach((it) => { c[it.categoriaSlug] = (c[it.categoriaSlug] ?? 0) + 1; });
    return c;
  }, [itemsTab]);

  const hayMas = filtrados.length > visibles;
  useEffect(() => {
    if (enOtraVista || esPerfil || !hayMas || !centinela.current) return undefined;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setVisibles((v) => v + POR_PAGINA),
      { rootMargin: '200px' },
    );
    io.observe(centinela.current);
    return () => io.disconnect();
  }, [enOtraVista, esPerfil, hayMas, visibles]);

  /* ── Reseñas reales en Spring Boot ── */
  const agregarResena = async (id, { nombre, calificacion, texto }) => {
    const res = await api.agregarResena(id, { usuarioId: usuario?.id ?? 1, nombre, calificacion, texto });
    registrar(`Nueva reseña en ${profesionales.find((p) => p.id === id)?.nombre ?? 'un servicio'} (${calificacion}★)`);
    setProfesionales((lista) =>
      lista.map((p) => {
        if (p.id !== id) return p;
        const nueva = {
          id: res.id,
          nombre: String(nombre ?? '').trim() || 'Vecino anónimo',
          calificacion,
          texto: String(texto ?? '').trim(),
          fecha: new Date().toISOString().slice(0, 10),
        };
        return {
          ...p,
          promedio: res.promedio,
          totalVotos: res.totalVotos,
          comentarios: [nueva, ...(Array.isArray(p.comentarios) ? p.comentarios : [])],
        };
      })
    );
  };

  
  /* ── Acciones del panel de administración (conectadas a Spring Boot -> Aiven) ── */
  const alternarPremium = async (id) => {
    try {
      const res = await api.alternarPremium(id);
      setProfesionales((l) =>
        l.map((x) => (x.id === id ? { ...x, plan: res.plan, verificado: res.verificado } : x))
      );
      setToast(res.verificado ? 'Premium y verificado activados' : 'Premium quitado');
      cargarDatosAdmin();
    } catch {
      setToast('Error al actualizar el plan Premium');
    }
  };

  const alternarSuspension = async (idUsuario) => {
    try {
      const res = await api.alternarSuspension(idUsuario);
      setUsuarios((l) =>
        l.map((x) => (x.id === idUsuario ? { ...x, suspendido: res.suspendido } : x))
      );
      setToast(res.suspendido ? 'Cuenta suspendida: sus publicaciones se ocultaron' : 'Cuenta reactivada');
      cargarDatosAdmin();
    } catch {
      setToast('Error al cambiar el estado de la cuenta');
    }
  };

  const eliminarResena = async (profId, comentarioId) => {
    try {
      await api.eliminarResena(comentarioId);
      setProfesionales((l) =>
        l.map((x) =>
          x.id === profId
            ? { ...x, comentarios: (x.comentarios ?? []).filter((k) => k.id !== comentarioId) }
            : x
        )
      );
      setToast('Reseña eliminada');
      cargarDatosAdmin();
    } catch {
      setToast('Error al eliminar la reseña');
    }
  };

  const alternarPatrocinio = async (id) => {
    try {
      const res = await api.alternarBanner(id);
      setPatrocinios((l) => l.map((x) => (x.id === id ? { ...x, activo: res.activo } : x)));
      setToast(res.activo ? 'Patrocinio activado' : 'Patrocinio pausado');
      cargarDatosAdmin();
    } catch {
      setToast('Error al cambiar el estado del patrocinio');
    }
  };

  const guardarPatrocinio = async (v, id) => {
    try {
      const guardado = id != null ? await api.editarBanner(id, v) : await api.crearBanner(v);
      if (id != null) setPatrocinios((l) => l.map((x) => (x.id === id ? guardado : x)));
      else setPatrocinios((l) => [...l, guardado]);
      setToast(id != null ? 'Patrocinio actualizado' : 'Patrocinio agregado');
      cargarDatosAdmin();
    } catch {
      setToast('Error al guardar el patrocinio');
    }
  };

  const guardarFarmacia = async (v) => {
    try {
      const guardada = await api.guardarFarmacia(v);
      setFarmacia(guardada);
      setToast('Farmacia de turno actualizada');
      cargarDatosAdmin();
    } catch {
      setToast('Error al guardar la farmacia');
    }
  };

  const guardarColectivos = async (v) => {
    try {
      await api.guardarColectivos(v);
      setColectivos(v);
      setToast('Horarios de colectivos actualizados');
      cargarDatosAdmin();
    } catch {
      setToast('Error al guardar los horarios de colectivos');
    }
  };

  const guardarSos = async (v) => {
    try {
      const guardadas = await api.guardarEmergencias(v);
      setEmergencias(guardadas);
      setToast('Teléfonos S.O.S actualizados');
      cargarDatosAdmin();
    } catch {
      setToast('Error al guardar los teléfonos S.O.S');
    }
  };
  
  const accionesAdmin = {
    alternarActivo, alternarPremium, eliminar: eliminarPublicacion,
    editar: (clase, id) => abrirDesdeAdmin(clase === 'servicio' ? 'form-servicio' : 'form-producto', id),
    nuevoServicio: () => abrirDesdeAdmin('form-servicio'),
    suspender: alternarSuspension, eliminarResena,
    alternarPatrocinio, guardarPatrocinio,
    guardarFarmacia, guardarColectivos, guardarSos,
  };
  const datosAdmin = {
    usuarios, profesionales, clasificados, patrocinios, registros, farmacia, colectivos, emergencias,
    hoy: hoyLocal(), nombreCategoria: (slug) => SECCIONES.servicios.porSlug[slug]?.nombre ?? '',
  };
  const cambiarEstadoAdmin = (parche) => {
    setAdmin((a) => ({ ...a, ...parche }));
    if ('tab' in parche || 'usuarioId' in parche) window.scrollTo(0, 0);
  };

  /* ── Otras vistas ── */
  if (enOtraVista) {
    const { tipo, id } = vistaActual;
    const inicial = id == null ? null : datosVista;
    return (
      <>
        {ESTILO_SCROLL}
        {tipo === 'categorias' && (
          <VistaCategorias grupos={seccion.grupos} conteos={conteos} seleccionada={categoriaSel}
                           unidad={seccion.unidad} onElegir={elegirDesdeTodas} onVolver={volver} />
        )}
        {tipo === 'admin' && (
          <PanelAdmin estado={admin} onEstado={cambiarEstadoAdmin} datos={datosAdmin} acciones={accionesAdmin}
                      aviso={toast} onVolver={() => setVistaActual(null)} />
        )}
        {tipo === 'form-servicio' && (
          <FormularioServicio grupos={SECCIONES.servicios.grupos} inicial={inicial}
                              onCancelar={volver} onGuardar={(v) => guardarServicio(v, id)} />
        )}
        {tipo === 'form-producto' && (
          <FormularioProducto grupos={SECCIONES.clasificados.grupos} inicial={inicial}
                              onCancelar={volver} onGuardar={(v) => guardarProducto(v, id)} />
        )}
        {['profesional', 'clasificado', 'publicidad'].includes(tipo) && (
          <DetalleVista tipo={tipo} datos={datosVista} onVolver={volver} onResena={agregarResena}
                        usuario={usuario} onIniciarSesion={() => irAPerfil('Iniciá sesión para dejar una reseña.')} />
        )}
      </>
    );
  }

  /* ── Home ── */
  const hayBusqueda = busqueda.trim().length > 0;
  const esServicios = tabDatos === 'servicios';
  const botonIcono = 'grid h-10 w-10 place-items-center rounded-full border border-gray-300 text-slate-800 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';

  return (
    <div className="min-h-screen bg-gray-50 text-slate-900">
      {ESTILO_SCROLL}

      <header className="fixed top-0 w-full z-50 bg-white border-b border-gray-200">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <h1 className="text-xl font-bold text-slate-900">Red Trejo</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => setPanel('colectivos')} aria-label="Horarios de colectivos" className={botonIcono}>
              <Bus size={20} aria-hidden />
            </button>
            <button onClick={() => setPanel('sos')} aria-label="Emergencias S.O.S"
                    className="flex h-10 items-center gap-1.5 rounded-full border border-gray-300 px-3 text-sm font-bold text-slate-800 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
              <Siren size={20} aria-hidden /> SOS
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-md pb-28 pt-14">
        {esPerfil ? (
          <VistaPerfil usuario={usuario} aviso={avisoPerfil} servicios={filasServicios} productos={filasProductos}
                       onLogin={iniciarSesion} onLogout={cerrarSesion}
                       onEditar={editarPublicacion} onEliminar={eliminarPublicacion} onAlternar={alternarActivo}
                       onMejorarPremium={() => setToast('Los planes Premium estarán disponibles pronto')}
                       onAbrirAdmin={usuario?.esAdmin ? abrirAdmin : undefined} />
        ) : (
          <>
            {farmacia && (
              <div className="flex items-center gap-2 bg-emerald-700 px-4 py-1.5 text-sm text-white">
                <Cross size={14} aria-hidden className="shrink-0" />
                <p className="min-w-0 flex-1 truncate">
                  <span className="font-semibold">Farmacia de turno:</span> {farmacia.nombre} · {farmacia.direccion}
                </p>
                <a href={`tel:${farmacia.telefono}`} aria-label={`Llamar a ${farmacia.nombre}`}
                   className="shrink-0 font-semibold underline underline-offset-2">Llamar</a>
              </div>
            )}

            <CarruselPatrocinios banners={patrociniosVisibles} onAbrir={(b) => abrir('publicidad', b.id)} />
            <Buscador valor={busqueda} onCambio={cambiarBusqueda} placeholder={seccion.placeholder} />
            <GrillaPopulares populares={seccion.populares} seleccionada={categoriaSel}
                             onSeleccionar={seleccionar} onVerTodas={() => abrir('categorias')} />

            <main>
              <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-5">
                <h2 className="text-base font-semibold text-slate-900" aria-live="polite">
                  {categoriaSel ? `Mostrando: ${seccion.porSlug[categoriaSel]?.nombre ?? ''}` : seccion.tituloTodos}
                </h2>
                {categoriaSel && (
                  <button type="button" onClick={() => seleccionar(null)}
                          className="shrink-0 rounded-full border border-gray-300 bg-white px-3 py-1 text-sm font-semibold text-slate-800 active:bg-gray-100">
                    Quitar filtro
                  </button>
                )}
              </div>
              {hayBusqueda && (
                <p className="px-4 pb-2 text-sm text-slate-600">
                  Búsqueda: “{busqueda.trim()}” · {filtrados.length} {filtrados.length === 1 ? 'resultado' : 'resultados'}
                </p>
              )}

              <ul className={esServicios ? 'space-y-2 px-4' : 'grid grid-cols-2 gap-3 px-4'}>
                {filtrados.slice(0, visibles).map((item) => (
                  <li key={item.id}>
                    {esServicios ? (
                      <TarjetaProfesional profesional={conCategoria('servicios', item)} onAbrir={(p) => abrir('profesional', p.id)} />
                    ) : (
                      <TarjetaClasificado clasificado={conCategoria('clasificados', item)} onAbrir={(c) => abrir('clasificado', c.id)} />
                    )}
                  </li>
                ))}
                {hayMas && <li ref={centinela} aria-hidden className="col-span-2 h-8" />}
              </ul>

              {filtrados.length === 0 && (
                <p className="mx-4 rounded-xl border border-gray-200 bg-white p-5 text-center text-slate-700">
                  {hayBusqueda
                    ? 'No encontramos resultados con esa búsqueda. Probá con otra palabra o mirá "Ver todas".'
                    : seccion.vacioCategoria}
                </p>
              )}
            </main>
          </>
        )}
      </div>

      {toast && (
        <p role="status" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-center font-semibold text-white shadow-lg">
          {toast}
        </p>
      )}

      <BarraInferior tabActivo={tabActivo} onTab={cambiarTab} onPublicar={alPublicar} />

      {publicarAbierto && <HojaPublicar onElegir={elegirTipo} onCerrar={() => setPublicarAbierto(false)} />}
      {panel === 'colectivos' && <Hoja titulo="Horarios de colectivos" onCerrar={() => setPanel(null)}><ColectivosContenido colectivos={colectivos} /></Hoja>}
      {panel === 'sos' && <Hoja titulo="Emergencias" onCerrar={() => setPanel(null)}><SosContenido emergencias={emergencias} /></Hoja>}
    </div>
  );
}