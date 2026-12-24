import { createElement, useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowDown, ArrowLeft, ArrowUp, Briefcase, Crop, Hand, History, LockKeyhole, Mail, Megaphone,
  Package, Pencil, Phone, Plus, RefreshCw, Search, Shield, Sparkles, Star, Tag, Tags, Trash2, UserPlus, Users, X, XCircle,
} from 'lucide-react';
import Interruptor from '../common/Interruptor';
import ModalRecorteImagen from '../common/ModalRecorteImagen';
import NotificacionToast from '../common/NotificacionToast';
import Spinner from '../common/Spinner';
import { api } from '../../services/api';
import { limpiarFotosPendientes, subirFotosPendientes } from '../../services/cloudinary';
import { extraerGaleriaPublicidad, guardarDescripcionConGaleria, MAX_GALERIA_PUBLICIDAD } from '../../utils/galeriaPublicidad';
import {
  GRUPOS_ICONOS_CATEGORIA,
  iconoCategoria,
  sugerirIconoPorNombre,
} from '../../utils/catalogo';

const entradaForm = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600';
const botonPrimario = 'rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white shadow-sm shadow-rose-600/25 transition-colors hover:bg-rose-700 disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600';
const botonSecundario = 'rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-slate-800 active:bg-gray-100';
const ORIGENES_METRICAS = {
  tarjeta_profesional: {
    etiqueta: 'Tarjeta del listado',
    descripcion: 'Clic en WhatsApp desde una tarjeta de profesional.',
  },
  detalle_profesional: {
    etiqueta: 'Perfil del profesional',
    descripcion: 'Clic en WhatsApp desde el detalle del perfil.',
  },
  aviso_webview_rescate: {
    etiqueta: 'Ayuda para abrir la app',
    descripcion: 'Clic en WhatsApp desde el aviso del navegador integrado.',
  },
  detalle_clasificado: {
    etiqueta: 'Detalle del clasificado',
    descripcion: 'Clic en WhatsApp desde una publicación de Compra / Venta.',
  },
  detalle_publicidad: {
    etiqueta: 'Detalle de publicidad',
    descripcion: 'Clic en WhatsApp desde el detalle de un auspicio.',
  },
  perfil_renovacion: {
    etiqueta: 'Renovación desde el perfil',
    descripcion: 'Consulta para renovar un servicio desde el perfil propio.',
  },
  perfil_destacar: {
    etiqueta: 'Destacar desde el perfil',
    descripcion: 'Consulta para destacar un servicio desde el perfil propio.',
  },
  formulario_renovacion: {
    etiqueta: 'Formulario de renovación',
    descripcion: 'Consulta de renovación desde el formulario del servicio.',
  },
  modal_planes_premium: {
    etiqueta: 'Planes · profesional',
    descripcion: 'Consulta por WhatsApp desde la ventana de planes.',
  },
  modal_planes_publicidad: {
    etiqueta: 'Planes · publicidad',
    descripcion: 'Consulta por WhatsApp desde la ventana de planes.',
  },
};
const GRUPOS_DESTINO_METRICAS = {
  tarjeta_profesional: 'profesional',
  detalle_profesional: 'profesional',
  perfil_renovacion: 'profesional',
  perfil_destacar: 'profesional',
  formulario_renovacion: 'profesional',
  detalle_clasificado: 'clasificado',
  detalle_publicidad: 'publicidad',
};

const fechaLarga = (iso) => {
  const [y, m, d] = String(iso ?? '').slice(0, 10).split('-').map(Number);
  return y ? new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
};

function datosOrigenMetrica(origen) {
  return ORIGENES_METRICAS[origen] ?? {
    etiqueta: String(origen || 'Origen no disponible').replaceAll('_', ' '),
    descripcion: 'Lugar desde donde se inició el contacto por WhatsApp.',
  };
}

const esSinVencimiento = (fechaIso) => {
  const anio = Number(String(fechaIso ?? '').slice(0, 4));
  return !fechaIso || anio >= 2090;
};

function infoVencimiento(fechaIso, hoyIso) {
  if (!fechaIso || esSinVencimiento(fechaIso)) return null;
  const [y1, m1, d1] = String(fechaIso).slice(0, 10).split('-').map(Number);
  const [y2, m2, d2] = String(hoyIso || '').slice(0, 10).split('-').map(Number);
  if (!y1 || !y2) return null;
  const fVence = new Date(y1, (m1 || 1) - 1, d1 || 1);
  const fHoy = new Date(y2, (m2 || 1) - 1, d2 || 1);
  const dias = Math.round((fVence - fHoy) / 86_400_000);
  return { dias, vencido: dias < 0, porVencer: dias >= 0 && dias <= 5 };
}

