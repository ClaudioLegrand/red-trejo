import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, BadgeCheck, BriefcaseBusiness, CalendarDays, Check, ChevronLeft, ChevronRight, Clock,
  Copy, ExternalLink, Images, MapPin, MessageCircle, Phone, Share2, Star, Store, Tag, X,
} from 'lucide-react';
import { registrarEventoMetrica } from '../../services/metricas';
import { linkWhatsApp } from '../../utils/formatos';
import { extraerGaleriaPublicidad } from '../../utils/galeriaPublicidad';
import { promocionVigente } from '../../utils/promociones';
import { separarRubroDelTitulo } from '../../utils/textoPublicacion';
import { fondoProfesionalPorId, inicialesProfesional } from '../../utils/visualProfesional';
import DetalleClasificado from '../clasificados/DetalleClasificado';
import Spinner from './Spinner';

const COLORES_PORTADA_SIMPLE = ['bg-slate-700', 'bg-emerald-700', 'bg-blue-700', 'bg-amber-700', 'bg-rose-700', 'bg-indigo-700'];
const ANIO_LIMITE_VENCIMIENTO = new Date().getFullYear() + 3;

const colorPortadaSimple = (clave) =>
  COLORES_PORTADA_SIMPLE[[...String(clave ?? '')].reduce((suma, letra) => suma + letra.charCodeAt(0), 0) % COLORES_PORTADA_SIMPLE.length];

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

function CabeceraGratuita({ foto, nombre, categoriaVisible, promedio, totalVotos, clave, verificado }) {
  const [fotoFallida, setFotoFallida] = useState(false);

  return (
    <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/70 px-4 py-5">
      {foto && !fotoFallida ? (
        <img
          src={foto}
          alt={nombre}
          onError={() => setFotoFallida(true)}
          className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-2xs"
        />
      ) : (
        <div
          aria-hidden
          className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-xl font-bold text-white shadow-2xs ${colorPortadaSimple(clave ?? nombre)}`}
        >
          {inicialesProfesional(nombre)}
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <h1 className="flex min-w-0 items-center gap-1.5 text-xl font-bold leading-snug text-slate-900">
          <span className="truncate">{nombre}</span>
          {verificado === true && (
            <BadgeCheck size={18} role="img" aria-label="Perfil verificado" className="shrink-0 text-sky-500" />
          )}
        </h1>
        {categoriaVisible && <p className="text-sm font-medium text-slate-600">{categoriaVisible}</p>}
        <CalificacionCompacta promedio={promedio} total={totalVotos} />
      </div>
    </div>
  );
}

function CalificacionCompacta({ promedio, total }) {
  if (total <= 0) return null;
  const texto = `${Number(promedio).toFixed(1)} (${total})`;
  return (
    <span role="img" aria-label={`Calificación: ${texto}`} className="inline-flex items-center gap-1.5 text-sm text-slate-600">
      <Star size={15} aria-hidden className="fill-amber-400 text-amber-400" />
      {texto}
    </span>
  );
}

function normalizarTextoComparacion(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function contenidoBannerAdicional(banner, contenidoVisible = []) {
  const conocidos = [
    ...contenidoVisible,
    banner?.titulo,
  ].map(normalizarTextoComparacion).filter(Boolean);
  const descripcion = extraerGaleriaPublicidad(banner?.descripcion).descripcion;
  const candidatos = [
    { titulo: 'Resumen', texto: banner?.detalle },
    { titulo: 'Descripción', texto: descripcion },
    { titulo: 'Condiciones', texto: banner?.condiciones },
  ];
  const campos = [];

  candidatos.forEach((campo) => {
    const texto = String(campo.texto ?? '').trim();
    const normalizado = normalizarTextoComparacion(texto);
    if (!normalizado || conocidos.some((existente) => existente.includes(normalizado))) return;
    campos.push({ ...campo, texto });
    conocidos.push(normalizado);
  });

  const vence = String(banner?.vence ?? '').slice(0, 10);
  const anioVence = Number(vence.slice(0, 4));
  const textoVencimiento = vence && anioVence > 0 && anioVence <= ANIO_LIMITE_VENCIMIENTO
    ? `Válido hasta el ${fechaCorta(vence)}`
    : '';
  const vencimientoRepetido = vence && conocidos.some((existente) => (
    existente.includes(normalizarTextoComparacion(vence))
    || existente.includes(normalizarTextoComparacion(textoVencimiento))
  ));
  if (textoVencimiento && !vencimientoRepetido) {
    campos.push({ titulo: 'Vigencia', texto: textoVencimiento });
  }

  const imagen = typeof banner?.imagen === 'string' && banner.imagen.trim() ? banner.imagen : null;
  const anunciante = String(banner?.anunciante ?? '').trim();
  const etiqueta = [banner?.etiqueta, banner?.sub].filter(Boolean).join(' ').trim();
  const conocidosConCampos = [...conocidos, ...campos.map((campo) => normalizarTextoComparacion(campo.texto))];
  const mostrarAnunciante = anunciante
    && !conocidosConCampos.some((existente) => existente.includes(normalizarTextoComparacion(anunciante)));
  const mostrarEtiqueta = etiqueta
    && !conocidosConCampos.some((existente) => existente.includes(normalizarTextoComparacion(etiqueta)));

  return {
    campos,
    imagen,
    anunciante: mostrarAnunciante ? anunciante : '',
    etiqueta: mostrarEtiqueta ? etiqueta : '',
    tieneDetalles: campos.length > 0 || Boolean(imagen) || Boolean(mostrarAnunciante) || Boolean(mostrarEtiqueta),
  };
}

function FranjaBannerVinculado({
  banner,
  onVerDetalles,
  mostrarDetalles,
  textoAccion = 'Ver condiciones',
}) {
  const [imagenFallida, setImagenFallida] = useState(false);
  const titulo = banner.titulo || banner.anunciante || 'Promoción vinculada';
  const anunciante = banner.anunciante && banner.anunciante !== titulo ? banner.anunciante : '';
  const contenido = (
    <>
      {banner.imagen && !imagenFallida && (
        <img
          src={banner.imagen}
          alt=""
          onError={() => setImagenFallida(true)}
          className="h-12 w-12 shrink-0 rounded-lg object-cover"
        />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-500">
          <Tag size={12} aria-hidden className="shrink-0 text-rose-600" />
          <span className="truncate">{anunciante || 'Promoción asociada'}</span>
        </span>
        <span className="mt-1 block truncate text-sm font-semibold text-slate-900">{titulo}</span>
      </span>
      {mostrarDetalles && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-rose-700 group-hover:text-rose-800">
          {textoAccion} <ChevronRight size={15} aria-hidden />
        </span>
      )}
    </>
  );

  if (!mostrarDetalles) {
    return (
      <div aria-label="Publicidad asociada" className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        {contenido}
      </div>
    );
  }

  return (
    <section aria-label="Publicidad asociada">
      <button
        type="button"
        onClick={onVerDetalles}
        className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
      >
        {contenido}
      </button>
    </section>
  );
}

function BloquePromocion({ texto }) {
  if (!texto) return null;
  return (
    <section className="relative overflow-hidden rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-emerald-50/70 p-4 shadow-sm shadow-rose-950/[0.03]">
      <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-rose-400 to-emerald-400" />
      <div className="flex items-start gap-3 pl-1.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-rose-600 shadow-xs ring-1 ring-rose-100">
          <Tag size={17} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="text-sm font-bold text-slate-900">Promoción disponible</h2>
            <span className="rounded-full bg-rose-100/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700">
              Oferta
            </span>
          </div>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{texto}</p>
        </div>
      </div>
    </section>
  );
}

function GaleriaTrabajosMosaico({ trabajos, nombre, onAbrirFoto }) {
  if (!trabajos.length) return null;

  return (
    <section aria-labelledby="titulo-trabajos" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="titulo-trabajos" className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Images size={18} aria-hidden className="text-rose-600" /> Trabajos realizados
        </h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          {trabajos.length} {trabajos.length === 1 ? 'foto' : 'fotos'}
        </span>
      </div>

      {trabajos.length === 1 && (
        <button
          type="button"
          onClick={() => onAbrirFoto(1)}
          aria-label={`Ampliar trabajo 1 de ${nombre}`}
          className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
        >
          <img
            src={trabajos[0]}
            alt={`Trabajo realizado 1 de ${nombre}`}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
            Ampliar
          </span>
        </button>
      )}

      {trabajos.length === 2 && (
        <div className="grid grid-cols-2 gap-2.5">
          {trabajos.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => onAbrirFoto(idx + 1)}
              aria-label={`Ampliar trabajo ${idx + 1} de ${nombre}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
            >
              <img
                src={src}
                alt={`Trabajo realizado ${idx + 1} de ${nombre}`}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            </button>
          ))}
        </div>
      )}

      {trabajos.length >= 3 && (
        <div className="grid h-56 grid-cols-3 grid-rows-2 gap-2 sm:h-64">
          <button
            type="button"
            onClick={() => onAbrirFoto(1)}
            aria-label={`Ampliar trabajo 1 de ${nombre}`}
            className="group relative col-span-2 row-span-2 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
          >
            <img
              src={trabajos[0]}
              alt={`Trabajo realizado 1 de ${nombre}`}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <button
            type="button"
            onClick={() => onAbrirFoto(2)}
            aria-label={`Ampliar trabajo 2 de ${nombre}`}
            className="group relative col-span-1 row-span-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
          >
            <img
              src={trabajos[1]}
              alt={`Trabajo realizado 2 de ${nombre}`}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <button
            type="button"
            onClick={() => onAbrirFoto(3)}
            aria-label={trabajos.length > 3 ? `Ver las ${trabajos.length} fotos de trabajos` : `Ampliar trabajo 3 de ${nombre}`}
            className="group relative col-span-1 row-span-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
          >
            <img
              src={trabajos[2]}
              alt={`Trabajo realizado 3 de ${nombre}`}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
            {trabajos.length > 3 && (
              <span className="absolute inset-0 grid place-items-center bg-slate-950/65 text-base font-extrabold text-white backdrop-blur-[1px] transition group-hover:bg-slate-950/55">
                +{trabajos.length - 3}
              </span>
            )}
          </button>
        </div>
      )}
    </section>
  );
}

