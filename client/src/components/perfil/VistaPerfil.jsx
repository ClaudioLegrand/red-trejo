import { useEffect, useRef, useState } from 'react';
import { Briefcase, ChevronRight, Download, LogOut, MessageCircle, MoreVertical, Pencil, Share, Shield, Smartphone, Sparkles, Tag, Trash2, X } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { registrarEventoMetrica } from '../../services/metricas';
import Interruptor from '../common/Interruptor';
import Spinner from '../common/Spinner';

function OfertaInstalacion({ instalacion }) {
  const [mensajeInstalacion, setMensajeInstalacion] = useState('');
  const [cerrando, setCerrando] = useState(false);
  const temporizadorCierre = useRef(null);

  useEffect(() => () => {
    if (temporizadorCierre.current) window.clearTimeout(temporizadorCierre.current);
  }, []);

  if (!instalacion.mostrarGuia) return null;

  const iniciarInstalacion = async () => {
    setMensajeInstalacion('');
    try {
      const resultado = await instalacion.instalar();
      if (resultado?.outcome === 'dismissed') {
        setMensajeInstalacion('La instalación se canceló. Podés volver a intentarlo desde este perfil.');
      }
    } catch {
      setMensajeInstalacion('No se pudo abrir la instalación. Probá desde el menú del navegador.');
    }
  };

  const finalizarCierre = () => {
    if (temporizadorCierre.current) window.clearTimeout(temporizadorCierre.current);
    instalacion.descartarGuia();
  };

  const cerrarGuia = () => {
    if (cerrando) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finalizarCierre();
      return;
    }
    setCerrando(true);
    temporizadorCierre.current = window.setTimeout(finalizarCierre, 260);
  };

  const alTerminarCierre = (event) => {
    if (event.target === event.currentTarget && event.propertyName === 'grid-template-rows') {
      finalizarCierre();
    }
  };

  return (
    <div
      onTransitionEnd={alTerminarCierre}
      className={`grid overflow-hidden transition-[grid-template-rows,opacity,transform] duration-200 ease-out motion-reduce:transition-none ${cerrando ? 'pointer-events-none grid-rows-[0fr] -translate-y-1 opacity-0' : 'grid-rows-[1fr] translate-y-0 opacity-100'}`}
    >
      <div className="min-h-0 overflow-hidden">
        <section className="relative rounded-2xl border border-slate-200 bg-white p-3.5 pr-12 text-left shadow-sm">
          <button
            type="button"
            onClick={cerrarGuia}
            aria-label="Cerrar aviso de instalación durante esta sesión"
            className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <X size={17} aria-hidden />
          </button>
          <div className="flex items-start gap-3">
            <img src="/icono.png?v=3" alt="" className="h-10 w-10 shrink-0 rounded-xl object-contain" />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-slate-900">Instalá Red Trejo en tu celular</h2>
              {instalacion.puedeInstalar ? (
                <>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Acceso directo en tu pantalla de inicio, sin ocupar espacio.
                  </p>
                  <button type="button" onClick={iniciarInstalacion}
                          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600">
                    <Download size={16} aria-hidden /> Instalar app
                  </button>
                </>
              ) : instalacion.ios ? (
                <ol className="mt-2 space-y-1.5 text-xs leading-5 text-slate-600">
                  <li className="flex items-start gap-2">
                    <Share size={15} aria-hidden className="mt-0.5 shrink-0 text-slate-500" />
                    <span>1. Abrí esta página en Safari y tocá Compartir.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Smartphone size={15} aria-hidden className="mt-0.5 shrink-0 text-slate-500" />
                    <span>2. Elegí «Agregar a inicio».</span>
                  </li>
                </ol>
              ) : instalacion.android ? (
                <ol className="mt-2 space-y-1.5 text-xs leading-5 text-slate-600">
                  <li className="flex items-start gap-2">
                    <MoreVertical size={15} aria-hidden className="mt-0.5 shrink-0 text-slate-500" />
                    <span>1. Abrí Red Trejo en Chrome y tocá el menú (⋮).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download size={15} aria-hidden className="mt-0.5 shrink-0 text-slate-500" />
                    <span>2. Elegí «Instalar aplicación» o «Agregar a la pantalla principal».</span>
                  </li>
                </ol>
              ) : (
                <p className="mt-2 text-xs leading-5 text-slate-600">
                  Para instalarla, abrí Red Trejo en Chrome para Android o Safari en iPhone y usá la opción para agregarla a la pantalla de inicio.
                </p>
              )}
              {mensajeInstalacion && <p role="status" className="mt-2 text-xs font-medium text-amber-800">{mensajeInstalacion}</p>}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

const inicialesDe = (nombre = '') =>
  String(nombre).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

function calcularVigencia(fechaIso) {
  if (!fechaIso) return null;
  const [y, m, d] = String(fechaIso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  const fechaVence = new Date(y, m - 1, d);
  const ahora = new Date();
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const dias = Math.round((fechaVence - hoy) / 86_400_000);
  const fechaTexto = fechaVence.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
  return { dias, fechaTexto, porVencer: dias <= 5 };
}

function linkRenovacionWhatsApp(planes, item, esRenovacion) {
  const telefono = String(planes?.whatsappVentas ?? '').replace(/\D/g, '');
  if (telefono.length < 8) return null;
  const nombre = item.titulo || item.nombre || 'mi servicio';
  const mensaje = esRenovacion
    ? `Hola! Quiero renovar por 1 mes el Plan Profesional de "${nombre}" (ID #${item.id}) en Red Trejo.`
    : `Hola! Quiero activar el Plan Profesional por 1 mes para "${nombre}" (ID #${item.id}) en Red Trejo.`;
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}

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

function TarjetaPublicacion({ item, clase, planes, onEditar, onEliminar, onAlternar, onMejorarPremium, estaProcesando }) {
  const [confirmando, setConfirmando] = useState(false);
  if (!item || typeof item !== 'object') return null;

  
  const titulo = item.titulo || 'Sin título';
  const activo = item.activo !== false;
  const Icono = item.Icono ?? (clase === 'servicio' ? Briefcase : Tag);
  const esServicio = clase === 'servicio';
  const esPremium = esServicio && (item.plan === 'premium' || item.verificado === true);
  const vigencia = esPremium ? calcularVigencia(item.premiumHasta) : null;
  const urlWhatsapp = esServicio ? linkRenovacionWhatsApp(planes, item, esPremium) : null;
  const botonIcono = 'grid h-10 w-10 shrink-0 place-items-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';

  return (
    <li className={`rounded-2xl border border-gray-200 bg-white p-3 ${activo ? '' : 'opacity-75'}`}>
      <div className="flex items-center gap-3">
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
            {esServicio && !esPremium && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-slate-600">Gratis</span>
            )}
            {esPremium && (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">Plan Profesional</span>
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

      {esPremium && (
        <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
          vigencia?.porVencer
            ? 'border-amber-200 bg-amber-50/80 text-amber-950'
            : 'border-blue-100 bg-blue-50/60 text-slate-700'
        }`}>
          <span className="font-medium">
            {vigencia
              ? (vigencia.dias <= 0
                  ? `Tu Plan Profesional vence hoy (${vigencia.fechaTexto})`
                  : `Quedan ${vigencia.dias} ${vigencia.dias === 1 ? 'día' : 'días'} · Vence el ${vigencia.fechaTexto}`)
              : 'Plan Profesional activo'}
          </span>
          {urlWhatsapp ? (
            <a
              href={urlWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => registrarEventoMetrica({
                tipo: 'whatsapp_click',
                destinoId: item.id,
                origen: 'perfil_renovacion',
              })}
              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
            >
              <MessageCircle size={13} aria-hidden />
              {vigencia?.porVencer ? 'Renovar 1 mes' : 'Extender 1 mes'}
            </a>
          ) : (
            <button type="button" onClick={onMejorarPremium} className="font-bold text-blue-700 hover:underline">
              Ver planes →
            </button>
          )}
        </div>
      )}

      {esServicio && !esPremium && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
          <span className="text-slate-600">Aparecé primero con 6 fotos y WhatsApp</span>
          {urlWhatsapp ? (
            <a
              href={urlWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => registrarEventoMetrica({
                tipo: 'whatsapp_click',
                destinoId: item.id,
                origen: 'perfil_destacar',
              })}
              className="shrink-0 font-bold text-rose-600 hover:underline"
            >
              Destacar →
            </a>
          ) : (
            <button type="button" onClick={onMejorarPremium} className="shrink-0 font-bold text-rose-600 hover:underline">
              Ver planes →
            </button>
          )}
        </div>
      )}

      {confirmando ? (
        <div role="alert" className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p className="text-sm font-semibold text-slate-900">¿Eliminar esta publicación?</p>
          <div className="flex shrink-0 gap-2">
            <button type="button" disabled={estaProcesando(`eliminar-${clase}-${item.id}`)} onClick={() => setConfirmando(false)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100 disabled:opacity-60">
              Cancelar
            </button>
            <button type="button" disabled={estaProcesando(`eliminar-${clase}-${item.id}`)}
                    onClick={() => onEliminar?.(clase, item.id)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white active:bg-red-700 disabled:opacity-60">
              <span className="inline-flex items-center gap-2">
                {estaProcesando(`eliminar-${clase}-${item.id}`) && <Spinner />}
                {estaProcesando(`eliminar-${clase}-${item.id}`) ? 'Eliminando...' : 'Eliminar'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <p className="text-sm text-slate-600">{activo ? 'Visible en Red Trejo' : 'Pausado: nadie lo ve'}</p>
          <Interruptor activo={activo} procesando={estaProcesando(`activo-${clase}-${item.id}`)}
                       onCambio={() => onAlternar?.(clase, item.id)}
                       etiqueta={`${activo ? 'Pausar' : 'Activar'} ${titulo}`} />
        </div>
      )}
    </li>
  );
}

function PerfilLogueado({ usuario, servicios, productos, planes, instalacion, onLogout, onEditar, onEliminar, onAlternar, onMejorarPremium, onAbrirAdmin, estaProcesando }) {
  const [pestana, setPestana] = useState('servicios');
  const lista = (v) => (Array.isArray(v) ? v : []);
  const misServicios = lista(servicios);
  const misProductos = lista(productos);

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
    <section className="space-y-4 px-4 pb-4 pt-5">
      <OfertaInstalacion instalacion={instalacion} />
      <div className="flex items-center justify-between rounded-2xl bg-gray-50 p-4">
        <div className="flex min-w-0 items-center gap-3">
          {usuario.avatar
            ? <img src={usuario.avatar} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
            : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-600 text-lg font-bold text-white" aria-hidden>
                {inicialesDe(usuario.nombre)}
              </span>}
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

      {onAbrirAdmin && (
        <button type="button" onClick={onAbrirAdmin}
                className="flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 active:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <Shield size={18} aria-hidden className="text-blue-600" /> Panel de Administrador
        </button>
      )}

      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
        <div className="grid grid-cols-2 gap-3">
          <Resumen Icono={Briefcase} numero={resServicios.numero} etiqueta={resServicios.etiqueta} />
          <Resumen Icono={Tag} numero={resProductos.numero} etiqueta={resProductos.etiqueta} />
        </div>

        <div role="tablist" aria-label="Mis publicaciones" className="flex rounded-xl bg-gray-100 p-1">
          {boton('servicios', 'Mis Servicios', misServicios.length)}
          {boton('productos', 'Mis Productos', misProductos.length)}
        </div>
      </div>

      <div role="tabpanel" id="perfil-panel" aria-labelledby={`perfil-tab-${pestana}`} className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-slate-600">
            {esServicios
              ? 'Todavía no ofrecés ningún servicio. Tocá Publicar para sumar el primero.'
              : 'Todavía no vendés ningún producto. Tocá Publicar para sumar el primero.'}
          </p>
        ) : (
          <ul className="space-y-2 md:col-span-2 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
            {items.map((it, i) => (
              <TarjetaPublicacion
                key={it?.id ?? i}
                item={it}
                clase={clase}
                planes={planes}
                onEditar={onEditar}
                onEliminar={onEliminar}
                onAlternar={onAlternar}
                onMejorarPremium={onMejorarPremium}
                estaProcesando={estaProcesando}
              />
            ))}
          </ul>
        )}
      </div>

      {!usuario.esAdmin && (() => {
        const servicioActivo = misServicios.find((s) => s?.plan === 'premium' || s?.verificado === true);
        const vig = servicioActivo ? calcularVigencia(servicioActivo.premiumHasta) : null;
        const urlWa = servicioActivo ? linkRenovacionWhatsApp(planes, servicioActivo, true) : null;

        if (servicioActivo) {
          return (
            <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 shadow-sm ${
              vig?.porVencer
                ? 'border-amber-200 bg-amber-50/70'
                : 'border-blue-100 bg-blue-50/60'
            }`}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-blue-600 shadow-2xs">
                  <Sparkles size={19} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">Plan Profesional activo</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {vig
                      ? (vig.dias <= 0
                          ? `Vence hoy (${vig.fechaTexto})`
                          : `Vence el ${vig.fechaTexto} · Quedan ${vig.dias} ${vig.dias === 1 ? 'día' : 'días'}`)
                      : 'Activo sin vencimiento'}
                  </p>
                </div>
              </div>
              {urlWa ? (
                <a
                  href={urlWa}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => registrarEventoMetrica({
                    tipo: 'whatsapp_click',
                    destinoId: servicioActivo.id,
                    origen: 'perfil_renovacion',
                  })}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700"
                >
                  <MessageCircle size={15} aria-hidden /> Renovar
                </a>
              ) : (
                <button type="button" onClick={onMejorarPremium} className="shrink-0 text-xs font-bold text-blue-700 hover:underline">
                  Ver plan →
                </button>
              )}
            </div>
          );
        }

        return (
          <button
            type="button"
            onClick={onMejorarPremium}
            className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <Sparkles size={19} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-900">Destacá tu servicio o comercio</span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                Aparecé primero en tu rubro o anunciá en el inicio.
              </span>
            </span>
            <ChevronRight size={18} aria-hidden className="shrink-0 text-slate-400" />
          </button>
        );
      })()}
    </section>
  );
}