function sumarMesesIso(fechaIso, meses) {
  const [y, m, d] = String(fechaIso || '').slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '';
  const fecha = new Date(y, m - 1 + meses, d);
  const yy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function ModalGestionSuscripcion({
  tipo,
  nombre,
  subtituloPlan,
  estaActiva,
  fechaActual,
  hoy,
  precioMensual,
  registros = [],
  procesando,
  onConfirmar,
  onCerrar,
}) {
  const [paso, setPaso] = useState('menu');
  const [duracion, setDuracion] = useState('1');
  const [fechaInicio, setFechaInicio] = useState(() => hoy || new Date().toISOString().slice(0, 10));
  const [fechaExacta, setFechaExacta] = useState(() => sumarMesesIso(hoy || new Date().toISOString().slice(0, 10), 1));
  const [confirmandoBaja, setConfirmandoBaja] = useState(false);

  const precioFormateado = precioMensual
    ? `$${Number(precioMensual).toLocaleString('es-AR')}`
    : tipo === 'servicio' ? '$15.000' : '$20.000';

  const vencimientoCalculado = duracion === 'sin_vencimiento'
    ? 'Sin vencimiento'
    : duracion === 'fecha'
      ? (fechaExacta ? fechaLarga(fechaExacta) : 'Elegí una fecha')
      : fechaLarga(sumarMesesIso(fechaInicio, Number(duracion)));

  const historialFiltrado = (Array.isArray(registros) ? registros : []).filter((r) =>
    sinTildes(r.texto).includes(sinTildes(nombre))
  );

  const ejecutarRenovacion = async (event) => {
    event.preventDefault();
    if (duracion === 'sin_vencimiento') {
      await onConfirmar({ accion: 'sin_vencimiento' });
    } else if (duracion === 'fecha') {
      if (!fechaExacta) return;
      await onConfirmar({ accion: 'fecha', vence: fechaExacta });
    } else {
      await onConfirmar({
        accion: 'renovar',
        meses: Number(duracion),
        fechaInicio,
      });
    }
    onCerrar();
  };

  const ejecutarCancelacion = async () => {
    await onConfirmar({ accion: 'cancelar' });
    onCerrar();
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onCerrar(); }}
      className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/45 p-4 backdrop-blur-xs"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-gestion-suscripcion"
        className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="titulo-gestion-suscripcion" className="text-lg font-bold text-slate-900">
              {paso === 'renovar'
                ? (estaActiva ? 'Renovar suscripción' : 'Activar suscripción')
                : paso === 'historial'
                  ? 'Historial de suscripción'
                  : 'Gestionar suscripción'}
            </h2>
            <p className="mt-0.5 truncate text-sm text-slate-500">
              {nombre} · {subtituloPlan}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {paso === 'menu' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setPaso('renovar')}
              className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-emerald-200 hover:bg-emerald-50/40"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <RefreshCw size={19} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-slate-900">{estaActiva ? 'Renovar suscripción' : 'Activar suscripción'}</p>
                <p className="text-xs text-slate-500">
                  {estaActiva ? 'Extender plazo o cambiar fecha de vencimiento' : `Activar plan (${precioFormateado}/mes)`}
                </p>
              </div>
            </button>

            {estaActiva && (
              !confirmandoBaja ? (
                <button
                  type="button"
                  onClick={() => setConfirmandoBaja(true)}
                  className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-rose-200 hover:bg-rose-50/40"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                    <XCircle size={19} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">Cancelar suscripción</p>
                    <p className="text-xs text-slate-500">
                      {tipo === 'servicio' ? 'Volver a perfil gratuito y quitar sello' : 'Pausar publicidad y quitar vigencia'}
                    </p>
                  </div>
                </button>
              ) : (
                <div role="alert" className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-3.5">
                  <p className="text-sm font-semibold text-rose-950">
                    ¿Confirmás cancelar la suscripción actual de {nombre}?
                  </p>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setConfirmandoBaja(false)} className={botonSecundario}>
                      No, volver
                    </button>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={ejecutarCancelacion}
                      className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {procesando && <Spinner />} Sí, cancelar
                    </button>
                  </div>
                </div>
              )
            )}

            <button
              type="button"
              onClick={() => setPaso('historial')}
              className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-blue-200 hover:bg-blue-50/40"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <History size={19} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-slate-900">Historial</p>
                <p className="text-xs text-slate-500">Ver cambios de esta suscripción</p>
              </div>
            </button>
          </div>
        )}

        {paso === 'renovar' && (
          <form onSubmit={ejecutarRenovacion} className="space-y-4">
            <p className="text-sm text-slate-600">
              Elegí el plazo y la fecha de inicio para calcular el vencimiento.
            </p>

            <CampoAdmin id="suscripcion-duracion" etiqueta="Duración del plan">
              <select
                id="suscripcion-duracion"
                value={duracion}
                onChange={(e) => setDuracion(e.target.value)}
                className={entradaForm}
              >
                <option value="1">1 mes ({precioFormateado})</option>
                <option value="3">3 meses</option>
                <option value="6">6 meses</option>
                <option value="12">1 año (12 meses)</option>
                <option value="sin_vencimiento">Sin vencimiento (permanente)</option>
                <option value="fecha">Elegir fecha exacta</option>
              </select>
            </CampoAdmin>

            {duracion === 'fecha' ? (
              <CampoAdmin id="suscripcion-fecha-exacta" etiqueta="Fecha de vencimiento">
                <input
                  id="suscripcion-fecha-exacta"
                  type="date"
                  required
                  value={fechaExacta}
                  onChange={(e) => setFechaExacta(e.target.value)}
                  className={entradaForm}
                />
              </CampoAdmin>
            ) : duracion !== 'sin_vencimiento' && (
              <CampoAdmin id="suscripcion-fecha-inicio" etiqueta="Fecha de inicio">
                <input
                  id="suscripcion-fecha-inicio"
                  type="date"
                  required
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className={entradaForm}
                />
                {estaActiva && fechaActual && !esSinVencimiento(fechaActual) && fechaActual >= hoy && (
                  <button
                    type="button"
                    onClick={() => setFechaInicio(String(fechaActual).slice(0, 10))}
                    className="mt-1.5 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Continuar desde vencimiento actual ({fechaLarga(fechaActual)})
                  </button>
                )}
              </CampoAdmin>
            )}

            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm">
              <span className="text-slate-500">Nuevo vencimiento: </span>
              <span className="font-bold text-slate-900">{vencimientoCalculado}</span>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setPaso('menu')} className={botonSecundario}>
                Volver
              </button>
              <button
                type="submit"
                disabled={procesando}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {procesando && <Spinner />}
                {estaActiva ? 'Renovar' : 'Activar'}
              </button>
            </div>
          </form>
        )}

        {paso === 'historial' && (
          <div className="space-y-3">
            {historialFiltrado.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
                Todavía no hay movimientos registrados para {nombre}.
              </p>
            ) : (
              <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 px-3">
                {historialFiltrado.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 py-2.5">
                    <p className="text-sm text-slate-800">{r.texto}</p>
                    <time dateTime={r.fecha} className="shrink-0 text-xs text-slate-400">
                      {formatoFechaHora(r.fecha)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-end pt-1">
              <button type="button" onClick={() => setPaso('menu')} className={botonSecundario}>
                Volver
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CampoAdmin({ id, etiqueta, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-900">{etiqueta}</label>
      {children}
    </div>
  );
}

function FormularioPatrocinio({ inicial, profesionales, onCancelar, onGuardar }) {
  const { descripcion: descripcionInicial, galeria: galeriaInicial } = extraerGaleriaPublicidad(inicial?.descripcion);
  const [v, setV] = useState({
    anunciante: inicial?.anunciante ?? '', titulo: inicial?.titulo ?? '', detalle: inicial?.detalle ?? '',
    etiqueta: inicial?.etiqueta ?? '', sub: inicial?.sub ?? '', whatsapp: inicial?.whatsapp ?? '',
    descripcion: descripcionInicial, condiciones: inicial?.condiciones ?? '', vence: inicial?.vence ?? '',
    imagen: inicial?.imagen ?? '', profesionalId: inicial?.profesionalId != null ? String(inicial.profesionalId) : '',
    modoApertura: inicial?.modoApertura === 'vitrina' ? 'vitrina' : 'perfil',
  });
  const [galeria, setGaleria] = useState(galeriaInicial);
  const [subiendoGaleria, setSubiendoGaleria] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorImagen, setErrorImagen] = useState('');
  const [errorGaleria, setErrorGaleria] = useState('');
  const [imagenNoHorizontal, setImagenNoHorizontal] = useState(false);
  const [archivoBannerRecorte, setArchivoBannerRecorte] = useState(null);
  const [originalBanner, setOriginalBanner] = useState(null);
  const [colaGaleriaRecorte, setColaGaleriaRecorte] = useState([]);
  const [reencuadrandoGaleriaUrl, setReencuadrandoGaleriaUrl] = useState(null);
  const [originalesGaleria, setOriginalesGaleria] = useState(() => new Map());
  const selectorImagen = useRef(null);
  const selectorGaleria = useRef(null);
  const pendientesBannerRef = useRef(new Map());
  const pendientesGaleriaRef = useRef(originalesGaleria);

  useEffect(() => {
    pendientesGaleriaRef.current = originalesGaleria;
  }, [originalesGaleria]);

  useEffect(() => () => {
    limpiarFotosPendientes(pendientesBannerRef);
    limpiarFotosPendientes(pendientesGaleriaRef);
  }, []);

  const poner = (campo) => (e) => setV((x) => ({ ...x, [campo]: e.target.value }));
  const completo = v.anunciante.trim() && v.titulo.trim() && v.vence;
  const subiendo = subiendoImagen || subiendoGaleria;
  const ocupado = subiendo || guardando;
  const puedeGuardar = !subiendo && !guardando && (Boolean(v.imagen) || Boolean(completo));
  const archivoActualGaleria = colaGaleriaRecorte[0] ?? null;

  const cargarImagen = (evento) => {
    const archivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!archivo) return;
    setErrorImagen('');
    setImagenNoHorizontal(false);
    setArchivoBannerRecorte(archivo);
  };

  const confirmarRecorteBanner = (archivoRecortado) => {
    const original = archivoBannerRecorte;
    setArchivoBannerRecorte(null);
    setErrorImagen('');
    setImagenNoHorizontal(false);
    if (!archivoRecortado) return;

    const previewUrl = URL.createObjectURL(archivoRecortado);
    pendientesBannerRef.current.set(previewUrl, {
      archivo: archivoRecortado,
      previewUrl,
      pendienteSubida: true,
    });
    if (original) setOriginalBanner(original);
    setV((actual) => ({ ...actual, imagen: previewUrl }));
  };

  const cargarGaleria = (evento) => {
    const archivos = Array.from(evento.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    evento.target.value = '';
    if (!archivos.length) return;
    const disponibles = MAX_GALERIA_PUBLICIDAD - galeria.length;
    if (archivos.length > disponibles) {
      setErrorGaleria(`Podés agregar hasta ${MAX_GALERIA_PUBLICIDAD} imágenes adicionales.`);
      return;
    }
    setErrorGaleria('');
    setReencuadrandoGaleriaUrl(null);
    setColaGaleriaRecorte(archivos);
  };

  const avanzarColaGaleria = () => {
    setColaGaleriaRecorte((actual) => actual.slice(1));
    setReencuadrandoGaleriaUrl(null);
  };

  const confirmarRecorteGaleria = (archivoRecortado) => {
    const original = archivoActualGaleria;
    const urlAReemplazar = reencuadrandoGaleriaUrl;
    avanzarColaGaleria();
    setErrorGaleria('');
    if (!archivoRecortado) return;

    const previewUrl = URL.createObjectURL(archivoRecortado);
    const siguientes = new Map(originalesGaleria);
    siguientes.set(previewUrl, {
      archivo: archivoRecortado,
      original: original ?? null,
      previewUrl,
      pendienteSubida: true,
    });
    pendientesGaleriaRef.current = siguientes;
    setOriginalesGaleria(siguientes);
    if (urlAReemplazar) {
      setGaleria((actual) => actual.map((url) => (url === urlAReemplazar ? previewUrl : url)));
    } else {
      setGaleria((actual) => [...actual, previewUrl].slice(0, MAX_GALERIA_PUBLICIDAD));
    }
  };

  const reencuadrarItemGaleria = (url) => {
    const entrada = originalesGaleria.get(url);
    if (!entrada?.archivo) return;
    setReencuadrandoGaleriaUrl(url);
    setColaGaleriaRecorte([entrada.archivo]);
  };

  const quitarItemGaleria = (url) => {
    const entrada = originalesGaleria.get(url);
    const urlBlob = entrada?.previewUrl?.startsWith('blob:')
      ? entrada.previewUrl
      : (url.startsWith('blob:') ? url : null);
    if (urlBlob) URL.revokeObjectURL(urlBlob);
    const siguientes = new Map(originalesGaleria);
    siguientes.delete(url);
    pendientesGaleriaRef.current = siguientes;
    setOriginalesGaleria(siguientes);
    setGaleria((actual) => actual.filter((imagen) => imagen !== url));
  };

  const quitarBanner = () => {
    const entrada = pendientesBannerRef.current.get(v.imagen);
    const urlBlob = entrada?.previewUrl?.startsWith('blob:')
      ? entrada.previewUrl
      : (typeof v.imagen === 'string' && v.imagen.startsWith('blob:') ? v.imagen : null);
    if (urlBlob) URL.revokeObjectURL(urlBlob);
    pendientesBannerRef.current.delete(v.imagen);
    setV((actual) => ({ ...actual, imagen: '' }));
    setOriginalBanner(null);
    setImagenNoHorizontal(false);
  };

  const guardar = async () => {
    if (!puedeGuardar) return;
    setGuardando(true);
    setErrorImagen('');
    setErrorGaleria('');
    let etapa = 'imagen';
    try {
      const entradaBanner = pendientesBannerRef.current.get(v.imagen);
      setSubiendoImagen(Boolean(entradaBanner?.pendienteSubida && !entradaBanner.urlSubida));
      const [imagenFinal] = v.imagen
        ? await subirFotosPendientes([v.imagen], pendientesBannerRef)
        : [null];

      const pendientesGaleria = pendientesGaleriaRef.current;
      etapa = 'galeria';
      const haySubidasGaleria = galeria.some((url) => {
        const entrada = pendientesGaleria.get(url);
        return entrada?.pendienteSubida && !entrada.urlSubida;
      });
      setSubiendoGaleria(haySubidasGaleria);
      const galeriaFinal = await subirFotosPendientes(galeria, pendientesGaleria);

      etapa = 'guardado';
      const vencimientoPredeterminado = `${new Date().getFullYear() + 10}-12-31`;
      const guardado = await onGuardar({
        ...v,
        anunciante: v.anunciante.trim() || 'Comercio local',
        titulo: v.titulo.trim() || 'Promoción',
        descripcion: guardarDescripcionConGaleria(v.descripcion, galeriaFinal),
        vence: v.vence || vencimientoPredeterminado,
        profesionalId: v.profesionalId,
        modoApertura: v.modoApertura,
        etiqueta: v.etiqueta.trim() || null,
        imagen: imagenFinal || null,
      });
      if (guardado) {
        limpiarFotosPendientes(pendientesBannerRef);
        limpiarFotosPendientes(pendientesGaleriaRef);
        onCancelar();
      } else {
        setErrorImagen('No se pudo guardar el patrocinio. Las imágenes quedan disponibles para reintentar.');
      }
    } catch (error) {
      const mensaje = error?.message || 'No se pudo guardar el patrocinio. Probá de nuevo.';
      if (etapa === 'galeria') setErrorGaleria(mensaje);
      else setErrorImagen(mensaje);
    } finally {
      setSubiendoImagen(false);
      setSubiendoGaleria(false);
      setGuardando(false);
    }
  };

  return (
    <section aria-label={inicial ? 'Editar patrocinio' : 'Nuevo patrocinio'} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4">
      <h2 className="font-bold text-slate-900">{inicial ? 'Editar patrocinio' : 'Nuevo patrocinio'}</h2>
      <CampoAdmin id="pat-imagen" etiqueta="Imagen principal del banner (opcional)">
        <p className="mb-2 text-xs text-slate-600">Medida ideal: 1200 × 480 px (horizontal panorámico · JPG, PNG o WebP). Podés reencuadrarla al subir.</p>
        {v.imagen ? (
          <div className="max-w-md space-y-3">
            <div className="h-36 w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img src={v.imagen} alt="Vista previa del banner publicitario"
                   onLoad={(evento) => setImagenNoHorizontal(evento.currentTarget.naturalWidth <= evento.currentTarget.naturalHeight)}
                   className="h-full w-full object-cover object-center" />
            </div>
            {imagenNoHorizontal && (
              <p role="status" className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600">
                Vista previa recortada al centro: en el inicio se verá esta franja y al tocarla se abrirá completa.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={ocupado} onClick={() => selectorImagen.current?.click()}
                      className={botonSecundario}>
                {subiendoImagen ? 'Subiendo imagen...' : 'Reemplazar imagen'}
              </button>
              {originalBanner && (
                <button type="button" disabled={ocupado} onClick={() => setArchivoBannerRecorte(originalBanner)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50">
                  <Crop size={16} aria-hidden /> Reencuadrar
                </button>
              )}
              <button type="button" disabled={ocupado} onClick={() => {
                quitarBanner();
              }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50">
                ✕ Quitar imagen
              </button>
            </div>
          </div>
        ) : (
          <button type="button" disabled={ocupado} onClick={() => selectorImagen.current?.click()}
                  className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60">
            {subiendoImagen ? <><Spinner /> Subiendo imagen...</> : 'Elegir imagen del banner'}
          </button>
        )}
        <input ref={selectorImagen} id="pat-imagen" type="file" accept="image/jpeg,image/png,image/webp"
               disabled={ocupado} onChange={cargarImagen} className="sr-only" />
        {errorImagen && <p role="alert" className="mt-2 text-xs text-rose-600">{errorImagen}</p>}
      </CampoAdmin>

      <CampoAdmin id="pat-galeria" etiqueta="Más imágenes / catálogo o info extra (opcional)">
        <p className="mb-2 text-xs text-slate-600">Hasta {MAX_GALERIA_PUBLICIDAD} imágenes adicionales con reencuadre. JPG, PNG o WebP.</p>
        {galeria.length > 0 && (
          <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {galeria.map((url, indice) => (
              <li key={url} className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img src={url} alt={`Imagen adicional ${indice + 1}`} className="h-32 w-full object-cover" />
                <div className="absolute right-2 top-2 flex items-center gap-1">
                  {originalesGaleria.has(url) && (
                    <button type="button" disabled={ocupado}
                            onClick={() => reencuadrarItemGaleria(url)}
                            aria-label={`Reencuadrar imagen adicional ${indice + 1}`}
                            title="Reencuadrar"
                            className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-700 shadow-sm hover:text-rose-700">
                      <Crop size={15} aria-hidden />
                    </button>
                  )}
                  <button type="button" disabled={ocupado}
                          onClick={() => quitarItemGaleria(url)}
                          aria-label={`Quitar imagen adicional ${indice + 1}`}
                          title="Quitar"
                          className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-700 shadow-sm hover:text-rose-700">
                    <X size={17} aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {galeria.length < MAX_GALERIA_PUBLICIDAD && (
          <button type="button" disabled={ocupado} onClick={() => selectorGaleria.current?.click()}
                  className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60">
            {subiendoGaleria ? 'Subiendo imágenes...' : 'Agregar imágenes'}
          </button>
        )}
        <input ref={selectorGaleria} id="pat-galeria" type="file" accept="image/jpeg,image/png,image/webp"
               multiple disabled={ocupado} onChange={cargarGaleria} className="sr-only" />
        {errorGaleria && <p role="alert" className="mt-2 text-xs text-rose-600">{errorGaleria}</p>}
      </CampoAdmin>

      <CampoAdmin id="pat-anunciante" etiqueta="Comercio (opcional)">
        <input id="pat-anunciante" className={entradaForm} value={v.anunciante} onChange={poner('anunciante')} placeholder="Ej. Ferretería Centro" />
      </CampoAdmin>
      <CampoAdmin id="pat-profesional" etiqueta="Vincular con un profesional o comercio (opcional)">
        <select id="pat-profesional" className={entradaForm} value={v.profesionalId} onChange={poner('profesionalId')}>
          <option value="">Publicidad independiente</option>
          {profesionales.filter((profesional) => (
            profesional.activo !== false || String(profesional.id) === v.profesionalId
          )).map((profesional) => (
            <option key={profesional.id} value={profesional.id}>
              {profesional.nombre} · {profesional.categoria || 'Sin categoría'}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">Vinculá opcionalmente esta campaña con una ficha de profesional.</p>
      </CampoAdmin>
      <CampoAdmin id="pat-modo-apertura" etiqueta="Al tocar el banner">
        <select
          id="pat-modo-apertura"
          className={entradaForm}
          value={v.modoApertura}
          onChange={poner('modoApertura')}
        >
          <option value="perfil">Perfil directo</option>
          <option value="vitrina">Vitrina de producto</option>
        </select>
        <p className="mt-1 text-xs text-slate-500">
          Perfil abre el profesional vinculado; vitrina presenta la campaña y permite ir al perfil.
        </p>
      </CampoAdmin>
      <CampoAdmin id="pat-titulo" etiqueta="Título (opcional)">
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
      <CampoAdmin id="pat-vence" etiqueta="Fecha de vencimiento (opcional)">
        <input id="pat-vence" type="date" className={entradaForm} value={v.vence} onChange={poner('vence')} />
      </CampoAdmin>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={guardando || subiendo} onClick={onCancelar} className={botonSecundario}>Cancelar</button>
        <button type="button" disabled={!puedeGuardar} onClick={guardar} className={botonPrimario}>
          {subiendo ? 'Subiendo fotos...' : guardando ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
      {!v.imagen && !completo && (
        <p className="text-xs text-slate-600">Para publicar sin imagen, completá comercio, título y fecha de vencimiento.</p>
      )}

      {archivoBannerRecorte && (
        <ModalRecorteImagen
          key={`banner-${archivoBannerRecorte.name}-${archivoBannerRecorte.lastModified}-${archivoBannerRecorte.size}`}
          archivo={archivoBannerRecorte}
          aspectoInicial="16:9"
          permitirCambiarAspecto
          onConfirmar={confirmarRecorteBanner}
          onCancelar={() => setArchivoBannerRecorte(null)}
        />
      )}

      {archivoActualGaleria && (
        <ModalRecorteImagen
          key={`gal-${archivoActualGaleria.name}-${archivoActualGaleria.lastModified}-${archivoActualGaleria.size}`}
          archivo={archivoActualGaleria}
          aspectoInicial="4:3"
          permitirCambiarAspecto
          onConfirmar={confirmarRecorteGaleria}
          onCancelar={avanzarColaGaleria}
        />
      )}
    </section>
  );
}

function SeccionPublicidad({ datos, acciones }) {
  const [editando, setEditando] = useState(null);
  const [gestionando, setGestionando] = useState(null);
  const { patrocinios, hoy, registros, planes, profesionales = [] } = datos;
  const clicsTotales = patrocinios.reduce((total, banner) => total + Math.max(0, Number(banner.clics) || 0), 0);
  const patrociniosVigentes = patrocinios.filter((banner) => (
    banner.activo !== false && !infoVencimiento(banner.vence, hoy)?.vencido
  )).length;

  if (editando !== null) {
    const inicial = editando === 'nuevo' ? null : patrocinios.find((b) => b.id === editando) ?? null;
    return (
      <FormularioPatrocinio
        inicial={inicial}
        profesionales={profesionales}
        onCancelar={() => setEditando(null)}
        onGuardar={(v) => acciones.guardarPatrocinio(v, inicial?.id ?? null)}
      />
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setEditando('nuevo')}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 font-semibold text-white shadow-sm shadow-rose-600/25 transition-colors hover:bg-rose-700"
      >
        <Plus size={18} aria-hidden /> Agregar patrocinio
      </button>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4">
          <p className="text-3xl font-extrabold leading-none tabular-nums text-rose-950">{clicsTotales}</p>
          <p className="mt-2 text-xs font-semibold text-rose-800">Clics acumulados</p>
          <p className="mt-1 text-[11px] text-rose-700">Todos los auspicios</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
          <p className="text-3xl font-extrabold leading-none tabular-nums text-emerald-950">{patrociniosVigentes}</p>
          <p className="mt-2 text-xs font-semibold text-emerald-800">Patrocinios vigentes</p>
          <p className="mt-1 text-[11px] text-emerald-700">Activos y no vencidos</p>
        </div>
      </div>
      <p className="text-xs text-slate-500">Se registran clics, no impresiones; por eso no se calcula CTR.</p>

      <ul className="space-y-2">
        {patrocinios.map((b, indice) => {
          const sinVenc = esSinVencimiento(b.vence);
          const info = sinVenc ? null : infoVencimiento(b.vence, hoy);
          const vencido = Boolean(info?.vencido);
          const activo = b.activo !== false;
          const vigente = activo && !vencido;
          const moviendo = acciones.estaProcesando('orden-patrocinios');

          const mover = (delta) => {
            const destino = indice + delta;
            if (destino < 0 || destino >= patrocinios.length || moviendo) return;
            const ids = patrocinios.map((banner) => banner.id);
            [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
            acciones.reordenarPatrocinios(ids);
          };

          return (
            <li key={b.id} className={`rounded-2xl border border-gray-200 bg-white p-3 ${vigente ? '' : 'opacity-75'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900">{b.anunciante}</p>
                  <p className="truncate text-sm text-slate-500">{b.titulo}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {vencido ? (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">Vencido</span>
                    ) : activo ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Activo</span>
                    ) : (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">Pausado</span>
                    )}

                    {sinVenc ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Sin vencimiento
                      </span>
                    ) : info && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          info.vencido
                            ? 'bg-red-50 text-red-700'
                            : info.porVencer
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {info.vencido
                          ? `Venció el ${fechaLarga(b.vence)}`
                          : info.dias === 0
                            ? 'Vence hoy'
                            : `Quedan ${info.dias} ${info.dias === 1 ? 'día' : 'días'} · ${fechaLarga(b.vence)}`}
                      </span>
                    )}

                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-blue-700">
                      {Number(b.clics) || 0} {Number(b.clics) === 1 ? 'clic' : 'clics'}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => mover(-1)}
                      disabled={indice === 0 || moviendo}
                      aria-label={`Mover ${b.anunciante} una posición arriba`}
                      title="Mover arriba"
                      className="grid h-7 w-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowUp size={15} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => mover(1)}
                      disabled={indice === patrocinios.length - 1 || moviendo}
                      aria-label={`Mover ${b.anunciante} una posición abajo`}
                      title="Mover abajo"
                      className="grid h-7 w-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowDown size={15} aria-hidden />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditando(b.id)}
                    aria-label={`Editar ${b.anunciante}`}
                    title="Editar"
                    className="grid h-10 w-10 place-items-center rounded-xl text-gray-600 hover:bg-gray-100 active:bg-gray-100"
                  >
                    <Pencil size={18} aria-hidden />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setGestionando(b)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  Gestionar suscripción
                </button>

                <Interruptor
                  activo={activo}
                  procesando={acciones.estaProcesando(`banner-${b.id}`)}
                  onCambio={() => acciones.alternarPatrocinio(b.id)}
                  etiqueta={`${activo ? 'Pausar' : 'Activar'} ${b.anunciante}`}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {gestionando && (
        <ModalGestionSuscripcion
          tipo="publicidad"
          nombre={gestionando.anunciante}
          subtituloPlan={gestionando.titulo || 'Publicidad en carrusel'}
          estaActiva={gestionando.activo !== false && !(gestionando.vence && gestionando.vence < hoy)}
          fechaActual={gestionando.vence}
          hoy={hoy}
          precioMensual={planes?.precioPublicidad}
          registros={registros}
          procesando={acciones.estaProcesando(`banner-${gestionando.id}`)}
          onConfirmar={(payload) => acciones.extenderBanner(gestionando.id, payload)}
          onCerrar={() => setGestionando(null)}
        />
      )}
    </>
  );
}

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
    const limpiarLista = (lista, lugar) => lista
      .filter((x) => x.hora && String(x[lugar] ?? '').trim())
      .map((x) => ({ hora: x.hora, [lugar]: x[lugar].trim() }))
      .sort((a, b) => a.hora.localeCompare(b.hora));
    onGuardar({ entrada: limpiarLista(filas.entrada, 'origen'), salida: limpiarLista(filas.salida, 'destino') });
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
  const [guardandoBotones, setGuardandoBotones] = useState(false);
  const mostrarColectivos = datos.planes?.mostrarColectivos !== false;
  const mostrarSos = datos.planes?.mostrarSos !== false;

  const alternarBoton = async (campo, valorActual) => {
    if (guardandoBotones || !acciones?.guardarPlanes) return;
    setGuardandoBotones(true);
    try {
      await acciones.guardarPlanes({
        ...(datos.planes ?? {}),
        [campo]: !valorActual,
      });
    } finally {
      setGuardandoBotones(false);
    }
  };

  return (
    <>
      <TarjetaPueblo
        titulo="Botones en la barra superior"
        ayuda="Activá o desactivá los accesos directos que ven los vecinos arriba."
      >
        <div className="space-y-3">
          <FilaInterruptor
            titulo="Horarios de colectivos"
            subtitulo={mostrarColectivos ? 'Visible en la pantalla principal' : 'Oculto en la pantalla principal'}
            activo={mostrarColectivos}
            procesando={guardandoBotones}
            onCambio={() => alternarBoton('mostrarColectivos', mostrarColectivos)}
            etiqueta="Mostrar botón de horarios de colectivos"
          />
          <div className="border-t border-gray-100 pt-3">
            <FilaInterruptor
              titulo="Teléfonos de emergencia (S.O.S.)"
              subtitulo={mostrarSos ? 'Visible en la pantalla principal' : 'Oculto en la pantalla principal'}
              activo={mostrarSos}
              procesando={guardandoBotones}
              onCambio={() => alternarBoton('mostrarSos', mostrarSos)}
              etiqueta="Mostrar botón de teléfonos S.O.S."
            />
          </div>
        </div>
      </TarjetaPueblo>

      <FormFarmacia farmacia={datos.farmacia} onGuardar={acciones.guardarFarmacia} />
      <FormColectivos colectivos={datos.colectivos} onGuardar={acciones.guardarColectivos} />
      <FormSos emergencias={datos.emergencias} onGuardar={acciones.guardarSos} />
    </>
  );
}

function SeccionPlanes({ planes, onGuardar }) {
const [v, setV] = useState({
 whatsappVentas: planes?.whatsappVentas ?? '',
 precioPremium: planes?.precioPremium ?? '15000',
 mostrarPrecioPremium: planes?.mostrarPrecioPremium !== false,
 notaPremium: planes?.notaPremium ?? '',
 precioPublicidad: planes?.precioPublicidad ?? '22000',
 mostrarPrecioPublicidad: planes?.mostrarPrecioPublicidad !== false,
 notaPublicidad: planes?.notaPublicidad ?? '',
});
const [guardando, setGuardando] = useState(false);

const poner = (campo) => (e) => setV((actual) => ({ ...actual, [campo]: e.target.value }));
const telefonoLimpio = String(v.whatsappVentas ?? '').replace(/\D/g, '');
const enlacePrueba = telefonoLimpio.length >= 8
 ? `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent('Hola! Prueba de enlace comercial de Red Trejo.')}`
 : null;

const guardar = async () => {
 if (guardando) return;
 setGuardando(true);
 try {
   await onGuardar({
     ...(planes ?? {}),
     ...v,
     whatsappVentas: telefonoLimpio,
     precioPremium: String(v.precioPremium ?? '').trim() || '15000',
     notaPremium: String(v.notaPremium ?? '').trim(),
     precioPublicidad: String(v.precioPublicidad ?? '').trim() || '22000',
     notaPublicidad: String(v.notaPublicidad ?? '').trim(),
   });
 } finally {
   setGuardando(false);
 }
};

return (
 <div className="space-y-4">
   <TarjetaPueblo
     titulo="WhatsApp de ventas y consultas"
     ayuda="Ingresá tu número con código de país (549) y característica sin 0 ni 15. Ej: 5493575123456"
   >
     <CampoAdmin id="plan-whatsapp" etiqueta="Número de WhatsApp comercial">
       <input
         id="plan-whatsapp"
         type="tel"
         inputMode="numeric"
         className={entradaForm}
         value={v.whatsappVentas}
         onChange={poner('whatsappVentas')}
         placeholder="5493575123456"
       />
     </CampoAdmin>
     {enlacePrueba && (
       <a
         href={enlacePrueba}
         target="_blank"
         rel="noopener noreferrer"
         className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
       >
         Probar enlace de WhatsApp →
       </a>
     )}
   </TarjetaPueblo>

   <TarjetaPueblo
     titulo="Plan Profesional (Servicios y Oficios)"
     ayuda="Para prestadores que quieren aparecer primeros y sumar galería de fotos."
   >
     <CampoAdmin id="plan-precio-premium" etiqueta="Precio mensual (en pesos)">
       <input
         id="plan-precio-premium"
         type="text"
         inputMode="numeric"
         className={entradaForm}
         value={v.precioPremium}
         onChange={poner('precioPremium')}
         placeholder="15000"
       />
     </CampoAdmin>
     <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5">
       <div>
         <p className="text-sm font-semibold text-slate-900">Mostrar precio público</p>
         <p className="text-xs text-slate-500">Si lo apagás, la tarjeta dirá «Consultar valor».</p>
       </div>
       <Interruptor
         activo={v.mostrarPrecioPremium}
         onCambio={() => setV((actual) => ({ ...actual, mostrarPrecioPremium: !actual.mostrarPrecioPremium }))}
         etiqueta="Mostrar precio del Plan Profesional"
       />
     </div>
     <CampoAdmin id="plan-nota-premium" etiqueta="Nota o promoción (opcional)">
       <input
         id="plan-nota-premium"
         className={entradaForm}
         value={v.notaPremium}
         onChange={poner('notaPremium')}
         placeholder="Ej. Primer mes sin cargo para rubros nuevos"
       />
     </CampoAdmin>
   </TarjetaPueblo>

   <TarjetaPueblo
     titulo="Publicidad para Comercios"
     ayuda="Banners destacados en el carrusel superior del inicio."
   >
     <CampoAdmin id="plan-precio-pub" etiqueta="Precio mensual de referencia (en pesos)">
       <input
         id="plan-precio-pub"
         type="text"
         inputMode="numeric"
         className={entradaForm}
         value={v.precioPublicidad}
         onChange={poner('precioPublicidad')}
         placeholder="22000"
       />
     </CampoAdmin>
     <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5">
       <div>
         <p className="text-sm font-semibold text-slate-900">Mostrar precio público</p>
         <p className="text-xs text-slate-500">Si lo apagás, la tarjeta dirá «Consultar disponibilidad».</p>
       </div>
       <Interruptor
         activo={v.mostrarPrecioPublicidad}
         onCambio={() => setV((actual) => ({ ...actual, mostrarPrecioPublicidad: !actual.mostrarPrecioPublicidad }))}
         etiqueta="Mostrar precio de Publicidad"
       />
     </div>
     <CampoAdmin id="plan-nota-pub" etiqueta="Nota o promoción (opcional)">
       <input
         id="plan-nota-pub"
         className={entradaForm}
         value={v.notaPublicidad}
         onChange={poner('notaPublicidad')}
         placeholder="Ej. Incluye banner arriba de todo y 2 cambios de imagen por mes"
       />
     </CampoAdmin>
   </TarjetaPueblo>

   <button
     type="button"
     disabled={guardando}
     onClick={guardar}
     className={`${botonPrimario} w-full`}
   >
     {guardando ? 'Guardando configuración...' : 'Guardar configuración comercial'}
   </button>
 </div>
);
}

/* ───────── Panel Admin ───────── */
const SECCIONES_ADMIN = [
  ['usuarios', 'Usuarios y Perfiles', Users],
  ['servicios', 'Servicios', Briefcase],
  ['clasificados', 'Compra / Venta', Package],
  ['categorias', 'Categorías', Tags],
  ['publicidad', 'Publicidades', Megaphone],
  ['planes', 'Planes', Sparkles],
  ['actividad', 'Actividad y Utilidades', Activity],
];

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

function Insignia({ tipo, children }) {
  const estilos = {
    ok: 'bg-emerald-50 text-emerald-700', pausa: 'bg-gray-100 text-gray-500',
    premium: 'bg-blue-50 text-blue-700', alerta: 'bg-red-50 text-red-700', neutro: 'bg-gray-100 text-slate-600',
  };
  return <span className={`rounded-full px-2 py-0.5 text-[11px] ${estilos[tipo] ?? estilos.neutro}`}>{children}</span>;
}

function FilaInterruptor({ titulo, subtitulo, activo, onCambio, etiqueta, procesando = false }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{titulo}</p>
        {subtitulo && <p className="text-xs text-slate-500">{subtitulo}</p>}
      </div>
      <Interruptor activo={activo} onCambio={onCambio} etiqueta={etiqueta} procesando={procesando} />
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

function ModalCrearCuenta({ onCerrar, onCrear }) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [abrirPerfil, setAbrirPerfil] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const enviar = async (event) => {
    event.preventDefault();
    setGuardando(true);
    try {
      if (await onCrear({ nombre: nombre.trim(), email: email.trim() }, abrirPerfil)) onCerrar();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCerrar(); }}
         className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <form role="dialog" aria-modal="true" aria-labelledby="crear-cuenta-titulo" onSubmit={enviar}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="crear-cuenta-titulo" className="text-lg font-bold text-slate-900">Crear cuenta</h2>
            <p className="mt-1 text-sm text-slate-500">Podés crear el perfil solo con su nombre y vincular el Gmail después.</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar"
                  className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={18} aria-hidden /></button>
        </div>
        <CampoAdmin id="crear-usuario-nombre" etiqueta="Nombre">
          <input id="crear-usuario-nombre" autoFocus maxLength={120} required value={nombre}
                 onChange={(event) => setNombre(event.target.value)} className={entradaForm} placeholder="Nombre y apellido" />
        </CampoAdmin>
        <CampoAdmin id="crear-usuario-email" etiqueta="Gmail (opcional)">
          <input id="crear-usuario-email" type="email" autoComplete="email" value={email}
                 onChange={(event) => setEmail(event.target.value)} className={entradaForm} placeholder="persona@gmail.com" />
        </CampoAdmin>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={abrirPerfil} onChange={(event) => setAbrirPerfil(event.target.checked)}
                 className="h-4 w-4 rounded border-slate-300 accent-rose-600" />
          Abrir el perfil al crear
        </label>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onCerrar} className={botonSecundario}>Cancelar</button>
          <button type="submit" disabled={guardando || !nombre.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white shadow-sm shadow-rose-600/25 hover:bg-rose-700 disabled:opacity-50">
            {guardando && <Spinner />} Crear cuenta
          </button>
        </div>
      </form>
    </div>
  );
}

function ModalVincularGmail({ usuario, onCerrar, onGuardar }) {
  const correoInterno = usuario.email?.toLowerCase().endsWith('@redtrejo.local');
  const [email, setEmail] = useState(correoInterno ? '' : usuario.email ?? '');
  const [guardando, setGuardando] = useState(false);

  const enviar = async (event) => {
    event.preventDefault();
    setGuardando(true);
    try {
      if (await onGuardar(usuario.id, email.trim())) onCerrar();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCerrar(); }}
         className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <form role="dialog" aria-modal="true" aria-labelledby="vincular-gmail-titulo" onSubmit={enviar}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="vincular-gmail-titulo" className="text-lg font-bold text-slate-900">
              {correoInterno ? 'Vincular Gmail' : 'Editar Gmail'}
            </h2>
            <p className="mt-1 truncate text-sm text-slate-500">{usuario.nombre}</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar"
                  className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={18} aria-hidden /></button>
        </div>
        <CampoAdmin id="vincular-gmail-email" etiqueta="Correo de Gmail">
          <input id="vincular-gmail-email" type="email" autoComplete="email" autoFocus required value={email}
                 onChange={(event) => setEmail(event.target.value)} className={entradaForm} placeholder="persona@gmail.com" />
        </CampoAdmin>
        <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
          Revisá bien el correo antes de guardar: cuando esa persona ingrese con Google usando este Gmail, pasará a administrar y editar todas las publicaciones asociadas a este perfil.
        </p>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onCerrar} className={botonSecundario}>Cancelar</button>
          <button type="submit" disabled={guardando || !email.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
            {guardando && <Spinner />} Guardar Gmail
          </button>
        </div>
      </form>
    </div>
  );
}

function AsociarPublicacion({ clase, id, titulo, usuarios = [], acciones }) {
  const [abierto, setAbierto] = useState(false);
  const [modo, setModo] = useState('existente');
  const [busqueda, setBusqueda] = useState('');
  const [usuarioIdSel, setUsuarioIdSel] = useState(null);
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const clave = `asignar-${clase}-${id}`;

  const listaUsuarios = Array.isArray(usuarios) ? usuarios : [];
  const termino = sinTildes(busqueda).trim();
  const filtrados = listaUsuarios.filter((u) => {
    if (!termino) return true;
    return sinTildes(`${u.nombre} ${u.email}`).includes(termino);
  });
  const elegido = listaUsuarios.find((u) => u.id === usuarioIdSel) ?? null;

  const abrirModal = () => {
    setModo(listaUsuarios.length > 0 ? 'existente' : 'nuevo');
    setBusqueda('');
    setUsuarioIdSel(null);
    setEmail('');
    setNombre('');
    setAbierto(true);
  };

  const enviar = async (event) => {
    event.preventDefault();
    if (modo === 'existente') {
      if (!elegido) return;
      const ok = await acciones.asignarPublicacion(clase, id, {
        email: elegido.email,
        nombre: elegido.nombre,
      });
      if (ok) setAbierto(false);
      return;
    }

    const nombreLimpio = nombre.trim();
    const emailLimpio = email.trim();
    if (!nombreLimpio && !emailLimpio) return;

    if (!emailLimpio) {
      const creado = await acciones.crearCuenta({ nombre: nombreLimpio, email: '' }, false);
      if (!creado) return;
      const ok = await acciones.asignarPublicacion(clase, id, {
        email: creado.email,
        nombre: creado.nombre,
      });
      if (ok) setAbierto(false);
      return;
    }

    const ok = await acciones.asignarPublicacion(clase, id, {
      email: emailLimpio,
      nombre: nombreLimpio,
    });
    if (ok) setAbierto(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={abrirModal}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
      >
        <Mail size={14} aria-hidden /> Asociar a usuario
      </button>

      {abierto && (
        <div
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setAbierto(false); }}
          className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm"
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby={`asociar-${clase}-${id}`}
            onSubmit={enviar}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id={`asociar-${clase}-${id}`} className="font-bold text-slate-900">Asociar publicación</h2>
                <p className="mt-1 truncate text-sm text-slate-500">{titulo}</p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div role="tablist" className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                role="tab"
                aria-selected={modo === 'existente'}
                onClick={() => setModo('existente')}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  modo === 'existente' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Usuario existente ({listaUsuarios.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modo === 'nuevo'}
                onClick={() => setModo('nuevo')}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  modo === 'nuevo' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                + Nuevo usuario
              </button>
            </div>

            {modo === 'existente' ? (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre o Gmail..."
                  aria-label="Buscar usuario existente"
                  className={entradaForm}
                />
                {filtrados.length > 0 ? (
                  <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {filtrados.map((u) => {
                      const seleccionado = u.id === usuarioIdSel;
                      const sinGmail = u.email?.toLowerCase().endsWith('@redtrejo.local');
                      return (
                        <li key={u.id}>
                          <button
                            type="button"
                            onClick={() => setUsuarioIdSel(u.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                              seleccionado
                                ? 'border-rose-600 bg-rose-50/70 ring-1 ring-rose-600/20'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">{u.nombre}</p>
                              <p className="truncate text-xs text-slate-500">
                                {sinGmail ? 'Cuenta gestionada (sin Gmail)' : u.email}
                              </p>
                            </div>
                            {seleccionado && (
                              <span className="shrink-0 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                Elegido
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                    <p>No encontramos usuarios con ese filtro.</p>
                    <button
                      type="button"
                      onClick={() => { setNombre(busqueda.trim()); setModo('nuevo'); }}
                      className="mt-2 font-semibold text-rose-600 hover:underline"
                    >
                      + Crear «{busqueda.trim() || 'nuevo usuario'}»
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <CampoAdmin id={`asociar-nombre-${clase}-${id}`} etiqueta="Nombre y apellido *">
                  <input
                    id={`asociar-nombre-${clase}-${id}`}
                    maxLength={120}
                    required
                    autoFocus
                    value={nombre}
                    onChange={(event) => setNombre(event.target.value)}
                    className={entradaForm}
                    placeholder="Ej. Juan Pérez"
                  />
                </CampoAdmin>
                <CampoAdmin id={`asociar-email-${clase}-${id}`} etiqueta="Gmail (opcional, podés vincularlo después)">
                  <input
                    id={`asociar-email-${clase}-${id}`}
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={entradaForm}
                    placeholder="persona@gmail.com"
                  />
                </CampoAdmin>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setAbierto(false)} className={botonSecundario}>Cancelar</button>
              <button
                type="submit"
                disabled={acciones.estaProcesando(clave) || (modo === 'existente' ? !elegido : !nombre.trim())}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {acciones.estaProcesando(clave) && <Spinner />}
                {modo === 'existente' ? 'Asociar' : 'Crear y asociar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function Metrica({ Icono, numero, etiqueta }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600"><Icono size={20} aria-hidden /></span>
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

function MetricasWhatsApp() {
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = async (mostrarCarga = false) => {
    if (mostrarCarga) setCargando(true);
    try {
      setResumen(await api.obtenerResumenMetricasAdmin());
      setError('');
    } catch (err) {
      setError(err?.message || 'No se pudieron cargar las métricas de WhatsApp.');
    } finally {
      setCargando(false);
    }
  };
  const destinos = resumen?.porDestino ?? resumen?.topDestinos ?? [];
  const totalClicks = Math.max(0, Number(resumen?.totalWhatsappClicks) || 0);
  const origenes = [...(resumen?.porOrigen ?? [])].sort(
    (a, b) => (Number(b.total) || 0) - (Number(a.total) || 0)
  );
  const destinosOrdenados = [...destinos.reduce((grupos, fila) => {
    const origen = fila.origen || 'sin_origen';
    const grupo = GRUPOS_DESTINO_METRICAS[origen] || `origen:${origen}`;
    const clave = `${grupo}:${fila.destinoId}`;
    const clics = Math.max(0, Number(fila.total) || 0);
    const destino = grupos.get(clave) || {
      destinoId: fila.destinoId,
      nombre: fila.nombre,
      total: 0,
      origenes: [],
    };
    destino.total += clics;
    destino.origenes.push({ origen, total: clics });
    grupos.set(clave, destino);
    return grupos;
  }, new Map()).values()].sort((a, b) => b.total - a.total);
  const origenPrincipal = origenes[0];
  const clicsOrigenPrincipal = Math.max(0, Number(origenPrincipal?.total) || 0);
  const participacionOrigenPrincipal = totalClicks > 0
    ? Math.round((clicsOrigenPrincipal / totalClicks) * 100)
    : 0;
  const origenPrincipalVisible = datosOrigenMetrica(origenPrincipal?.origen);

  useEffect(() => {
    let vigente = true;
    api.obtenerResumenMetricasAdmin()
      .then((data) => {
        if (!vigente) return;
        setResumen(data);
        setError('');
      })
      .catch((err) => {
        if (vigente) setError(err?.message || 'No se pudieron cargar las métricas de WhatsApp.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, []);

  return (
    <section aria-label="Métricas de WhatsApp" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Métricas de WhatsApp</h2>
          <p className="text-sm text-slate-500">Clics registrados por publicación y punto de entrada; no se miden impresiones.</p>
        </div>
        <button
          type="button"
          onClick={() => void cargar(true)}
          disabled={cargando}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} aria-hidden className={cargando ? 'animate-spin' : ''} />
          {cargando ? 'Actualizando...' : 'Refrescar'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {cargando && <p role="status" className="text-sm text-slate-500">Cargando métricas...</p>}
      {!cargando && !error && resumen && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
              <p className="text-3xl font-extrabold leading-none tabular-nums text-emerald-950">{totalClicks}</p>
              <p className="mt-2 text-sm font-semibold text-emerald-900">Clics totales en WhatsApp</p>
              <p className="mt-1 text-xs text-emerald-800">Interacciones registradas</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="truncate text-sm font-semibold text-slate-800">
                {origenPrincipal ? origenPrincipalVisible.etiqueta : 'Sin datos todavía'}
              </p>
              <p className="mt-1 text-3xl font-extrabold leading-none tabular-nums text-slate-950">
                {origenPrincipal ? clicsOrigenPrincipal : '—'}
              </p>
              <p className="mt-2 text-xs text-slate-600">
                Canal con más clics{origenPrincipal ? ` · ${participacionOrigenPrincipal}% del total` : ''}
              </p>
            </div>
          </div>
          {totalClicks === 0 ? (
            <p className="text-sm text-slate-500">Todavía no hay clics registrados.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-800">¿Desde dónde contactaron?</h3>
                {origenes.length ? (
                  <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto overscroll-contain rounded-xl border border-slate-100 px-3">
                    {origenes.map((fila) => (
                      <li key={fila.origen} className="flex items-center justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-slate-800">{datosOrigenMetrica(fila.origen).etiqueta}</span>
                          <span className="block text-xs text-slate-500">{datosOrigenMetrica(fila.origen).descripcion}</span>
                        </span>
                        <strong className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 tabular-nums text-slate-900">{fila.total}</strong>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-slate-500">Sin desglose disponible.</p>}
              </div>
              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-800">Publicaciones con más clics</h3>
                {destinosOrdenados.length ? (
                  <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto overscroll-contain rounded-xl border border-slate-100 px-3">
                    {destinosOrdenados.map((fila) => (
                      <li key={`${fila.destinoId}-${fila.origenes[0]?.origen ?? 'sin-origen'}`} className="flex items-center justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-800">
                            {fila.nombre || `ID #${fila.destinoId}`}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {fila.origenes
                              .sort((a, b) => b.total - a.total)
                              .map((item) => `${datosOrigenMetrica(item.origen).etiqueta}: ${item.total}`)
                              .join(' · ')}
                          </span>
                        </span>
                        <strong className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-sm tabular-nums text-emerald-800">
                          {fila.total} {fila.total === 1 ? 'clic' : 'clics'}
                        </strong>
                      </li>
                      ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">Todavía no hay clics asociados a servicios o publicaciones.</p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function FilaServicio({ p, categoria, usuarios, hoy, planes, registros, acciones }) {
  const [confirmando, setConfirmando] = useState(false);
  const [gestionAbierta, setGestionAbierta] = useState(false);
  const [promocionAbierta, setPromocionAbierta] = useState(false);
  const activo = p.activo === true;
  const premium = p.plan === 'premium';
  const procesandoPremium = acciones.estaProcesando(`premium-${p.id}`);
  const info = premium ? infoVencimiento(p.premiumHasta, hoy) : null;

  return (
    <li className={`rounded-2xl border border-gray-200 bg-white p-3 ${activo ? '' : 'opacity-75'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-bold text-slate-900">{p.nombre || 'Sin nombre'}</p>
          <p className="truncate text-sm text-slate-500">{categoria} · {p.propietario ?? 'Sin dueño'}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="pausa">Pausado</Insignia>}
            {premium ? <Insignia tipo="premium">Premium</Insignia> : <Insignia tipo="neutro">Gratis</Insignia>}
            {premium && (
              info ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    info.vencido
                      ? 'bg-red-50 text-red-700'
                      : info.porVencer
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {info.vencido
                    ? 'Vencido'
                    : info.dias === 0
                      ? 'Vence hoy'
                      : `Quedan ${info.dias} ${info.dias === 1 ? 'día' : 'días'}`}
                  {p.premiumHasta ? ` · ${fechaLarga(p.premiumHasta)}` : ''}
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Sin vencimiento
                </span>
              )
            )}
            {!premium && p.interesPremium && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                Solicitó Premium
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0">
          <button
            type="button"
            onClick={() => setPromocionAbierta((actual) => !actual)}
            aria-expanded={promocionAbierta}
            aria-label={`Gestionar promoción de ${p.nombre}`}
            title="Gestionar promoción"
            className={`${botonIconoAdmin} ${promocionAbierta ? 'bg-rose-50 text-rose-700' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <Tag size={18} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => acciones.editar('servicio', p.id)}
            aria-label={`Editar ${p.nombre}`}
            title="Editar"
            className={`${botonIconoAdmin} text-gray-600 hover:bg-gray-100 active:bg-gray-100`}
          >
            <Pencil size={18} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setConfirmando(true)}
            aria-label={`Eliminar ${p.nombre}`}
            title="Eliminar"
            className={`${botonIconoAdmin} text-red-500 hover:bg-red-50 active:bg-red-50`}
          >
            <Trash2 size={18} aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-2">
        <AsociarPublicacion clase="servicio" id={p.id} titulo={p.nombre} usuarios={usuarios} acciones={acciones} />
      </div>

      {promocionAbierta && (
        <EditorPromocionAdmin
          key={`${p.id}-${p.promocion ?? ''}-${p.promoActiva}-${p.promoHasta ?? ''}`}
          profesional={p}
          acciones={acciones}
          onCerrar={() => setPromocionAbierta(false)}
        />
      )}

      {confirmando ? (
        <div role="alert" className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p className="text-sm font-semibold text-slate-900">¿Eliminar este servicio?</p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              disabled={acciones.estaProcesando(`eliminar-servicio-${p.id}`)}
              onClick={() => setConfirmando(false)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100 disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={acciones.estaProcesando(`eliminar-servicio-${p.id}`)}
              onClick={() => acciones.eliminar('servicio', p.id)}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white active:bg-red-700 disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-2">
                {acciones.estaProcesando(`eliminar-servicio-${p.id}`) && <Spinner />}
                {acciones.estaProcesando(`eliminar-servicio-${p.id}`) ? 'Eliminando...' : 'Eliminar'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
          <FilaInterruptor
            titulo={activo ? 'Activo' : 'Pausado'}
            subtitulo="Visible en la app"
            activo={activo}
            onCambio={() => acciones.alternarActivo('servicio', p.id)}
            etiqueta={`${activo ? 'Pausar' : 'Activar'} ${p.nombre}`}
            procesando={acciones.estaProcesando(`activo-servicio-${p.id}`)}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800">
                {premium ? 'Plan Profesional activo' : 'Plan Gratuito'}
              </p>
              <p className="text-[11px] text-slate-500">
                {premium
                  ? (p.premiumHasta ? `Vence el ${fechaLarga(p.premiumHasta)}` : 'Activo sin vencimiento')
                  : 'Perfil estándar'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGestionAbierta(true)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
            >
              Gestionar suscripción
            </button>
          </div>
        </div>
      )}

      {gestionAbierta && (
        <ModalGestionSuscripcion
          tipo="servicio"
          nombre={p.nombre || 'Servicio'}
          subtituloPlan={premium ? 'Plan Profesional' : 'Plan Gratuito'}
          estaActiva={premium}
          fechaActual={p.premiumHasta}
          hoy={hoy}
          precioMensual={planes?.precioPremium}
          registros={registros}
          procesando={procesandoPremium}
          onConfirmar={(payload) => acciones.configurarPremium(p.id, payload)}
          onCerrar={() => setGestionAbierta(false)}
        />
      )}
    </li>
  );
}

function EditorPromocionAdmin({ profesional, acciones, onCerrar }) {
  const [promocion, setPromocion] = useState(profesional.promocion ?? '');
  const [promoActiva, setPromoActiva] = useState(profesional.promoActiva === true);
  const [promoHasta, setPromoHasta] = useState(String(profesional.promoHasta ?? '').slice(0, 10));
  const procesando = acciones.estaProcesando(`promo-profesional-${profesional.id}`);

  const guardar = async () => {
    const guardado = await acciones.guardarPromocionProfesional(profesional.id, {
      promocion,
      promoActiva,
      promoHasta: promoHasta || null,
    });
    if (guardado) onCerrar();
  };

  return (
    <section aria-label={`Promoción de ${profesional.nombre}`} className="mt-3 space-y-3 rounded-xl border border-rose-100 bg-rose-50/50 p-3">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Promoción</h3>
        <p className="mt-0.5 text-xs text-slate-600">Solo administración puede editarla. La fecha de vencimiento es inclusiva.</p>
      </div>
      <label htmlFor={`promo-texto-${profesional.id}`} className="block text-xs font-semibold text-slate-800">
        Texto (máximo 250 caracteres)
      </label>
      <textarea
        id={`promo-texto-${profesional.id}`}
        rows={3}
        maxLength={250}
        value={promocion}
        onChange={(evento) => setPromocion(evento.target.value)}
        className={`${entradaForm} resize-none`}
        placeholder="Ej. 15% de descuento esta semana"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-800">Mostrar promoción</span>
        <Interruptor activo={promoActiva} onCambio={setPromoActiva} etiqueta={`Mostrar promoción de ${profesional.nombre}`} />
      </div>
      <label htmlFor={`promo-hasta-${profesional.id}`} className="block text-xs font-semibold text-slate-800">
        Válida hasta (opcional)
      </label>
      <input
        id={`promo-hasta-${profesional.id}`}
        type="date"
        value={promoHasta}
        onChange={(evento) => setPromoHasta(evento.target.value)}
        className={entradaForm}
      />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCerrar} disabled={procesando} className={botonSecundario}>Cancelar</button>
        <button type="button" onClick={() => void guardar()} disabled={procesando} className={botonPrimario}>
          <span className="inline-flex items-center gap-2">
            {procesando && <Spinner />}
            {procesando ? 'Guardando...' : 'Guardar promoción'}
          </span>
        </button>
      </div>
    </section>
  );
}

function SeccionServicios({ datos, acciones, estado, onEstado }) {
  const [filtroPlan, setFiltroPlan] = useState('todos');
  const q = sinTildes(estado.busqueda).split(/\s+/).filter(Boolean);

  const lista = datos.profesionales.filter((p) => {
    const esPremium = p.plan === 'premium';
    if (filtroPlan === 'premium' && !esPremium) return false;
    if (filtroPlan === 'por_vencer') {
      const info = esPremium ? infoVencimiento(p.premiumHasta, datos.hoy) : null;
      if (!info || info.dias > 5) return false;
    }
    if (filtroPlan === 'solicitudes' && (esPremium || !p.interesPremium)) return false;

    if (q.length === 0) return true;
    const texto = sinTildes(`${p.nombre} ${datos.nombreCategoria(p.categoriaSlug)} ${p.propietario ?? ''}`);
    return q.every((w) => texto.includes(w));
  });

  const cantPremium = datos.profesionales.filter((p) => p.plan === 'premium').length;
  const cantPorVencer = datos.profesionales.filter((p) => {
    if (p.plan !== 'premium') return false;
    const info = infoVencimiento(p.premiumHasta, datos.hoy);
    return Boolean(info && info.dias <= 5);
  }).length;
  const cantSolicitudes = datos.profesionales.filter((p) => p.plan !== 'premium' && p.interesPremium).length;

  const filtros = [
    ['todos', `Todos (${datos.profesionales.length})`],
    ['premium', `Premium (${cantPremium})`],
    ...(cantPorVencer > 0 ? [['por_vencer', `Por vencer (${cantPorVencer})`]] : []),
    ...(cantSolicitudes > 0 ? [['solicitudes', `Solicitudes (${cantSolicitudes})`]] : []),
  ];

  return (
    <>
      <button
        type="button"
        onClick={acciones.nuevoServicio}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 font-semibold text-white shadow-sm shadow-rose-600/25 transition-colors hover:bg-rose-700"
      >
        <Plus size={18} aria-hidden /> Cargar servicio manualmente
      </button>
      <BuscadorAdmin valor={estado.busqueda} onCambio={(busqueda) => onEstado({ busqueda })} placeholder="Buscar servicio, rubro o dueño" />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filtros.map(([id, etiqueta]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFiltroPlan(id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              filtroPlan === id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {etiqueta}
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-600">{lista.length} {lista.length === 1 ? 'servicio' : 'servicios'}</p>
      <ul className="space-y-2">
        {lista.map((p) => (
          <FilaServicio
            key={p.id}
            p={p}
            categoria={datos.nombreCategoria(p.categoriaSlug)}
            usuarios={datos.usuarios}
            hoy={datos.hoy}
            planes={datos.planes}
            registros={datos.registros}
            acciones={acciones}
          />
        ))}
      </ul>
      {lista.length === 0 && (
        <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-slate-600">
          No hay servicios con ese filtro.
        </p>
      )}
    </>
  );
}

function FilaProductoAdmin({ producto, usuarios, acciones }) {
  const [confirmando, setConfirmando] = useState(false);
  const activo = producto.activo === true;
  const procesando = acciones.estaProcesando(`activo-producto-${producto.id}`);
  const categoria = producto.categoria || 'Compra / Venta';

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{producto.titulo || 'Sin título'}</p>
          <p className="mt-0.5 truncate text-sm text-slate-500">{categoria} · {producto.propietario ?? 'Sin dueño'}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="pausa">Pausado</Insignia>}
            {producto.estado && <Insignia tipo="neutro">{producto.estado === 'nuevo' ? 'Nuevo' : 'Usado'}</Insignia>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => acciones.editar('producto', producto.id)} aria-label={`Editar ${producto.titulo}`} title="Editar"
                  className={`${botonIconoAdmin} text-slate-600 hover:bg-slate-100`}><Pencil size={18} aria-hidden /></button>
          <button type="button" onClick={() => setConfirmando((actual) => !actual)} aria-label={`Eliminar ${producto.titulo}`} title="Eliminar"
                  className={`${botonIconoAdmin} text-rose-600 hover:bg-rose-50`}><Trash2 size={18} aria-hidden /></button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <AsociarPublicacion clase="producto" id={producto.id} titulo={producto.titulo} usuarios={usuarios} acciones={acciones} />
        <Interruptor activo={activo} procesando={procesando} onCambio={() => acciones.alternarActivo('producto', producto.id)}
                     etiqueta={`${activo ? 'Pausar' : 'Activar'} ${producto.titulo}`} />
      </div>
      {confirmando && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 p-3">
          <p className="text-sm font-semibold text-slate-800">¿Eliminar esta publicación?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirmando(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white">Cancelar</button>
            <button type="button" disabled={acciones.estaProcesando(`eliminar-producto-${producto.id}`)}
                    onClick={() => acciones.eliminar('producto', producto.id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {acciones.estaProcesando(`eliminar-producto-${producto.id}`) && <Spinner />} Eliminar
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function SeccionClasificados({ datos, acciones, estado, onEstado }) {
  const query = sinTildes(estado.busqueda).split(/\s+/).filter(Boolean);
  const lista = datos.clasificados.filter((producto) => {
    const texto = sinTildes(`${producto.titulo} ${producto.categoria} ${producto.propietario ?? ''}`);
    return query.every((palabra) => texto.includes(palabra));
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{lista.length} publicaciones, activas y pausadas</p>
        <button type="button" onClick={acciones.nuevoProducto}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 font-semibold text-white shadow-sm shadow-rose-600/25 hover:bg-rose-700">
          <Plus size={18} aria-hidden /> Nuevo producto
        </button>
      </div>
      <BuscadorAdmin valor={estado.busqueda} onCambio={(busqueda) => onEstado({ busqueda })} placeholder="Buscar producto, categoría o dueño" />
      {lista.length ? (
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {lista.map((producto) => <FilaProductoAdmin key={producto.id} producto={producto} usuarios={datos.usuarios} acciones={acciones} />)}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">No hay publicaciones con esa búsqueda.</p>
      )}
    </section>
  );
}

function DetalleUsuario({ usuario, publicaciones, datos, acciones, onVolver }) {
  const [confirmando, setConfirmando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(usuario.nombre);
  const [guardandoNombre, setGuardandoNombre] = useState(false);
  const [cambiandoRol, setCambiandoRol] = useState(false);
  const filas = [
    ...publicaciones.servicios.map((p) => ({ clase: 'servicio', recurso: p, id: p.id, titulo: p.nombre, detalle: datos.nombreCategoria(p.categoriaSlug), activo: p.activo === true })),
    ...publicaciones.productos.map((c) => ({ clase: 'producto', recurso: c, id: c.id, titulo: c.titulo, detalle: c.categoria || 'Producto', activo: c.activo === true })),
  ];
  const iniciales = usuario.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || '?';

  const guardarNombre = async (event) => {
    event.preventDefault();
    setGuardandoNombre(true);
    try {
      if (await acciones.editarUsuario(usuario.id, nombre.trim())) setEditando(false);
    } finally {
      setGuardandoNombre(false);
    }
  };

  return (
    <>
      <button type="button" onClick={onVolver}
              className="flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-rose-700 hover:underline">
        <ArrowLeft size={16} aria-hidden /> Volver a Usuarios
      </button>

      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-700" aria-hidden>{iniciales}</span>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-slate-900">{usuario.nombre}</h2>
              <p className="truncate text-sm text-slate-500">{usuario.email}</p>
              <p className="mt-1 text-xs text-slate-500">Cuenta creada {formatoFecha(usuario.alta)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditando((actual) => !actual)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <Pencil size={15} aria-hidden /> Editar nombre
            </button>
            <button type="button" disabled={cambiandoRol}
                    onClick={async () => {
                      setCambiandoRol(true);
                      try { await acciones.cambiarRolUsuario(usuario.id, !usuario.esAdmin); }
                      finally { setCambiandoRol(false); }
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${
                      usuario.esAdmin ? 'bg-slate-900 text-white hover:bg-slate-800' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    } disabled:opacity-50`}>
              {cambiandoRol ? <Spinner /> : <Shield size={15} aria-hidden />}
              {usuario.esAdmin ? 'Administrador' : 'Hacer administrador'}
            </button>
          </div>
        </div>

        {editando && (
          <form onSubmit={guardarNombre} className="flex flex-wrap items-end gap-3 rounded-2xl bg-slate-50 p-4">
            <div className="min-w-[220px] flex-1">
              <CampoAdmin id="editar-usuario-nombre" etiqueta="Nombre">
                <input id="editar-usuario-nombre" maxLength={120} required value={nombre}
                       onChange={(event) => setNombre(event.target.value)} className={entradaForm} />
              </CampoAdmin>
            </div>
            <button type="button" onClick={() => { setNombre(usuario.nombre); setEditando(false); }} className={botonSecundario}>Cancelar</button>
            <button type="submit" disabled={guardandoNombre || !nombre.trim()}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
              {guardandoNombre && <Spinner />} Guardar nombre
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => acciones.nuevoServicioPerfil(usuario.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700">
            <Plus size={16} aria-hidden /> Nuevo servicio en este perfil
          </button>
          <button type="button" onClick={() => acciones.nuevoProductoPerfil(usuario.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Plus size={16} aria-hidden /> Nuevo producto en este perfil
          </button>
        </div>

        {usuario.suspendido && <p role="status" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">Cuenta suspendida: sus publicaciones no se ven en la app.</p>}

        {confirmando ? (
          <div role="alert" className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">{usuario.suspendido ? '¿Reactivar esta cuenta?' : '¿Suspender esta cuenta?'}</p>
            <div className="flex shrink-0 gap-2">
              <button type="button" disabled={acciones.estaProcesando(`suspension-${usuario.id}`)} onClick={() => setConfirmando(false)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100 disabled:opacity-60">Cancelar</button>
              <button type="button" disabled={acciones.estaProcesando(`suspension-${usuario.id}`)}
                      onClick={async () => { if (await acciones.suspender(usuario.id)) setConfirmando(false); }}
                      className={`rounded-lg px-3 py-1.5 text-sm font-semibold text-white ${usuario.suspendido ? 'bg-blue-600 active:bg-blue-700' : 'bg-red-600 active:bg-red-700'}`}>
                <span className="inline-flex items-center gap-2">
                  {acciones.estaProcesando(`suspension-${usuario.id}`) && <Spinner />}
                  {acciones.estaProcesando(`suspension-${usuario.id}`) ? 'Procesando...' : usuario.suspendido ? 'Reactivar' : 'Suspender'}
                </span>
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
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Publicaciones del perfil</h3>
            <p className="text-sm text-slate-500">{publicaciones.servicios.length} servicios · {publicaciones.productos.length} productos</p>
          </div>
        </div>
        {filas.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">Este usuario todavía no publicó nada.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {filas.map((f) => (
              <FilaPublicacionPerfil key={`${f.clase}-${f.id}`} fila={f} usuarios={datos.usuarios} acciones={acciones} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function FilaPublicacionPerfil({ fila, usuarios, acciones }) {
  const [confirmando, setConfirmando] = useState(false);
  const servicio = fila.clase === 'servicio';
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{fila.titulo || 'Sin título'}</p>
          <p className="mt-0.5 truncate text-sm text-slate-500">{fila.detalle}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fila.activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="pausa">Pausado</Insignia>}
            {servicio && (fila.recurso.plan === 'premium' ? <Insignia tipo="premium">Premium</Insignia> : <Insignia tipo="neutro">Estándar</Insignia>)}
          </div>
        </div>
        <button type="button" onClick={() => acciones.editar(fila.clase, fila.id)} aria-label={`Editar ${fila.titulo}`} title="Editar"
                className={`${botonIconoAdmin} text-slate-600 hover:bg-slate-100`}><Pencil size={18} aria-hidden /></button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Interruptor activo={fila.activo} procesando={acciones.estaProcesando(`activo-${fila.clase}-${fila.id}`)}
                       onCambio={() => acciones.alternarActivo(fila.clase, fila.id)} etiqueta={`${fila.activo ? 'Pausar' : 'Activar'} ${fila.titulo}`} />
          {servicio && (
            <button type="button" disabled={acciones.estaProcesando(`premium-${fila.id}`)} onClick={() => acciones.alternarPremium(fila.id)}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              {fila.recurso.plan === 'premium' ? 'Quitar Premium' : 'Marcar Premium'}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AsociarPublicacion clase={fila.clase} id={fila.id} titulo={fila.titulo} usuarios={usuarios} acciones={acciones} />
          <button type="button" onClick={() => setConfirmando((actual) => !actual)} aria-label={`Eliminar ${fila.titulo}`}
                  className="grid h-9 w-9 place-items-center rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={17} aria-hidden /></button>
        </div>
      </div>
      {confirmando && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 p-3">
          <span className="text-sm font-semibold text-slate-800">¿Eliminar esta publicación?</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirmando(false)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-white">Cancelar</button>
            <button type="button" disabled={acciones.estaProcesando(`eliminar-${fila.clase}-${fila.id}`)} onClick={() => acciones.eliminar(fila.clase, fila.id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {acciones.estaProcesando(`eliminar-${fila.clase}-${fila.id}`) && <Spinner />} Eliminar
            </button>
          </div>
        </div>
      )}
    </li>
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
                <button type="button" disabled={acciones.estaProcesando(`resena-${profId}-${c.id}`)}
                        onClick={() => acciones.eliminarResena(profId, c.id)} aria-label={`Eliminar reseña de ${c.nombre || 'vecino anónimo'}`} title="Eliminar reseña"
                        className={`${botonIconoAdmin} text-red-500 hover:bg-red-50 active:bg-red-50 disabled:opacity-60`}>
                  {acciones.estaProcesando(`resena-${profId}-${c.id}`) ? <Spinner /> : <Trash2 size={18} aria-hidden />}
                </button>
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
                <button type="button" disabled={acciones.estaProcesando(`eliminar-producto-${c.id}`)}
                        onClick={() => acciones.eliminar('producto', c.id)} aria-label={`Eliminar ${c.titulo}`} title="Eliminar producto"
                        className={`${botonIconoAdmin} text-red-500 hover:bg-red-50 active:bg-red-50 disabled:opacity-60`}>
                  {acciones.estaProcesando(`eliminar-producto-${c.id}`) ? <Spinner /> : <Trash2 size={18} aria-hidden />}
                </button>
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
  const [filtro, setFiltro] = useState('todos');
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [usuarioGmail, setUsuarioGmail] = useState(null);
  const publicacionesDe = (u) => ({
    servicios: profesionales.filter((p) => p.propietarioId === u.id),
    productos: clasificados.filter((c) => c.vendedorId === u.id),
  });
  const seleccionado = estado.usuarioId ? usuarios.find((u) => u.id === estado.usuarioId) : null;

  if (seleccionado) {
    return <DetalleUsuario usuario={seleccionado} publicaciones={publicacionesDe(seleccionado)} datos={datos}
                           acciones={acciones} onVolver={() => onEstado({ usuarioId: null })} />;
  }

  const busqueda = sinTildes(estado.busqueda);
  const usuariosFiltrados = usuarios.filter((u) => {
    const texto = sinTildes(`${u.nombre} ${u.email}`);
    if (busqueda && !texto.includes(busqueda)) return false;
    const { servicios, productos } = publicacionesDe(u);
    if (filtro === 'servicios' && servicios.length === 0) return false;
    if (filtro === 'productos' && productos.length === 0) return false;
    if (filtro === 'admins' && !u.esAdmin) return false;
    return true;
  });
  const filtros = [
    ['todos', 'Todos'],
    ['servicios', 'Con servicios'],
    ['productos', 'Con productos'],
    ['admins', 'Admins'],
  ];

  return (
    <section aria-label="Usuarios y perfiles" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{usuariosFiltrados.length} de {usuarios.length} cuentas</p>
        <button type="button" onClick={() => setCrearAbierto(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 font-semibold text-white shadow-sm shadow-rose-600/25 hover:bg-rose-700">
          <UserPlus size={17} aria-hidden /> Crear cuenta
        </button>
      </div>
      <BuscadorAdmin valor={estado.busqueda} onCambio={(busquedaNueva) => onEstado({ busqueda: busquedaNueva })}
                     placeholder="Buscar por nombre o Gmail" />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filtros.map(([id, etiqueta]) => (
          <button key={id} type="button" onClick={() => setFiltro(id)}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                    filtro === id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}>
            {etiqueta}
          </button>
        ))}
      </div>
      {usuariosFiltrados.length ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {usuariosFiltrados.map((u) => {
            const { servicios, productos } = publicacionesDe(u);
            const iniciales = u.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || '?';
            const correoInterno = u.email?.toLowerCase().endsWith('@redtrejo.local');
            return (
              <li key={u.id}>
                <div className="space-y-2">
                  <button type="button" onClick={() => onEstado({ usuarioId: u.id })}
                          className="group flex w-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose-50 font-bold text-rose-700">{iniciales}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold text-slate-900">{u.nombre}</span>
                        {u.esAdmin && <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">Admin</span>}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 truncate text-sm text-slate-500"><Mail size={13} aria-hidden />{u.email}</span>
                      <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        correoInterno ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-800'
                      }`}>
                        {correoInterno ? 'Sin Gmail (Cuenta gestionada)' : 'Gmail vinculado'}
                      </span>
                      <span className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                        <span className="rounded-lg bg-slate-100 px-2 py-1">{servicios.length} {servicios.length === 1 ? 'servicio' : 'servicios'}</span>
                        <span className="rounded-lg bg-slate-100 px-2 py-1">{productos.length} {productos.length === 1 ? 'producto' : 'productos'}</span>
                      </span>
                    </span>
                  </button>
                  {!u.esAdmin && (
                    <button type="button" onClick={() => setUsuarioGmail(u)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                      {correoInterno ? 'Vincular Gmail' : 'Editar Gmail'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">No encontramos cuentas con esos filtros.</p>
      )}
      {crearAbierto && <ModalCrearCuenta onCerrar={() => setCrearAbierto(false)} onCrear={acciones.crearCuenta} />}
      {usuarioGmail && (
        <ModalVincularGmail usuario={usuarioGmail} onCerrar={() => setUsuarioGmail(null)} onGuardar={acciones.vincularGmail} />
      )}
    </section>
  );
}

const RUBROS_SUGERIDOS = {
  SERVICIO: [
    ['Hogar y Mantenimiento', 'house'], ['Electricidad', 'zap'], ['Plomería', 'wrench'],
    ['Construcción', 'hammer'], ['Mecánica', 'car'], ['Fletes y Mudanzas', 'truck'],
    ['Jardinería', 'tree'], ['Peluquería y Estética', 'scissors'], ['Salud', 'heart'],
    ['Clases Particulares', 'book'], ['Eventos y Catering', 'utensils'], ['Campo y Agro', 'tractor'],
  ],
  PRODUCTO: [
    ['Hogar y Muebles', 'sofa'], ['Electrodomésticos', 'house'], ['Vehículos', 'car'],
    ['Indumentaria', 'shirt'], ['Celulares y Tecnología', 'smartphone'], ['Herramientas', 'hammer'],
    ['Construcción', 'wrench'], ['Mascotas', 'paw'], ['Deportes', 'bike'], ['Inmuebles', 'building'],
  ],
};

const nombreNormalizado = (valor) => sinTildes(valor).trim();
const esCategoriaGeneral = (categoria) => /\b(varios|otros)\b/.test(
  nombreNormalizado(`${categoria?.slug ?? ''} ${categoria?.nombre ?? ''}`)
) || nombreNormalizado(`${categoria?.slug ?? ''} ${categoria?.nombre ?? ''}`).includes('otros servicios');
const esCategoriaVarios = (categoria) => nombreNormalizado(
  `${categoria?.slug ?? ''} ${categoria?.nombre ?? ''}`
).includes('varios');

function categoriasEnContexto(categorias, contexto) {
  if (!Array.isArray(categorias)) return [];
  return categorias
    .filter((categoria) => categoria && typeof categoria === 'object'
      && typeof categoria.nombre === 'string'
      && (categoria.contexto === contexto || categoria.contexto === 'AMBOS'))
    .slice()
    .sort((a, b) => Number(a.posicion ?? a.orden ?? 0) - Number(b.posicion ?? b.orden ?? 0))
    .sort((a, b) => Number(esCategoriaGeneral(a)) - Number(esCategoriaGeneral(b))
      || Number(esCategoriaVarios(a)) - Number(esCategoriaVarios(b)));
}

function ModalCategoria({ inicial, categorias, contextoInicial, nombreInicial, iconoInicial, onCerrar, onGuardar }) {
  const [contexto, setContexto] = useState(inicial?.contexto ?? contextoInicial ?? 'SERVICIO');
  const [nombre, setNombre] = useState(inicial?.nombre ?? nombreInicial ?? '');
  const [icono, setIcono] = useState(inicial?.icono ?? iconoInicial ?? 'tag');
  const [iconoManual, setIconoManual] = useState(Boolean(
    typeof inicial?.icono === 'string'
      && !['general', 'tag'].includes(inicial.icono.toLowerCase())
      && GRUPOS_ICONOS_CATEGORIA.some((grupo) => grupo.iconos.some(({ clave }) => clave === inicial.icono))
  ));
  const [posicion, setPosicion] = useState(Number(inicial?.posicion) || 1);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const tipos = contexto === 'AMBOS' ? ['SERVICIO', 'PRODUCTO'] : [contexto];
  const iconoElegido = iconoManual ? icono : sugerirIconoPorNombre(nombre);
  const etiquetaIconoSugerido = GRUPOS_ICONOS_CATEGORIA.flatMap((grupo) => grupo.iconos)
    .find((opcion) => opcion.clave === iconoElegido)?.nombre ?? 'General';
  const cantidadExistente = Math.max(0, ...tipos.map((tipo) => categoriasEnContexto(categorias, tipo)
    .filter((categoria) => categoria.id !== inicial?.id && !esCategoriaGeneral(categoria)).length));
  const opcionesPosicion = Array.from({ length: cantidadExistente + 1 }, (_, indice) => indice + 1);
  const fija = Boolean(inicial && esCategoriaGeneral(inicial));

  const guardar = async (evento) => {
    evento.preventDefault();
    if (!nombre.trim()) {
      setError('Ingresá el nombre de la categoría.');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      if (await onGuardar({ nombre: nombre.trim(), contexto, icono: iconoElegido, posicion: Number(posicion) }, inicial?.id)) {
        onCerrar();
      } else {
        setError('No se pudo guardar la categoría.');
      }
    } catch (guardarError) {
      setError(guardarError.message || 'No se pudo guardar la categoría.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div role="presentation" onMouseDown={(evento) => { if (evento.target === evento.currentTarget) onCerrar(); }}
         className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm">
      <form role="dialog" aria-modal="true" aria-labelledby="categoria-modal-titulo" onSubmit={guardar}
            className="my-auto max-h-[95vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="categoria-modal-titulo" className="text-lg font-bold text-slate-900">
              {inicial ? 'Editar categoría' : 'Crear categoría'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">Definí cómo aparece en el catálogo público.</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar"
                  className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100">
            <X size={18} aria-hidden />
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">Contexto</legend>
          <div className="grid grid-cols-3 gap-2">
            {[
              ['SERVICIO', 'Servicios'], ['PRODUCTO', 'Compra / Venta'], ['AMBOS', 'Ambos'],
            ].map(([valor, etiqueta]) => (
              <button key={valor} type="button" aria-pressed={contexto === valor} disabled={fija}
                      onClick={() => { setContexto(valor); setPosicion(1); }}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        contexto === valor ? 'border-rose-600 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      } disabled:cursor-not-allowed disabled:opacity-60`}>
                {etiqueta}
              </button>
            ))}
          </div>
        </fieldset>

        <CampoAdmin id="categoria-nombre" etiqueta="Nombre">
          <input id="categoria-nombre" autoFocus maxLength={60} required value={nombre} readOnly={fija}
                 onChange={(evento) => setNombre(evento.target.value)}
                 placeholder="Ej. Hogar y Mantenimiento" className={entradaForm} />
        </CampoAdmin>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">Ícono</legend>
          {!iconoManual && (
            <p className="mb-2 text-xs font-medium text-rose-600">
              Sugerido automáticamente: {etiquetaIconoSugerido}
            </p>
          )}
          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {GRUPOS_ICONOS_CATEGORIA.map((grupo) => (
              <section key={grupo.nombre} aria-label={grupo.nombre}>
                <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{grupo.nombre}</h3>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {grupo.iconos.map(({ clave, nombre: etiqueta, Icono }) => {
                    const IconoSeguro = Icono ?? (clave === 'manicuria' ? Hand : Tag);
                    return (
                    <button key={clave} type="button" aria-pressed={iconoElegido === clave}
                            onClick={() => { setIcono(clave); setIconoManual(true); }}
                            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition ${
                              iconoElegido === clave ? 'border-rose-500 bg-rose-50 text-rose-700 ring-2 ring-rose-500/15'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}>
                      <IconoSeguro size={19} aria-hidden />
                      <span className="text-[11px] font-medium leading-tight">{etiqueta}</span>
                    </button>
                  );
                  })}
                </div>
              </section>
            ))}
          </div>
        </fieldset>

        <CampoAdmin id="categoria-posicion" etiqueta="Posición">
          {fija ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
              {esCategoriaVarios(inicial)
                ? 'Fija en el penúltimo lugar, antes de «Ver todas».'
                : 'Categoría general fija al cierre del listado.'}
            </p>
          ) : (
            <select id="categoria-posicion" value={opcionesPosicion.includes(Number(posicion)) ? posicion : opcionesPosicion.at(-1)}
                    onChange={(evento) => setPosicion(Number(evento.target.value))} className={entradaForm}>
              {opcionesPosicion.map((valor, indice) => (
                <option key={valor} value={valor}>
                  {indice === 0 ? '1° - Primera' : indice === opcionesPosicion.length - 1 ? 'Antes de Varios' : `${valor}°`}
                </option>
              ))}
            </select>
          )}
        </CampoAdmin>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500">Así se verá en la pantalla principal</p>
          <div className="max-w-40">
            <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2 py-3 text-center text-slate-800">
              {createElement(iconoCategoria(iconoElegido, nombre), { size: 22, 'aria-hidden': true })}
              <span className="break-words text-xs font-medium leading-tight">{nombre.trim() || 'Nombre de categoría'}</span>
            </div>
          </div>
        </div>

        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onCerrar} className={botonSecundario}>Cancelar</button>
          <button type="submit" disabled={guardando} className={botonPrimario}>
            {guardando ? 'Guardando...' : inicial ? 'Guardar cambios' : 'Crear categoría'}
          </button>
        </div>
      </form>
    </div>
  );
}

function GestionCategorias({ categorias, acciones, revisionSocket }) {
  const [contexto, setContexto] = useState('SERVICIO');
  const [modal, setModal] = useState(null);
  const [guardandoOrden, setGuardandoOrden] = useState(false);
  const [ordenVista, setOrdenVista] = useState(null);
  const [errorOrden, setErrorOrden] = useState('');
  const [contenidoAbierto, setContenidoAbierto] = useState(null);
  const [contenidoPorCategoria, setContenidoPorCategoria] = useState({});
  const [contenidoCargando, setContenidoCargando] = useState(null);
  const [contenidoEditando, setContenidoEditando] = useState(null);
  const [destinosContenido, setDestinosContenido] = useState({});
  const [nombresNuevoDestino, setNombresNuevoDestino] = useState({});
  const [procesandoContenido, setProcesandoContenido] = useState(false);
  const [errorContenido, setErrorContenido] = useState('');
  const contenidoAbiertoRef = useRef(null);
  const obtenerContenidoRef = useRef(acciones.obtenerContenidoCategoria);
  const [eliminacion, setEliminacion] = useState(null);
  const [procesandoEliminacion, setProcesandoEliminacion] = useState(false);
  const categoriasBase = Array.isArray(categorias) ? categorias : [];
  const categoriasLocales = ordenVista ?? categoriasBase;
  const ordenConfirmadoRef = useRef(categoriasBase);
  const ordenPendienteRef = useRef(null);
  const timerOrdenRef = useRef(null);
  const peticionOrdenRef = useRef(false);
  const lista = categoriasEnContexto(categoriasLocales, contexto);
  const generales = lista.filter(esCategoriaGeneral);
  const cantidadActiva = (tipo) => categoriasEnContexto(categorias, tipo)
    .filter((categoria) => categoria.activa !== false).length;
  const sugeridas = RUBROS_SUGERIDOS[contexto].filter(([nombre]) => (
    !lista.some((categoria) => nombreNormalizado(categoria.nombre) === nombreNormalizado(nombre))
  ));

  const solicitarEliminar = (categoria) => {
    const cantidadTotal = (Number(categoria.cantidadServicios) || 0)
      + (Number(categoria.cantidadProductos) || 0);
    if (cantidadTotal === 0) {
      if (window.confirm(`¿Eliminar la categoría «${categoria.nombre}»?`)) {
        acciones.eliminarCategoria(categoria.id);
      }
      return;
    }

    const destinos = lista.filter((item) => item.id !== categoria.id && item.activa !== false);
    const destino = destinos.find(esCategoriaVarios)
      ?? destinos.find(esCategoriaGeneral)
      ?? destinos[0];
    setEliminacion({ categoria, destinoId: destino?.id ?? '', error: '' });
  };

  const confirmarEliminar = async () => {
    if (!eliminacion?.destinoId) {
      setEliminacion((actual) => ({ ...actual, error: 'Elegí una categoría destino para continuar.' }));
      return;
    }
    setProcesandoEliminacion(true);
    const eliminado = await acciones.eliminarCategoria(eliminacion.categoria.id, eliminacion.destinoId);
    setProcesandoEliminacion(false);
    if (eliminado) setEliminacion(null);
    else setEliminacion((actual) => ({ ...actual, error: 'No se pudo reasignar y eliminar. Revisá el aviso y probá de nuevo.' }));
  };

  const cargarContenido = async (categoriaId) => {
    setContenidoCargando(categoriaId);
    try {
      const listaContenido = await obtenerContenidoRef.current(categoriaId);
      setContenidoPorCategoria((actual) => ({ ...actual, [categoriaId]: Array.isArray(listaContenido) ? listaContenido : [] }));
    } catch (error) {
      setErrorContenido(error.message || 'No se pudo cargar el contenido de esta categoría.');
    } finally {
      setContenidoCargando(null);
    }
  };

  const alternarContenido = async (categoriaId) => {
    if (contenidoAbierto === categoriaId) {
      contenidoAbiertoRef.current = null;
      setContenidoAbierto(null);
      setContenidoEditando(null);
      return;
    }
    contenidoAbiertoRef.current = categoriaId;
    setContenidoAbierto(categoriaId);
    setErrorContenido('');
    await cargarContenido(categoriaId);
  };

  const ejecutarAccionContenido = async (categoriaId, accion) => {
    setProcesandoContenido(true);
    setErrorContenido('');
    try {
      const resultado = await accion();
      if (!resultado) {
        setErrorContenido('No se pudo actualizar la publicación. Revisá el aviso y probá de nuevo.');
        return false;
      }
      setContenidoEditando(null);
      await cargarContenido(categoriaId);
      return true;
    } catch (error) {
      setErrorContenido(error.message || 'No se pudo actualizar la publicación.');
      return false;
    } finally {
      setProcesandoContenido(false);
    }
  };

  useEffect(() => () => {
    if (timerOrdenRef.current) clearTimeout(timerOrdenRef.current);
  }, []);

  useEffect(() => {
    obtenerContenidoRef.current = acciones.obtenerContenidoCategoria;
  }, [acciones.obtenerContenidoCategoria]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const categoriaId = contenidoAbiertoRef.current;
      if (categoriaId === null) return;
      setContenidoCargando(categoriaId);
      try {
        const listaContenido = await obtenerContenidoRef.current(categoriaId);
        setContenidoPorCategoria((actual) => ({
          ...actual,
          [categoriaId]: Array.isArray(listaContenido) ? listaContenido : [],
        }));
        setErrorContenido('');
      } catch (error) {
        setErrorContenido(error.message || 'No se pudo cargar el contenido de esta categoría.');
      } finally {
        setContenidoCargando(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [revisionSocket]);

  const enviarOrdenPendiente = async () => {
    if (peticionOrdenRef.current || !ordenPendienteRef.current) return;
    const solicitud = ordenPendienteRef.current;
    ordenPendienteRef.current = null;
    peticionOrdenRef.current = true;
    setGuardandoOrden(true);
    try {
      const resultado = await acciones.reordenarCategorias(solicitud.contexto, solicitud.ids);
      if (!Array.isArray(resultado)) throw new Error('El servidor no devolvió el orden actualizado.');
      ordenConfirmadoRef.current = resultado;
      if (!ordenPendienteRef.current && timerOrdenRef.current === null) {
        acciones.confirmarOrdenCategorias(resultado);
        setOrdenVista(null);
        setErrorOrden('');
      }
    } catch (error) {
      if (!ordenPendienteRef.current && timerOrdenRef.current === null) {
        acciones.actualizarCategorias(ordenConfirmadoRef.current);
        setOrdenVista(null);
        setErrorOrden(error.message || 'No se pudo guardar el nuevo orden. Intentá nuevamente.');
      }
    } finally {
      peticionOrdenRef.current = false;
      setGuardandoOrden(false);
      if (ordenPendienteRef.current && timerOrdenRef.current === null) {
        void enviarOrdenPendiente();
      }
    }
  };

  const mover = (categoria, direccion) => {
    if (esCategoriaGeneral(categoria)) return;
    if (!peticionOrdenRef.current && !ordenPendienteRef.current && timerOrdenRef.current === null) {
      ordenConfirmadoRef.current = categoriasBase;
    }
    const normales = lista.filter((item) => !esCategoriaGeneral(item));
    const indice = normales.findIndex((item) => item.id === categoria.id);
    const destino = indice + direccion;
    if (indice < 0 || destino < 0 || destino >= normales.length) return;
    [normales[indice], normales[destino]] = [normales[destino], normales[indice]];
    const generalesOrdenadas = generales.slice().sort((a, b) => (
      Number(esCategoriaVarios(a)) - Number(esCategoriaVarios(b))
    ));
    const ordenCompleto = [...normales, ...generalesOrdenadas];
    const ids = ordenCompleto.map((item) => item.id);
    const posiciones = new Map(ordenCompleto.map((item, index) => [
      item.id,
      esCategoriaVarios(item) ? 999 : index + 1,
    ]));
    const nuevoOrden = categoriasLocales.map((item) => posiciones.has(item.id)
        ? { ...item, posicion: posiciones.get(item.id) }
        : item);
    setOrdenVista(nuevoOrden);
    acciones.actualizarCategorias(nuevoOrden);
    ordenPendienteRef.current = { contexto, ids };
    setErrorOrden('');
    if (timerOrdenRef.current) clearTimeout(timerOrdenRef.current);
    timerOrdenRef.current = setTimeout(() => {
      timerOrdenRef.current = null;
      void enviarOrdenPendiente();
    }, 350);
  };

  return (
    <section aria-label="Gestión de categorías" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">Revisá el catálogo, su orden y las publicaciones asociadas.</p>
          {guardandoOrden && <p role="status" className="mt-1 text-xs font-medium text-rose-600">Guardando el último orden…</p>}
        </div>
        <button type="button" onClick={() => setModal({ contextoInicial: contexto })}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 font-semibold text-white shadow-sm shadow-rose-600/25 hover:bg-rose-700">
          <Plus size={17} aria-hidden /> Nueva categoría
        </button>
      </div>

      {errorOrden && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorOrden}
        </p>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        {[
          ['SERVICIO', 'Servicios'], ['PRODUCTO', 'Compra / Venta'],
        ].map(([valor, etiqueta]) => (
          <button key={valor} type="button" onClick={() => setContexto(valor)}
                  aria-pressed={contexto === valor}
                  className={`border-b-2 px-3 py-2.5 text-sm font-semibold ${
                    contexto === valor ? 'border-rose-600 text-rose-700' : 'border-transparent text-slate-500'
                  }`}>
            {etiqueta} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs">{cantidadActiva(valor)}</span>
          </button>
        ))}
      </div>

      <section aria-label="Categorías actuales" className="space-y-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Qué tenemos</h3>
          <p className="text-sm text-slate-500">Las categorías generales permanecen fijas al final.</p>
        </div>
        {lista.length ? (
          <ol className="space-y-2">
            {lista.map((categoria, indice) => {
              const fija = esCategoriaGeneral(categoria);
              const cantidad = Number(contexto === 'SERVICIO'
                ? categoria.cantidadServicios : categoria.cantidadProductos) || 0;
              const contenidoAbiertoAhora = contenidoAbierto === categoria.id;
              const destinos = lista.filter((item) => item.id !== categoria.id && item.activa !== false);
              return (
                <li key={categoria.id ?? `${categoria.slug}-${indice}`}
                    className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                    {indice + 1}°
                  </span>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                    {createElement(iconoCategoria(categoria.icono, categoria.nombre), { size: 19, 'aria-hidden': true })}
                  </span>
                  <span className="min-w-[9rem] flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{categoria.nombre}</span>
                      {fija && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        <LockKeyhole size={12} aria-hidden />
                        {esCategoriaVarios(categoria) ? 'Fija (penúltima)' : 'Fija (general)'}
                      </span>}
                      {categoria.activa === false && <Insignia tipo="pausa">Inactiva</Insignia>}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {cantidad === 0
                        ? <Insignia tipo="neutro">Sin publicaciones</Insignia>
                        : `${cantidad} ${contexto === 'SERVICIO' ? (cantidad === 1 ? 'servicio' : 'servicios') : (cantidad === 1 ? 'producto' : 'productos')}`}
                    </span>
                    {fija && cantidad > 0 && (
                      <button type="button"
                              aria-expanded={contenidoAbiertoAhora}
                              onClick={() => alternarContenido(categoria.id)}
                              className="mt-2 text-xs font-semibold text-rose-700 hover:text-rose-800">
                        {contenidoAbiertoAhora ? 'Ocultar contenido' : `Ver contenido (${cantidad})`}
                      </button>
                    )}
                  </span>
                  <div className="ml-auto flex items-center gap-1">
                    {!fija && (
                      <>
                        <button type="button" onClick={() => mover(categoria, -1)} disabled={indice === 0}
                                aria-label={`Subir ${categoria.nombre}`}
                                className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40">
                          <ArrowUp size={17} aria-hidden />
                        </button>
                        <button type="button" onClick={() => mover(categoria, 1)}
                                disabled={indice >= lista.length - generales.length - 1}
                                aria-label={`Bajar ${categoria.nombre}`}
                                className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40">
                          <ArrowDown size={17} aria-hidden />
                        </button>
                      </>
                    )}
                    <button type="button" onClick={() => setModal({ inicial: categoria })}
                            aria-label={`Editar ${categoria.nombre}`}
                            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
                      <Pencil size={16} aria-hidden />
                    </button>
                    {!fija && (
                      <button type="button" onClick={() => solicitarEliminar(categoria)}
                              aria-label={`Eliminar ${categoria.nombre}`}
                              className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700">
                        <Trash2 size={16} aria-hidden />
                      </button>
                    )}
                  </div>
                  {contenidoAbiertoAhora && (
                    <div className="basis-full rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      {contenidoCargando === categoria.id ? (
                        <p role="status" className="text-sm text-slate-500">Cargando publicaciones…</p>
                      ) : (
                        <ul className="space-y-2">
                          {(contenidoPorCategoria[categoria.id] ?? []).map((item) => {
                            const claveItem = `${item.tipo}-${item.id}`;
                            const edicion = contenidoEditando?.clave === claveItem;
                            const destinoId = destinosContenido[claveItem] ?? '';
                            return (
                              <li key={claveItem} className="rounded-lg border border-slate-200 bg-white p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="mr-auto min-w-40">
                                    <span className="block text-sm font-semibold text-slate-800">{item.titulo}</span>
                                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                      <span>{item.tipo === 'SERVICIO' ? 'Servicio' : 'Producto'}</span>
                                      {item.subcategoria && <span className="rounded-full bg-slate-100 px-2 py-0.5">Subrubro: {item.subcategoria}</span>}
                                      <span className={item.estado === 'ACTIVA' ? 'text-emerald-700' : 'text-slate-500'}>
                                        {item.estado === 'ACTIVA' ? 'Visible' : 'Pausada'}
                                      </span>
                                      {item.condicion && <span>{item.condicion}</span>}
                                    </span>
                                  </span>
                                  <button type="button" disabled={procesandoContenido}
                                          onClick={() => setContenidoEditando(edicion ? null : {
                                            clave: claveItem,
                                            tipo: item.tipo,
                                            id: item.id,
                                            titulo: item.titulo,
                                            subcategoria: item.subcategoria ?? '',
                                          })}
                                          className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                                    {edicion ? 'Cancelar edición' : 'Editar nombre / subrubro'}
                                  </button>
                                  <select aria-label={`Categoría destino para ${item.titulo}`}
                                          value={destinoId}
                                          onChange={(evento) => {
                                            const valor = evento.target.value;
                                            setDestinosContenido((actual) => ({ ...actual, [claveItem]: valor }));
                                            if (valor === '__nueva__') {
                                              setNombresNuevoDestino((actual) => ({
                                                ...actual,
                                                [claveItem]: item.subcategoria || item.titulo,
                                              }));
                                            }
                                          }}
                                          className="max-w-48 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700">
                                    <option value="">Mover a categoría…</option>
                                    {destinos.map((destino) => (
                                      <option key={destino.id} value={destino.id}>{destino.nombre}</option>
                                    ))}
                                    <option value="__nueva__">Crear categoría nueva…</option>
                                  </select>
                                  {destinoId === '__nueva__' && (
                                    <input aria-label={`Nombre de la categoría nueva para ${item.titulo}`}
                                           value={nombresNuevoDestino[claveItem] ?? ''}
                                           maxLength={60}
                                           onChange={(evento) => setNombresNuevoDestino((actual) => ({
                                             ...actual, [claveItem]: evento.target.value,
                                           }))}
                                           placeholder="Nombre de categoría"
                                           className="max-w-48 rounded-lg border border-slate-300 px-2 py-2 text-xs text-slate-700" />
                                  )}
                                  <button type="button"
                                          disabled={procesandoContenido || !destinoId
                                            || (destinoId === '__nueva__' && !nombresNuevoDestino[claveItem]?.trim())}
                                          onClick={() => void ejecutarAccionContenido(categoria.id, () => acciones.moverContenidoCategoria(
                                            categoria.id,
                                            item.tipo,
                                            item.id,
                                            destinoId === '__nueva__' ? null : Number(destinoId),
                                            destinoId === '__nueva__' ? nombresNuevoDestino[claveItem].trim() : null,
                                            destinoId === '__nueva__' ? sugerirIconoPorNombre(nombresNuevoDestino[claveItem]) : null
                                          ))}
                                          className="rounded-lg bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50">
                                    {destinoId === '__nueva__' ? 'Crear y mover' : 'Mover / Convertir'}
                                  </button>
                                  <button type="button" disabled={procesandoContenido}
                                          onClick={() => {
                                            if (window.confirm(`¿Eliminar la publicación «${item.titulo}»? Esta acción no se puede deshacer.`)) {
                                              void ejecutarAccionContenido(categoria.id, () => acciones.eliminarContenidoCategoria(
                                                categoria.id, item.tipo, item.id
                                              ));
                                            }
                                          }}
                                          className="rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
                                    Eliminar
                                  </button>
                                </div>
                                {edicion && (
                                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                    <label className="text-xs font-semibold text-slate-600">
                                      Nombre / título
                                      <input value={contenidoEditando.titulo} maxLength={120}
                                             onChange={(evento) => setContenidoEditando((actual) => ({
                                               ...actual, titulo: evento.target.value,
                                             }))}
                                             className={`${entradaForm} mt-1`} />
                                    </label>
                                    <label className="text-xs font-semibold text-slate-600">
                                      Subrubro (opcional)
                                      <input value={contenidoEditando.subcategoria} maxLength={60}
                                             onChange={(evento) => setContenidoEditando((actual) => ({
                                               ...actual, subcategoria: evento.target.value,
                                             }))}
                                             className={`${entradaForm} mt-1`} />
                                    </label>
                                    <div className="flex gap-2 sm:col-span-2">
                                      <button type="button" disabled={procesandoContenido || !contenidoEditando.titulo.trim()}
                                              onClick={() => void ejecutarAccionContenido(categoria.id, () => acciones.editarContenidoCategoria(
                                                categoria.id,
                                                contenidoEditando.tipo,
                                                contenidoEditando.id,
                                                contenidoEditando.titulo.trim(),
                                                contenidoEditando.subcategoria.trim() || null
                                              ))}
                                              className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                                        Guardar cambios
                                      </button>
                                      <button type="button" onClick={() => setContenidoEditando(null)}
                                              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                                        Cancelar
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                          {(contenidoPorCategoria[categoria.id] ?? []).length === 0 && (
                            <li className="text-sm text-slate-500">No hay publicaciones asociadas en esta categoría.</li>
                          )}
                        </ul>
                      )}
                      {errorContenido && (
                        <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-rose-700">
                          <span>{errorContenido}</span>
                          <button type="button" onClick={() => cargarContenido(categoria.id)} className="underline">Reintentar</button>
                        </div>
                      )}
                    </div>
                  )}
                  {eliminacion?.categoria.id === categoria.id && (
                    <div role="group" aria-label={`Reasignar publicaciones de ${categoria.nombre}`}
                         className="basis-full rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                      <p className="mb-2 text-sm font-semibold text-slate-800">
                        Esta categoría tiene {Number(categoria.cantidadServicios) + Number(categoria.cantidadProductos)} publicaciones. Elegí dónde moverlas:
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <select aria-label="Categoría destino"
                                value={eliminacion.destinoId}
                                onChange={(evento) => setEliminacion((actual) => ({
                                  ...actual, destinoId: evento.target.value ? Number(evento.target.value) : '',
                                  error: '',
                                }))}
                                className={`${entradaForm} min-w-48 flex-1`}>
                          <option value="">Elegí una categoría destino</option>
                          {destinos.map((destino) => (
                            <option key={destino.id} value={destino.id}>{destino.nombre}</option>
                          ))}
                        </select>
                        <button type="button" disabled={procesandoEliminacion || !eliminacion.destinoId || destinos.length === 0}
                                onClick={confirmarEliminar}
                                className="rounded-lg bg-rose-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
                          {procesandoEliminacion ? 'Moviendo...' : 'Mover publicaciones y eliminar'}
                        </button>
                        <button type="button" disabled={procesandoEliminacion}
                                onClick={() => setEliminacion(null)}
                                className="rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-white">
                          Cancelar
                        </button>
                      </div>
                      {destinos.length === 0 && (
                        <p role="alert" className="mt-2 text-xs text-rose-700">No hay otra categoría activa en este contexto para recibir las publicaciones.</p>
                      )}
                      {eliminacion.error && <p role="alert" className="mt-2 text-xs font-medium text-rose-700">{eliminacion.error}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
            Todavía no hay categorías en este contexto.
          </p>
        )}
      </section>

      <section aria-label="Categorías sugeridas" className="space-y-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Qué nos falta</h3>
          <p className="text-sm text-slate-500">Rubros sugeridos que todavía no forman parte del catálogo.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {sugeridas.length ? sugeridas.map(([nombre, icono]) => (
            <button key={nombre} type="button"
                    onClick={() => setModal({ contextoInicial: contexto, nombreInicial: nombre, iconoInicial: icono })}
                    className="rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100">
              + Agregar {nombre}
            </button>
          )) : <p className="text-sm text-slate-500">Ya están creadas todas las sugerencias de esta lista.</p>}
        </div>
      </section>

      {modal && (
        <ModalCategoria key={`${modal.inicial?.id ?? 'nueva'}-${modal.contextoInicial ?? ''}-${modal.nombreInicial ?? ''}`}
                        {...modal} categorias={categorias} onCerrar={() => setModal(null)}
                        onGuardar={acciones.guardarCategoria} />
      )}
    </section>
  );
}

export default function PanelAdmin({ estado, onEstado, datos, acciones, aviso, revisionSocket, onVolver }) {
  const tabSolicitado = estado?.tab;
  const tab = SECCIONES_ADMIN.some(([id]) => id === tabSolicitado) ? tabSolicitado : 'usuarios';
  const seccionActual = SECCIONES_ADMIN.find(([id]) => id === tab) ?? SECCIONES_ADMIN[0];
  const descripciones = {
    usuarios: 'Gestioná cuentas, permisos y todas las publicaciones de cada perfil.',
    servicios: 'Administrá servicios, propietarios, planes y disponibilidad.',
    clasificados: 'Revisá las publicaciones de Compra / Venta, activas y pausadas.',
    categorias: 'Organizá los rubros, sus íconos y el orden del catálogo público.',
    publicidad: 'Gestioná publicidades, vencimientos y rendimiento.',
    planes: 'Configurá tu WhatsApp de ventas, precios y visibilidad de cada plan.',
    actividad: 'Métricas, moderación y datos útiles para la comunidad.',
  };
  const seleccionar = (id) => onEstado({ tab: id, usuarioId: null, busqueda: '' });
  const navegacion = (
    <nav aria-label="Secciones del panel" className="flex gap-2 overflow-x-auto px-4 pb-3 md:block md:space-y-1 md:overflow-visible md:px-3 md:pb-0">
      {SECCIONES_ADMIN.map(([id, texto, Icono]) => {
        const activa = tab === id;
        return (
          <button key={id} type="button" onClick={() => seleccionar(id)} aria-current={activa ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition md:w-full ${
                    activa ? 'border-slate-900 bg-slate-900 text-white shadow-sm' : 'border-transparent bg-white text-slate-600 hover:bg-slate-100 md:bg-transparent'
                  }`}>
            <Icono size={17} aria-hidden /> {texto}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 md:flex">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white md:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/icono.png?v=3" alt="" className="h-8 w-8 object-contain" />
            <h1 className="truncate font-bold text-slate-900">Red Trejo · Admin</h1>
          </div>
          <button type="button" onClick={onVolver} aria-label="Volver a la app"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100">
            <ArrowLeft size={19} aria-hidden />
          </button>
        </div>
        {navegacion}
      </header>

      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200/90 bg-white px-3 py-5 md:fixed md:inset-y-0 md:flex">
        <div>
          <div className="mb-8 flex items-center gap-3 px-3">
            <img src="/icono.png?v=3" alt="" className="h-10 w-10 object-contain" />
            <h1 className="text-base font-bold tracking-tight text-slate-900">Red Trejo · Admin</h1>
          </div>
          {navegacion}
        </div>
        <button type="button" onClick={onVolver}
                className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
          <ArrowLeft size={17} aria-hidden /> Volver a la app
        </button>
      </aside>

      <main className="min-w-0 flex-1 p-4 pb-24 md:ml-64 md:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-600">Panel de control</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{seccionActual[1]}</h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">{descripciones[tab]}</p>
            </div>
            <div className="hidden md:block">
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">Obispo Trejo · Administración</span>
            </div>
          </header>

          {tab === 'usuarios' && <SeccionUsuarios datos={datos} acciones={acciones} estado={estado} onEstado={onEstado} />}
          {tab === 'servicios' && <SeccionServicios datos={datos} acciones={acciones} estado={estado} onEstado={onEstado} />}
          {tab === 'clasificados' && <SeccionClasificados datos={datos} acciones={acciones} estado={estado} onEstado={onEstado} />}
          {tab === 'categorias' && (
            <GestionCategorias categorias={datos?.categorias} acciones={acciones} revisionSocket={revisionSocket} />
          )}
          {tab === 'publicidad' && <SeccionPublicidad datos={datos} acciones={acciones} />}
          {tab === 'planes' && <SeccionPlanes planes={datos?.planes} onGuardar={acciones?.guardarPlanes} />}
          {tab === 'actividad' && (
            <div className="space-y-6">
              <SeccionResumen datos={datos} />
              <MetricasWhatsApp />
              <Moderacion datos={datos} acciones={acciones} />
              <section className="space-y-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Utilidades del pueblo</h3>
                  <p className="text-sm text-slate-500">Información visible en la aplicación.</p>
                </div>
                <SeccionPueblo datos={datos} acciones={acciones} />
              </section>
            </div>
          )}
        </div>
      </main>

      <NotificacionToast mensaje={aviso} />
    </div>
  );
}

/* ═════════ CATEGORÍAS ═════════ */