function VisorGaleriaPantallaCompleta({ imagenes, indiceInicial, nombre, onCerrar, etiquetaPrimera = 'Portada', etiquetaResto = 'Trabajo', }) {
  const [indice, setIndice] = useState(indiceInicial);
  const toqueInicioX = useRef(null);

  const total = imagenes.length;
  const indiceSeguro = total > 0 ? ((indice % total) + total) % total : 0;
  const imagenActual = imagenes[indiceSeguro];

  const mover = (delta) => {
    if (total < 2) return;
    setIndice((actual) => (((actual + delta) % total) + total) % total);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onCerrar();
      else if (e.key === 'ArrowLeft' && total > 1) {
        setIndice((actual) => (((actual - 1) % total) + total) % total);
      } else if (e.key === 'ArrowRight' && total > 1) {
        setIndice((actual) => (((actual + 1) % total) + total) % total);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCerrar, total]);

  const alTocarInicio = (e) => {
    toqueInicioX.current = e.touches[0]?.clientX ?? null;
  };

  const alTocarFin = (e) => {
    if (toqueInicioX.current == null || total < 2) return;
    const finX = e.changedTouches[0]?.clientX;
    const inicioX = toqueInicioX.current;
    toqueInicioX.current = null;
    if (typeof finX !== 'number') return;
    const deltaX = finX - inicioX;
    if (Math.abs(deltaX) > 45) {
      mover(deltaX < 0 ? 1 : -1);
    }
  };

  if (!imagenActual) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Galería de ${nombre}`}
      onClick={onCerrar}
      onTouchStart={alTocarInicio}
      onTouchEnd={alTocarFin}
      className="fixed inset-0 z-[100] flex select-none flex-col justify-between bg-slate-950 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
          {indiceSeguro === 0
            ? `${etiquetaPrimera} · 1 / ${total}`
            : `${etiquetaResto} ${indiceSeguro} · ${indiceSeguro + 1} / ${total}`}
        </span>
        <button
          type="button"
          aria-label="Cerrar galería"
          onClick={(e) => { e.stopPropagation(); onCerrar(); }}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
        >
          <X size={21} aria-hidden />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden py-3">
        {total > 1 && (
          <>
            <button
              type="button"
              aria-label="Foto anterior"
              onClick={(e) => { e.stopPropagation(); mover(-1); }}
              className="absolute left-1 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <ChevronLeft size={24} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Foto siguiente"
              onClick={(e) => { e.stopPropagation(); mover(1); }}
              className="absolute right-1 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <ChevronRight size={24} aria-hidden />
            </button>
          </>
        )}

        <img
          src={imagenActual}
          alt={`${nombre}, imagen ${indiceSeguro + 1}`}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[72vh] max-w-full rounded-xl object-contain"
        />
      </div>

      {total > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="no-scrollbar hide-scrollbar mx-auto flex max-w-full gap-2 overflow-x-auto pb-1"
        >
          {imagenes.map((src, idx) => (
            <button
              key={`${src}-visor-${idx}`}
              type="button"
              aria-label={idx === 0 ? 'Ver portada' : `Ver trabajo ${idx}`}
              aria-pressed={indiceSeguro === idx}
              onClick={() => setIndice(idx)}
              className={`h-14 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                indiceSeguro === idx ? 'border-rose-500 opacity-100' : 'border-transparent opacity-50 hover:opacity-85'
              }`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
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
  const promedioResenas = lista.length
    ? lista.reduce((total, resena) => total + Math.max(0, Math.min(5, Number(resena.calificacion) || 0)), 0) / lista.length
    : 0;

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
    <section aria-labelledby="titulo-resenas" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <h2 id="titulo-resenas" className="text-base font-bold text-slate-900">Reseñas</h2>
          <p className="mt-1 inline-flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
            {lista.length
              ? (
                <>
                  <Star size={12} aria-hidden className="fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-slate-700">{promedioResenas.toFixed(1)}</span>
                  <span>·</span>
                  <span>{lista.length} {lista.length === 1 ? 'opinión' : 'opiniones'}</span>
                </>
              )
              : 'Opiniones de la comunidad'}
          </p>
        </div>
        {!escribiendo && (
          <button
            type="button"
            onClick={usuario ? abrir : onIniciarSesion}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {usuario ? 'Escribir reseña' : 'Iniciar sesión'}
          </button>
        )}
      </div>

      {escribiendo ? (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-600">
            Publicando como <span className="font-semibold text-slate-900">{usuario?.nombre}</span>
          </p>

          <div>
            <p id="resena-puntaje" className="mb-1 text-sm font-semibold">Tu puntuación</p>
            <div role="radiogroup" aria-labelledby="resena-puntaje" className="flex" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={puntaje === n}
                  aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                  disabled={enviando}
                  onClick={() => { setPuntaje(n); setError(''); }}
                  onMouseEnter={() => !enviando && setHover(n)}
                  className="p-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <Star size={34} className={n <= (hover || puntaje) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="resena-texto" className="mb-1 block text-sm font-semibold">Tu comentario</label>
            <textarea
              id="resena-texto"
              rows={4}
              value={texto}
              maxLength={300}
              disabled={enviando}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Contá cómo fue tu experiencia"
              className="w-full resize-none rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="mt-1 text-right text-xs text-slate-500">{texto.length}/300</p>
          </div>

          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={enviando}
              onClick={cancelar}
              className="flex-1 rounded-xl border border-gray-300 bg-white py-3 font-semibold text-slate-800 active:bg-gray-100 disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={enviando}
              onClick={enviar}
              className="flex-1 rounded-xl bg-slate-900 py-3 font-semibold text-white active:bg-slate-700 disabled:opacity-60"
            >
              <span className="inline-flex items-center justify-center gap-2">
                {enviando && <Spinner />}
                {enviando ? 'Enviando...' : 'Enviar'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {aviso && <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{aviso}</p>}

          {lista.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">
              Todavía no hay reseñas. Sé el primero en compartir tu experiencia.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lista.map((c, i) => (
                <li
                  key={c.id ?? i}
                  className="py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex items-start gap-3">
                    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                      {inicialesProfesional(c.nombre || 'Vecino anónimo')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <span className="truncate font-semibold text-slate-900">{c.nombre || 'Vecino anónimo'}</span>
                        {fechaCorta(c.fecha) && (
                          <time dateTime={c.fecha} className="shrink-0 text-[11px] text-slate-400">{fechaCorta(c.fecha)}</time>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <EstrellasFijas valor={c.calificacion} size={14} />
                        <span className="text-[11px] font-medium text-slate-500">{Number(c.calificacion) || 0}/5</span>
                      </div>
                      {c.texto ? (
                        <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{c.texto}</p>
                      ) : (
                        <p className="mt-2 text-xs text-slate-400">Sin comentario escrito</p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function prepararEnlace(valor, esInstagram = false) {
  if (typeof valor !== 'string' || !valor.trim()) return null;
  const texto = valor.trim();
  const urlTexto = esInstagram && texto.startsWith('@')
    ? `https://instagram.com/${texto.slice(1)}`
    : /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
  try {
    const url = new URL(urlTexto);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function GaleriaVitrina({ imagenes, nombre, onAbrir, onError, encabezado }) {
  const portada = imagenes[0];
  const adicionales = imagenes.slice(1);
  return (
    <section aria-label={`Vitrina de ${nombre}`} className="bg-slate-100 pb-5">
      <div
        className="group relative overflow-hidden bg-slate-900"
      >
        <button
          type="button"
          onClick={() => onAbrir(0)}
          aria-label={`Ampliar banner de ${nombre}`}
          className="block aspect-[16/10] w-full overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:aspect-[2/1]"
        >
          <img
            src={portada}
            alt={`Banner de ${nombre}`}
            onError={onError}
            className="h-full w-full object-cover"
          />
        </button>
        <span className="pointer-events-none absolute bottom-3 left-4 rounded-full border border-white/30 bg-slate-950/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-sm">
          Vitrina de {nombre}
        </span>
        <span className="pointer-events-none absolute bottom-3 right-4 rounded-full bg-slate-950/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          1 / {imagenes.length}
        </span>
      </div>
      {encabezado}
      {adicionales.length > 0 && (
        <div className="mx-auto max-w-3xl px-4 pt-5 sm:px-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-600">La colección</p>
              <h2 className="mt-0.5 text-base font-extrabold text-slate-900">Más imágenes</h2>
            </div>
            <span className="pb-0.5 text-xs font-semibold text-slate-500">{adicionales.length} fotos</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {adicionales.map((src, posicion) => (
              <button
                key={`${src}-${posicion + 1}`}
                type="button"
                onClick={() => onAbrir(posicion + 1)}
                aria-label={`Ampliar imagen ${posicion + 2} de ${imagenes.length} de ${nombre}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white bg-white p-1 shadow-sm shadow-slate-900/10 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <img
                  src={src}
                  alt={`Imagen ${posicion + 2} de ${nombre}`}
                  loading="lazy"
                  onError={onError}
                  className="h-full w-full rounded-xl object-cover"
                />
                <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
                  {String(posicion + 2).padStart(2, '0')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function DetallePublicidad({ datos, onVolver, onVerPerfil }) {
  const [imagenFallida, setImagenFallida] = useState(false);
  const [indiceLightbox, setIndiceLightbox] = useState(null);
  const [avisoCompartir, setAvisoCompartir] = useState('');
  const temporizadorCompartir = useRef(null);

  const comercio = datos.anunciante || 'Comercio local';
  const titulo = datos.titulo || datos.detalle || comercio;
  const esVitrina = datos.modoApertura === 'vitrina';
  const contenidoDescripcion = extraerGaleriaPublicidad(datos.descripcion);
  const promo = contenidoDescripcion.descripcion || datos.detalle;
  const subtituloDetalle = datos.detalle && datos.detalle !== titulo && datos.detalle !== promo ? datos.detalle : '';
  const imagenes = [...new Set([datos.imagen, ...contenidoDescripcion.galeria]
    .filter((imagen) => typeof imagen === 'string' && imagen.trim()))];
  const portada = imagenes[0] ?? null;
  const extras = imagenes.slice(1);

  const anioVence = Number(String(datos.vence ?? '').slice(0, 4));
  const mostrarVence = Boolean(datos.vence) && anioVence > 0 && anioVence <= ANIO_LIMITE_VENCIMIENTO;

  const linkWa = linkWhatsApp(datos.whatsapp || datos.telefono, `Hola ${comercio}, vi la promoción en Red Trejo y quiero aprovecharla.`);
  const puedeVerPerfil = esVitrina && datos.profesionalId != null && onVerPerfil;
  const encabezadoVitrina = (
    <div className="mx-auto w-full max-w-3xl space-y-3 bg-white px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-xs font-extrabold text-rose-600 ring-1 ring-rose-200/70">
            {inicialesProfesional(comercio)}
          </span>
          <span className="text-sm font-bold text-slate-700">{comercio}</span>
        </div>
        {datos.etiqueta && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600 ring-1 ring-rose-200/80">
            <Tag size={13} aria-hidden /> {datos.etiqueta} {datos.sub}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 flex-1 text-2xl font-extrabold tracking-tight text-slate-950">{titulo}</h1>
        {puedeVerPerfil && (
          <button
            type="button"
            onClick={() => onVerPerfil(datos)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-rose-200 hover:bg-rose-50/50 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
          >
            <Store size={17} aria-hidden /> Ver perfil
          </button>
        )}
      </div>
      {subtituloDetalle && (
        <p className="text-sm font-medium text-slate-500">{subtituloDetalle}</p>
      )}
    </div>
  );
  const enlaces = [
    { etiqueta: 'Instagram', valor: datos.instagram, url: prepararEnlace(datos.instagram, true) },
    {
      etiqueta: 'Sitio web',
      valor: datos.sitioWeb || datos.website || datos.url || datos.enlace,
      url: prepararEnlace(datos.sitioWeb || datos.website || datos.url || datos.enlace),
    },
  ].filter((enlace) => enlace.url);

  useEffect(() => () => window.clearTimeout(temporizadorCompartir.current), []);

  const compartir = async () => {
    const url = window.location.href;
    const esMovil = window.matchMedia?.('(pointer: coarse)').matches
      || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (esMovil && navigator.share) {
      try {
        await navigator.share({
          title: titulo,
          text: promo || `Mirá la promoción de ${comercio} en Red Trejo.`,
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
      setAvisoCompartir('Enlace copiado');
      window.clearTimeout(temporizadorCompartir.current);
      temporizadorCompartir.current = window.setTimeout(() => setAvisoCompartir(''), 2200);
    } catch (error) {
      console.error('No se pudo compartir la promoción:', error);
      setAvisoCompartir('No se pudo copiar el enlace');
    }
  };

  return (
    <div className={`flex flex-col text-slate-900 md:mx-auto md:my-6 md:min-h-0 md:max-w-3xl md:overflow-hidden md:rounded-3xl md:border md:border-slate-200/80 md:shadow-sm ${
      esVitrina ? 'bg-gradient-to-b from-slate-50 via-white to-rose-50/50' : 'min-h-screen bg-white'
    }`}>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-4">
          <button
            type="button"
            onClick={onVolver}
            autoFocus
            className="flex items-center gap-2.5 py-3.5 text-base font-bold text-slate-900 active:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
          >
            <ArrowLeft size={22} aria-hidden /> Volver
          </button>
          <button
            type="button"
            onClick={compartir}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
          >
            <Share2 size={15} aria-hidden /> Compartir
          </button>
        </div>
      </header>

      <main className={esVitrina ? 'flex-none bg-slate-100' : 'flex-1'}>
        {esVitrina && imagenes.length > 0 && !imagenFallida ? (
          <GaleriaVitrina
            imagenes={imagenes}
            nombre={comercio}
            onAbrir={setIndiceLightbox}
            onError={() => setImagenFallida(true)}
            encabezado={encabezadoVitrina}
          />
        ) : portada && !imagenFallida ? (
          <div className="relative overflow-hidden bg-slate-950">
            <img
              src={portada}
              alt=""
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
            />
            <button
              type="button"
              onClick={() => setIndiceLightbox(0)}
              aria-label={`Ampliar imagen principal de ${comercio}`}
              className="relative flex w-full items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <img
                src={portada}
                alt={`Promoción de ${comercio}`}
                onError={() => setImagenFallida(true)}
                className="max-h-[48vh] w-full object-contain"
              />
            </button>

            <button
              type="button"
              onClick={() => setIndiceLightbox(0)}
              className="absolute bottom-8 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-xs transition hover:bg-white"
            >
              <Images size={13} aria-hidden className="text-rose-600" />
              {imagenes.length > 1 ? `Ver ${imagenes.length} fotos` : 'Ampliar'}
            </button>
          </div>
        ) : (
          <div className={`flex h-52 items-center justify-center ${fondoProfesionalPorId(datos.id ?? comercio)}`}>
            <div className="text-center text-white">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/30 bg-white/15 backdrop-blur-sm">
                <Store size={32} aria-hidden />
              </span>
              <p className="mt-3 text-lg font-bold">{comercio}</p>
            </div>
          </div>
        )}

        <div className={`relative z-10 space-y-5 bg-white px-5 pt-5 md:shadow-none ${
          esVitrina ? 'mx-auto w-full max-w-3xl pb-8' : '-mt-5 rounded-t-3xl pb-10 shadow-[0_-6px_20px_rgba(15,23,42,0.06)]'
        }`}>
          {!esVitrina && <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-xs font-extrabold text-rose-600 ring-1 ring-rose-200/70">
                  {inicialesProfesional(comercio)}
                </span>
                <span className="text-sm font-bold text-slate-700">{comercio}</span>
              </div>

              {datos.etiqueta && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600 ring-1 ring-rose-200/80">
                  <Tag size={13} aria-hidden /> {datos.etiqueta} {datos.sub}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{titulo}</h1>
            {subtituloDetalle && (
              <p className="text-sm font-medium text-slate-500">{subtituloDetalle}</p>
            )}
          </div>}

          {(linkWa || enlaces.length > 0) && (
            <div className="space-y-2.5">
              {linkWa && (
                <a
                  href={linkWa}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => registrarEventoMetrica({
                    tipo: 'whatsapp_click',
                    destinoId: datos.id,
                    origen: 'detalle_publicidad',
                  })}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:bg-emerald-800"
                >
                  <MessageCircle size={20} aria-hidden /> Consultar por WhatsApp
                </a>
              )}
              {enlaces.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {enlaces.map((enlace) => (
                    <a
                      key={enlace.etiqueta}
                      href={enlace.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <ExternalLink size={15} aria-hidden /> Visitar {enlace.etiqueta}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {promo && (
            <section className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Sobre la promoción</h2>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{promo}</p>
            </section>
          )}

          {!esVitrina && extras.length > 0 && (
            <GaleriaTrabajosMosaico
              trabajos={extras}
              nombre={comercio}
              onAbrirFoto={(indiceGlobal) => setIndiceLightbox(indiceGlobal)}
            />
          )}

          {(datos.horarios || datos.direccion || datos.condiciones || mostrarVence) && (
            <div className="space-y-2.5">
              {(datos.horarios || datos.direccion) && (
                <div className={`grid gap-2.5 ${datos.horarios && datos.direccion ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {datos.horarios && (
                    <section className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
                        <Clock size={16} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Horarios</h2>
                        <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-700">{datos.horarios}</p>
                      </div>
                    </section>
                  )}

                  {datos.direccion && (
                    <section className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                        <MapPin size={16} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Dirección</h2>
                        <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-700">{datos.direccion}</p>
                      </div>
                    </section>
                  )}
                </div>
              )}

              {(datos.condiciones || mostrarVence) && (
                <div className="rounded-2xl border border-slate-200/70 bg-slate-50/50 px-4 py-3 text-xs text-slate-500">
                  {datos.condiciones && <p className="leading-relaxed">{datos.condiciones}</p>}
                  {mostrarVence && (
                    <p className={`flex items-center gap-1.5 font-medium ${datos.condiciones ? 'mt-2 border-t border-slate-200/70 pt-2' : ''}`}>
                      <CalendarDays size={14} aria-hidden className="text-slate-400" />
                      Válido hasta el {fechaCorta(datos.vence)}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {indiceLightbox !== null && imagenes.length > 0 && (
        <VisorGaleriaPantallaCompleta
          key={indiceLightbox}
          imagenes={imagenes}
          indiceInicial={indiceLightbox}
          nombre={comercio}
          etiquetaPrimera="Banner"
          etiquetaResto="Imagen"
          onCerrar={() => setIndiceLightbox(null)}
        />
      )}

      {avisoCompartir && (
        <p role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {avisoCompartir}
        </p>
      )}
    </div>
  );
}

function extraerDisponibilidadServicio(datos) {
  const disp = typeof datos.disponibilidad === 'string'
    ? (() => { try { return JSON.parse(datos.disponibilidad); } catch { return {}; } })()
    : (datos.disponibilidad ?? {});

  const instagram = typeof disp.instagram === 'string' && disp.instagram.startsWith('https://') ? disp.instagram : '';
  const facebook = typeof disp.facebook === 'string' && disp.facebook.startsWith('https://') ? disp.facebook : '';
  const abierto24 = Boolean(datos.urgencias24 || disp.urgencias24);
  const textoHorarioLimpio = String(datos.horarios ?? '').replace(/Urgencias 24hs/gi, 'Abierto 24hs');

  if (abierto24) {
    return {
      instagram,
      facebook,
      tieneDosTurnos: false,
      textoUnico: textoHorarioLimpio || 'Abierto 24hs',
    };
  }

  const mananaDesde = disp.mananaDesde ?? disp.desde ?? '';
  const mananaHasta = disp.mananaHasta ?? disp.hasta ?? '';
  const tardeDesde = disp.tardeDesde ?? '';
  const tardeHasta = disp.tardeHasta ?? '';
  const tieneDosTurnos = Boolean(mananaDesde && mananaHasta && tardeDesde && tardeHasta);

  if (!tieneDosTurnos) {
    return {
      instagram,
      facebook,
      tieneDosTurnos: false,
      textoUnico: textoHorarioLimpio,
    };
  }

  const fmt = (h) => `${Number(h.split(':')[0])}:${h.split(':')[1] ?? '00'}`;
  const dias = textoHorarioLimpio.includes('· Mañana')
    ? textoHorarioLimpio.split('· Mañana')[0].trim()
    : '';

  return {
    instagram,
    facebook,
    tieneDosTurnos: true,
    dias,
    manana: `${fmt(mananaDesde)} a ${fmt(mananaHasta)}`,
    tarde: `${fmt(tardeDesde)} a ${fmt(tardeHasta)}`,
  };
}

function BloqueRedesSociales({ instagram, facebook, compacto = false }) {
  if (!instagram && !facebook) return null;
  const ambas = Boolean(instagram && facebook);

  return (
    <section aria-label="Redes sociales" className={compacto ? 'space-y-2' : 'rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5'}>
      <h2 className={compacto ? 'text-sm font-bold text-slate-900' : 'mb-2 text-xs font-bold uppercase tracking-wider text-slate-400'}>
        Redes sociales
      </h2>
      <div className={`grid gap-2.5 ${ambas ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {instagram && (
          <a
            href={instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-pink-300 hover:bg-pink-50/40 hover:text-pink-700"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            Instagram
          </a>
        )}
        {facebook && (
          <a
            href={facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-700"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
            Facebook
          </a>
        )}
      </div>
    </section>
  );
}

export default function DetalleVista({
  tipo,
  datos,
  bannerOrigen = null,
  vitrinaAsociada = null,
  onVolver,
  onResena,
  usuario,
  onIniciarSesion,
  onVerPerfil,
  onVerVitrina,
}) {
  const [telefonoCopiado, setTelefonoCopiado] = useState(false);
  const [errorCopiar, setErrorCopiar] = useState(false);
  const [avisoCompartir, setAvisoCompartir] = useState('');
  const [portadaFallida, setPortadaFallida] = useState(false);
  const [indiceLightbox, setIndiceLightbox] = useState(null);
  const [bannerDetallesAbiertos, setBannerDetallesAbiertos] = useState(false);
  const temporizadorCopiado = useRef(null);
  const temporizadorCompartir = useRef(null);

  useEffect(() => () => {
    window.clearTimeout(temporizadorCopiado.current);
    window.clearTimeout(temporizadorCompartir.current);
  }, []);

  useEffect(() => {
    if (!bannerDetallesAbiertos) return undefined;
    const cerrarConEscape = (evento) => {
      if (evento.key === 'Escape') setBannerDetallesAbiertos(false);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [bannerDetallesAbiertos]);

  if (!datos || typeof datos !== 'object') return null;
  if (tipo === 'clasificado') {
    return <DetalleClasificado key={datos.id ?? datos.titulo} datos={datos} onVolver={onVolver} />;
  }
  if (tipo === 'publicidad') {
    return <DetallePublicidad datos={datos} onVolver={onVolver} onVerPerfil={onVerPerfil} />;
  }

  const textoTitulo = separarRubroDelTitulo(datos.nombre);
  const nombre = textoTitulo.titulo || 'Sin nombre';
  const categoriaVisible = textoTitulo.rubro || datos.categoria;
  const ubicacion = String(datos.direccion ?? '').trim();
  const esDestacado = datos.plan === 'premium' || datos.verificado === true;
  const infoExtra = extraerDisponibilidadServicio(datos);
  const tieneHorarios = infoExtra.tieneDosTurnos || Boolean(infoExtra.textoUnico);

  const imagenes = [...new Set([...(Array.isArray(datos.fotos) ? datos.fotos : []), datos.imagen].filter(Boolean))].slice(0, 6);
  const portada = imagenes[0] ?? null;
  const trabajos = imagenes.slice(1);
  const promedio = Number(datos.promedio) || 0;
  const totalVotos = Number(datos.totalVotos) || 0;
  const promocion = promocionVigente(datos) ? datos.promocion.trim() : '';
  const bannerPerfil = bannerOrigen?.modoApertura === 'vitrina' ? null : bannerOrigen;
  const bannerVitrina = (bannerOrigen?.modoApertura === 'vitrina' ? bannerOrigen : null) ?? vitrinaAsociada;
  const detallesBanner = bannerPerfil
    ? contenidoBannerAdicional(bannerPerfil, [
        datos.nombre,
        datos.descripcion,
        promocion,
        datos.direccion,
        infoExtra.textoUnico,
        infoExtra.manana,
        infoExtra.tarde,
      ])
    : null;

  const linkWa = esDestacado
    ? linkWhatsApp(datos.whatsapp || datos.telefono, `Hola ${nombre}, te encontré en Red Trejo y quería consultarte.`)
    : null;

  const compartir = async () => {
    if (!datos.codigoPublico) {
      setAvisoCompartir('Enlace público no disponible. Actualizá e intentá nuevamente.');
      return;
    }
    const url = `${window.location.origin}/?servicio=${encodeURIComponent(datos.codigoPublico)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: nombre,
          text: datos.descripcion || `Mirá el servicio de ${nombre} en Red Trejo.`,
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
      setAvisoCompartir('Enlace del servicio copiado');
      window.clearTimeout(temporizadorCompartir.current);
      temporizadorCompartir.current = window.setTimeout(() => setAvisoCompartir(''), 2200);
    } catch (error) {
      console.error('No se pudo compartir el servicio:', error);
      setAvisoCompartir('No se pudo copiar el enlace');
    }
  };

  const copiarTelefono = async () => {
    const telefono = String(datos.telefono);
    setErrorCopiar(false);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(telefono);
      } else {
        throw new Error('Clipboard API no disponible');
      }
    } catch {
      const campo = document.createElement('textarea');
      campo.value = telefono;
      campo.setAttribute('readonly', '');
      campo.style.position = 'fixed';
      campo.style.opacity = '0';
      let copiado = false;
      try {
        document.body.appendChild(campo);
        campo.select();
        copiado = document.execCommand('copy');
      } catch {
        copiado = false;
      } finally {
        campo.remove();
      }
      if (!copiado) {
        setErrorCopiar(true);
        return;
      }
    }
    setTelefonoCopiado(true);
    window.clearTimeout(temporizadorCopiado.current);
    temporizadorCopiado.current = window.setTimeout(() => setTelefonoCopiado(false), 2000);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 md:mx-auto md:my-6 md:min-h-0 md:max-w-3xl md:overflow-hidden md:rounded-3xl md:border md:border-slate-200/80 md:shadow-sm">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-4">
          <button
            type="button"
            onClick={onVolver}
            autoFocus
            className="flex items-center gap-2.5 py-3.5 text-base font-bold text-slate-900 active:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <ArrowLeft size={22} aria-hidden /> Volver
          </button>
          <button
            type="button"
            onClick={compartir}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Share2 size={15} aria-hidden /> Compartir
          </button>
        </div>
      </header>

      <main className="flex-1">
        {esDestacado ? (
          <>
            <div className={`relative h-56 w-full overflow-hidden sm:h-64 ${fondoProfesionalPorId(datos.id ?? nombre)}`}>
              {portada && !portadaFallida ? (
                <button
                  type="button"
                  onClick={() => setIndiceLightbox(0)}
                  aria-label={`Ampliar portada de ${nombre}`}
                  className="h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <img
                    src={portada}
                    alt={`${nombre}, portada`}
                    onError={() => setPortadaFallida(true)}
                    className="h-full w-full object-cover"
                  />
                </button>
              ) : (
                <div aria-hidden className="grid h-full w-full place-items-center">
                  <span className="grid h-20 w-20 place-items-center rounded-full border border-white/30 bg-white/20 text-2xl font-bold text-white backdrop-blur-xs">
                    {inicialesProfesional(nombre)}
                  </span>
                </div>
              )}

              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/50 to-transparent"
              />

              {imagenes.length > 0 && !portadaFallida && (
                <button
                  type="button"
                  onClick={() => setIndiceLightbox(0)}
                  className="absolute bottom-8 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-xs transition hover:bg-white"
                >
                  <Images size={13} aria-hidden className="text-rose-600" />
                  {imagenes.length > 1 ? `Ver ${imagenes.length} fotos` : 'Ampliar'}
                </button>
              )}
            </div>

            <div className="relative z-10 -mt-6 space-y-5 rounded-t-3xl bg-white px-4 pb-10 pt-5 shadow-[0_-6px_20px_rgba(15,23,42,0.06)] md:shadow-none">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {categoriaVisible && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      <BriefcaseBusiness size={13} aria-hidden className="text-slate-500" />
                      {categoriaVisible}
                    </span>
                  )}
                  {datos.urgencias24 && (
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                      Abierto 24hs
                    </span>
                  )}
                </div>

                <h1 className="flex min-w-0 items-start gap-1.5 text-2xl font-extrabold tracking-tight text-slate-950">
                  <span className="line-clamp-2 min-w-0 flex-1">{nombre}</span>
                  {datos.verificado === true && (
                    <BadgeCheck size={20} role="img" aria-label="Perfil verificado" className="mt-1 shrink-0 text-sky-500" />
                  )}
                </h1>

                <CalificacionCompacta promedio={promedio} total={totalVotos} />
              </div>

              {bannerVitrina && (
                <FranjaBannerVinculado
                  banner={bannerVitrina}
                  onVerDetalles={() => onVerVitrina?.(bannerVitrina)}
                  mostrarDetalles
                  textoAccion="Ver vitrina"
                />
              )}
              {bannerPerfil && (
                <FranjaBannerVinculado
                  banner={bannerPerfil}
                  onVerDetalles={() => setBannerDetallesAbiertos(true)}
                  mostrarDetalles={detallesBanner.tieneDetalles}
                />
              )}

              {linkWa && (
                <a
                  href={linkWa}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => registrarEventoMetrica({
                    tipo: 'whatsapp_click',
                    destinoId: datos.id,
                    origen: 'detalle_profesional',
                  })}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:bg-emerald-800"
                >
                  <MessageCircle size={20} aria-hidden /> Consultar por WhatsApp
                </a>
              )}

              <BloquePromocion texto={promocion} />

              {datos.descripcion && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Sobre el servicio</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{datos.descripcion}</p>
                </section>
              )}

              {(tieneHorarios || ubicacion) && (
                <div className={`grid gap-3 ${tieneHorarios && ubicacion ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {tieneHorarios && (
                    <section className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-slate-700 shadow-2xs ring-1 ring-slate-200/60">
                        <Clock size={17} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Horarios</h2>
                        {infoExtra.tieneDosTurnos ? (
                          <div className="mt-1 space-y-1 text-sm text-slate-800">
                            {infoExtra.dias && <p className="font-semibold text-slate-900">{infoExtra.dias}</p>}
                            <p className="font-medium leading-snug">
                              <span className="text-slate-500">Mañana:</span> {infoExtra.manana}
                            </p>
                            <p className="font-medium leading-snug">
                              <span className="text-slate-500">Tarde:</span> {infoExtra.tarde}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-0.5 text-sm font-medium leading-snug text-slate-800">{infoExtra.textoUnico}</p>
                        )}
                      </div>
                    </section>
                  )}

                  {ubicacion && (
                    <section className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-rose-600 shadow-2xs ring-1 ring-slate-200/60">
                        <MapPin size={17} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Ubicación</h2>
                        <p className="mt-0.5 text-sm font-medium leading-snug text-slate-800">{ubicacion}</p>
                      </div>
                    </section>
                  )}
                </div>
              )}

              <BloqueRedesSociales instagram={infoExtra.instagram} facebook={infoExtra.facebook} />

              <GaleriaTrabajosMosaico
                trabajos={trabajos}
                nombre={nombre}
                onAbrirFoto={(indiceGlobal) => setIndiceLightbox(indiceGlobal)}
              />

              <ResenasVecinos
                profesionalId={datos.id}
                comentarios={datos.comentarios}
                onResena={onResena}
                usuario={usuario}
                onIniciarSesion={onIniciarSesion}
              />

              {datos.cuentaGestionada === true && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
                  Perfil cargado por Red Trejo para el directorio local. Si sos el titular, contactanos para vincular tu Gmail y gestionarlo.
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <CabeceraGratuita
              foto={portada}
              nombre={nombre}
              categoriaVisible={categoriaVisible}
              promedio={promedio}
              totalVotos={totalVotos}
              clave={datos.id}
              verificado={datos.verificado}
            />

            <div className="space-y-5 p-4 pb-8">
              {bannerVitrina && (
                <FranjaBannerVinculado
                  banner={bannerVitrina}
                  onVerDetalles={() => onVerVitrina?.(bannerVitrina)}
                  mostrarDetalles
                  textoAccion="Ver vitrina"
                />
              )}
              {bannerPerfil && (
                <FranjaBannerVinculado
                  banner={bannerPerfil}
                  onVerDetalles={() => setBannerDetallesAbiertos(true)}
                  mostrarDetalles={detallesBanner.tieneDetalles}
                />
              )}

              <BloquePromocion texto={promocion} />

              {datos.descripcion && (
                <section>
                  <h2 className="mb-1 text-sm font-bold text-slate-900">Sobre el servicio</h2>
                  <p className="text-sm leading-relaxed text-slate-700">{datos.descripcion}</p>
                </section>
              )}

              {tieneHorarios && (
                <section>
                  <h2 className="mb-1 text-sm font-bold text-slate-900">Horarios de atención</h2>
                  {infoExtra.tieneDosTurnos ? (
                    <div className="flex items-start gap-2 text-sm text-slate-700">
                      <Clock size={17} aria-hidden className="mt-0.5 shrink-0 text-slate-500" />
                      <div className="space-y-0.5">
                        {infoExtra.dias && <p className="font-semibold text-slate-900">{infoExtra.dias}</p>}
                        <p><span className="text-slate-500">Mañana:</span> {infoExtra.manana}</p>
                        <p><span className="text-slate-500">Tarde:</span> {infoExtra.tarde}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="flex items-start gap-2 text-sm text-slate-700">
                      <Clock size={17} aria-hidden className="mt-0.5 shrink-0 text-slate-500" /> {infoExtra.textoUnico}
                    </p>
                  )}
                </section>
              )}

              {datos.urgencias24 && (
                <p className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  Abierto 24hs
                </p>
              )}

              {ubicacion && (
                <section>
                  <h2 className="mb-1 text-sm font-bold text-slate-900">Dirección</h2>
                  <p className="flex items-start gap-2 text-sm text-slate-700">
                    <MapPin size={17} aria-hidden className="mt-0.5 shrink-0 text-slate-500" />
                    {ubicacion}
                  </p>
                </section>
              )}

              <BloqueRedesSociales instagram={infoExtra.instagram} facebook={infoExtra.facebook} compacto />

              <ResenasVecinos
                profesionalId={datos.id}
                comentarios={datos.comentarios}
                onResena={onResena}
                usuario={usuario}
                onIniciarSesion={onIniciarSesion}
              />

              {datos.cuentaGestionada === true && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
                  Perfil cargado por Red Trejo para el directorio local. Si sos el titular, contactanos para vincular tu Gmail y gestionarlo.
                </p>
              )}
            </div>
          </>
        )}
      </main>

      {!esDestacado && (
        <footer className="sticky bottom-0 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:border-t md:bg-slate-50/70 md:p-5 md:pb-5">
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-sm text-slate-600">
              {datos.telefono ? 'Copiá el teléfono con el botón' : 'Este profesional no cargó teléfono'}
            </span>
            {datos.telefono && (
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-2 text-lg font-bold tabular-nums">
                    <Phone size={17} aria-hidden className="text-slate-800" />
                    <span className="select-all">{datos.telefono}</span>
                  </span>
                  <button
                    type="button"
                    onClick={copiarTelefono}
                    aria-label={telefonoCopiado ? 'Teléfono copiado' : 'Copiar teléfono'}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                      telefonoCopiado
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200/80 bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {telefonoCopiado ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                    {telefonoCopiado ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                {errorCopiar && <span role="alert" className="text-xs text-rose-700">No se pudo copiar. Mantené presionado el teléfono.</span>}
              </div>
            )}
          </div>
        </footer>
      )}

      {bannerDetallesAbiertos && bannerPerfil && detallesBanner?.tieneDetalles && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="banner-vinculado-titulo"
          onClick={() => setBannerDetallesAbiertos(false)}
          className="fixed inset-0 z-[110] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4"
        >
          <section
            onClick={(evento) => evento.stopPropagation()}
            className="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl"
          >
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Promoción vinculada</p>
                <h2 id="banner-vinculado-titulo" className="mt-1 text-lg font-extrabold text-slate-950">
                  {bannerPerfil.titulo || bannerPerfil.anunciante || 'Detalles de la promoción'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar detalles de la promoción"
                onClick={() => setBannerDetallesAbiertos(false)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
              >
                <X size={18} aria-hidden />
              </button>
            </header>

            {detallesBanner.imagen && (
              <img
                src={detallesBanner.imagen}
                alt=""
                className="mt-4 max-h-40 w-full rounded-xl object-cover"
              />
            )}
            {detallesBanner.anunciante && (
              <p className="mt-3 text-xs font-semibold text-slate-500">{detallesBanner.anunciante}</p>
            )}
            {detallesBanner.etiqueta && (
              <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                <Tag size={13} aria-hidden /> {detallesBanner.etiqueta}
              </p>
            )}
            {detallesBanner.campos.map((campo) => (
              <section key={campo.titulo} className="mt-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">{campo.titulo}</h3>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">{campo.texto}</p>
              </section>
            ))}
            <button
              type="button"
              onClick={() => setBannerDetallesAbiertos(false)}
              className="mt-4 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Cerrar
            </button>
          </section>
        </div>
      )}

      {indiceLightbox !== null && imagenes.length > 0 && (
        <VisorGaleriaPantallaCompleta
          key={indiceLightbox}
          imagenes={imagenes}
          indiceInicial={indiceLightbox}
          nombre={nombre}
          onCerrar={() => setIndiceLightbox(null)}
        />
      )}

      {avisoCompartir && (
        <p role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {avisoCompartir}
        </p>
      )}
    </div>
  );
}