export default function VistaPerfil({ usuario, aviso, servicios, productos, planes, instalacion, onLogin, onLogout, onEditar, onEliminar, onAlternar, onMejorarPremium, onAbrirAdmin, estaProcesando }) {
  const [iniciandoSesion, setIniciandoSesion] = useState(false);
  const [servidorDespertando, setServidorDespertando] = useState(false);
  const loginEnCurso = useRef(false);
  useEffect(() => {
    if (!iniciandoSesion) return undefined;
    const timer = setTimeout(() => setServidorDespertando(true), 4000);
    return () => clearTimeout(timer);
  }, [iniciandoSesion]);

  if (!usuario) {
    const iniciarConCredencial = async (credential) => {
      if (!credential || loginEnCurso.current) return;
      loginEnCurso.current = true;
      setServidorDespertando(false);
      setIniciandoSesion(true);
      try {
        await onLogin(credential);
      } finally {
        loginEnCurso.current = false;
        setIniciandoSesion(false);
      }
    };

    return (
      <section className="flex flex-col items-center px-6 pt-4 text-center md:mx-auto md:my-4 md:max-w-3xl md:rounded-3xl md:border md:border-slate-200 md:bg-white md:shadow-sm">
        <div className="w-full max-w-sm">
          <OfertaInstalacion instalacion={instalacion} />
        </div>
        <div className="grid h-20 w-20 place-items-center rounded-2xl bg-slate-900 text-3xl font-bold text-white" aria-hidden>RT</div>
        <h1 className="mt-4 text-3xl font-bold text-slate-900">Red Trejo</h1>
        <p className="mt-3 max-w-xs text-lg text-slate-700">
          Iniciá sesión para publicar tus servicios o productos y dejar reseñas
        </p>

        {aviso && (
          <p role="status" className="mt-4 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">{aviso}</p>
        )}

        <div className="mt-6 flex min-h-11 justify-center">
          {iniciandoSesion ? (
            <div role="status" className="flex flex-col items-center gap-2 text-sm font-semibold text-slate-700">
              <span className="inline-flex items-center gap-2"><Spinner className="h-5 w-5" /> Iniciando sesión...</span>
              {servidorDespertando && <span className="text-xs font-normal text-slate-500">Conectando con el servidor, esto puede tardar unos segundos.</span>}
            </div>
          ) : (
            <GoogleLogin
              onSuccess={(res) => iniciarConCredencial(res.credential)}
              onError={() => console.error('Error al iniciar sesión con Google')}
              theme="outline"
              size="large"
              shape="pill"
              text="continue_with"
            />
          )}
        </div>
        <aside className="mt-5 w-full max-w-sm rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-left">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Shield size={17} aria-hidden className="text-blue-700" /> Tu cuenta está protegida con Google
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
            Red Trejo nunca te pedirá contraseñas ni datos bancarios. Si ya figurás en el directorio y querés administrar tu perfil, pedile al administrador que vincule tu Gmail para tomar el control al instante.
          </p>
        </aside>
        <button
          type="button"
          onClick={onMejorarPremium}
          className="mt-4 flex w-full max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
            <Sparkles size={19} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900">Destacá tu servicio o comercio</span>
            <span className="mt-0.5 block text-xs leading-5 text-slate-500">
              Conocé los planes para aparecer primero en Trejo.
            </span>
          </span>
          <ChevronRight size={18} aria-hidden className="shrink-0 text-slate-400" />
        </button>
      </section>
    );
  }

  return (
    <>
      <PerfilLogueado usuario={usuario} servicios={servicios} productos={productos} planes={planes} instalacion={instalacion} onLogout={onLogout}
                      onEditar={onEditar} onEliminar={onEliminar} onAlternar={onAlternar} onMejorarPremium={onMejorarPremium} onAbrirAdmin={onAbrirAdmin} estaProcesando={estaProcesando} />
    </>
  );
}