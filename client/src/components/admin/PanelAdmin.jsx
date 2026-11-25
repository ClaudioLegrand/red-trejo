import { useState } from 'react';
import { ArrowLeft, Briefcase, Pencil, Phone, Plus, Search, Star, Tag, Trash2, Users } from 'lucide-react';
import Interruptor from '../common/Interruptor';
import Spinner from '../common/Spinner';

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
  const [editando, setEditando] = useState(null);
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
                    <span className="text-xs font-medium text-blue-600">· {b.clics ?? 0} clics</span>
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
                <Interruptor activo={activo} procesando={acciones.estaProcesando(`banner-${b.id}`)}
                             onCambio={() => acciones.alternarPatrocinio(b.id)} etiqueta={`${activo ? 'Pausar' : 'Activar'} ${b.anunciante}`} />
              </div>
            </li>
          );
        })}
      </ul>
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
  return (
    <>
      <FormFarmacia farmacia={datos.farmacia} onGuardar={acciones.guardarFarmacia} />
      <FormColectivos colectivos={datos.colectivos} onGuardar={acciones.guardarColectivos} />
      <FormSos emergencias={datos.emergencias} onGuardar={acciones.guardarSos} />
    </>
  );
}

/* ───────── Panel Admin ───────── */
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
            <button type="button" disabled={acciones.estaProcesando(`eliminar-servicio-${p.id}`)} onClick={() => setConfirmando(false)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-slate-800 active:bg-gray-100 disabled:opacity-60">Cancelar</button>
            <button type="button" disabled={acciones.estaProcesando(`eliminar-servicio-${p.id}`)}
                    onClick={() => acciones.eliminar('servicio', p.id)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white active:bg-red-700 disabled:opacity-60">
              <span className="inline-flex items-center gap-2">
                {acciones.estaProcesando(`eliminar-servicio-${p.id}`) && <Spinner />}
                {acciones.estaProcesando(`eliminar-servicio-${p.id}`) ? 'Eliminando...' : 'Eliminar'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
          <FilaInterruptor titulo={activo ? 'Activo' : 'Pausado'} subtitulo="Visible en la app" activo={activo}
                           onCambio={() => acciones.alternarActivo('servicio', p.id)} etiqueta={`${activo ? 'Pausar' : 'Activar'} ${p.nombre}`}
                           procesando={acciones.estaProcesando(`activo-servicio-${p.id}`)} />
          <FilaInterruptor titulo={premium ? 'Premium · Verificado' : 'Gratuito'} subtitulo="Aparece primero, con WhatsApp y sello" activo={premium}
                           onCambio={() => acciones.alternarPremium(p.id)} etiqueta={`${premium ? 'Quitar' : 'Dar'} Premium a ${p.nombre}`}
                           procesando={acciones.estaProcesando(`premium-${p.id}`)} />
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
                    <Interruptor activo={f.activo} procesando={acciones.estaProcesando(`activo-${f.clase}-${f.id}`)}
                                 onCambio={() => acciones.alternarActivo(f.clase, f.id)} etiqueta={`${f.activo ? 'Pausar' : 'Activar'} ${f.titulo}`} />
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

export default function PanelAdmin({ estado, onEstado, datos, acciones, aviso, onVolver }) {
  const tab = estado?.tab ?? 'resumen';

  return (
    <div className="min-h-screen bg-gray-50 text-slate-900">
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

      {aviso && (
        <p role="status" className="fixed inset-x-4 bottom-4 mx-auto max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-center font-semibold text-white shadow-lg">
          {aviso}
        </p>
      )}
    </div>
  );
}

/* ═════════ CATEGORÍAS ═════════ */
