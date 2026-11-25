import { useRef, useState } from 'react';
import { Camera, Star, X } from 'lucide-react';
import { subirImagen } from '../../services/cloudinary';
import Interruptor from '../common/Interruptor';
import Spinner from '../common/Spinner';

const entrada = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600';

function telefonoValido(t) {
  let d = String(t ?? '').replace(/\D/g, '');
  if (d.startsWith('549')) d = d.slice(3);
  else if (d.startsWith('54')) d = d.slice(2);
  d = d.replace(/^0+/, '');
  return d.length === 10;
}

function Marco({ titulo, textoGuardar, puedeGuardar, faltantes, onCancelar, onGuardar, guardando, subiendoFotos, error, children }) {
  const ocupado = guardando || subiendoFotos;
  const textoAccion = subiendoFotos ? 'Subiendo fotos...' : guardando ? 'Guardando...' : textoGuardar;
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo}
         className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-white md:flex md:items-center md:justify-center md:bg-slate-950/40 md:p-6">
      <div className="md:max-h-[90vh] md:w-full md:max-w-3xl md:overflow-y-auto md:rounded-3xl md:border md:border-slate-200 md:bg-white md:shadow-2xl">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto grid max-w-md grid-cols-[auto_1fr_auto] items-center gap-2 px-2 py-2 md:max-w-none md:px-5">
          <button type="button" onClick={onCancelar} disabled={ocupado} autoFocus
                  className="h-11 justify-self-start rounded-full px-3 text-base font-semibold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            Cancelar
          </button>
          <h1 className="truncate text-center text-base font-bold text-slate-900">{titulo}</h1>
          <button type="button" onClick={onGuardar} disabled={!puedeGuardar || ocupado}
                  className="h-11 justify-self-end whitespace-nowrap rounded-full bg-slate-900 px-4 text-base font-bold text-white active:bg-slate-700 disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">
            <span className="inline-flex items-center gap-1.5">
              {ocupado && <Spinner />}
              {textoAccion}
            </span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-md space-y-4 p-4 pb-12 md:max-w-none md:p-6 md:pb-6">
        <p className={`text-sm ${puedeGuardar ? 'text-green-800' : 'text-slate-600'}`} role="status">
          {puedeGuardar ? 'Todo listo para guardar.' : `Para guardar falta: ${faltantes.join(', ')}. (* obligatorio)`}
        </p>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
        <fieldset disabled={ocupado} className="space-y-4 disabled:opacity-70 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
          {children}
        </fieldset>
      </div>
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

function ZonaFotos({ fotos, onCambio, max, textoSubir, onSubiendoCambio }) {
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
    onSubiendoCambio?.(true);
    setErrorFoto('');
    try {
      const urls = await Promise.all(archivos.map((f) => subirImagen(f)));
      onCambio([...fotos, ...urls]);
    } catch (err) {
      console.error(err);
      setErrorFoto(err?.message || 'No se pudo subir la foto. Revisá tu conexión o la configuración de Cloudinary.');
    } finally {
      setSubiendo(false);
      onSubiendoCambio?.(false);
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

const DIAS = [['lun', 'Lun'], ['mar', 'Mar'], ['mie', 'Mié'], ['jue', 'Jue'], ['vie', 'Vie'], ['sab', 'Sáb'], ['dom', 'Dom']];
const hora = (h) => (h ? `${Number(h.split(':')[0])}:${h.split(':')[1] ?? '00'}` : '');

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

export function FormularioServicio({ grupos, inicial, onCancelar, onGuardar }) {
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
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFotos, setSubiendoFotos] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState('');

  const telOk = telefonoValido(telefono);
  const faltantes = [
    !nombre.trim() && 'nombre',
    !categoria && 'categoría',
    !telOk && 'teléfono válido',
  ].filter(Boolean);

  const alternarDia = (k) => setDias((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d, k]));

  const guardar = async () => {
    if (guardando || subiendoFotos) return;
    if (faltantes.length) return;
    const hayDisponibilidad = dias.length > 0 || urgencias24 || (desde && hasta);
    setGuardando(true);
    setErrorGuardar('');
    try {
      await onGuardar({
        nombre: nombre.trim(), categoriaSlug: categoria, descripcion: descripcion.trim(),
        telefono: telefono.trim(), direccion: direccion.trim(),
        horarios: hayDisponibilidad ? armarHorarios({ dias, desde, hasta, urgencias24 }) : (inicial?.horarios ?? ''),
        disponibilidad: { dias, desde, hasta, urgencias24 }, urgencias24,
        foto: fotos[0] ?? '', interesPremium, activo,
      });
    } catch {
      setErrorGuardar('No se pudo guardar el servicio. Tus datos siguen en el formulario; probá de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Marco titulo="Nuevo Servicio" textoGuardar={etiquetaGuardar(activo, Boolean(inicial))}
           puedeGuardar={faltantes.length === 0} faltantes={faltantes}
           onCancelar={onCancelar} onGuardar={guardar} guardando={guardando}
           subiendoFotos={subiendoFotos} error={errorGuardar}>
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
        <p className="text-sm text-slate-600">
          La foto se guarda en tu perfil. La portada visual en el listado está disponible para profesionales verificados/Premium.
        </p>
        <ZonaFotos fotos={fotos} onCambio={setFotos} max={1} textoSubir="Subir foto del perfil" onSubiendoCambio={setSubiendoFotos} />
      </SeccionForm>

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

export function FormularioProducto({ grupos, inicial, onCancelar, onGuardar }) {
  const fotosIniciales = Array.isArray(inicial?.fotos) && inicial.fotos.length
    ? inicial.fotos : [inicial?.imagen].filter(Boolean);
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [precio, setPrecio] = useState(inicial?.precio != null ? String(inicial.precio) : '');
  const [estado, setEstado] = useState(inicial?.estado ?? '');
  const [categoria, setCategoria] = useState(inicial?.categoriaSlug ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [telefono, setTelefono] = useState(inicial?.whatsapp ?? '');
  const [fotos, setFotos] = useState(fotosIniciales.slice(0, 3));
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFotos, setSubiendoFotos] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState('');

  const faltantes = [
    !titulo.trim() && 'título',
    precio === '' && 'precio',
    !estado && 'estado (nuevo o usado)',
    !categoria && 'categoría',
  ].filter(Boolean);

  const guardar = async () => {
    if (guardando || subiendoFotos) return;
    if (faltantes.length) return;
    setGuardando(true);
    setErrorGuardar('');
    try {
      await onGuardar({ titulo: titulo.trim(), precio: Number(precio), estado, categoriaSlug: categoria,
                        descripcion: descripcion.trim(), telefono: telefono.trim(), fotos, activo });
    } catch {
      setErrorGuardar('No se pudo guardar el producto. Tus datos siguen en el formulario; probá de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Marco titulo="Nuevo Producto" textoGuardar={etiquetaGuardar(activo, Boolean(inicial))}
           puedeGuardar={faltantes.length === 0} faltantes={faltantes}
           onCancelar={onCancelar} onGuardar={guardar} guardando={guardando}
           subiendoFotos={subiendoFotos} error={errorGuardar}>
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
        <ZonaFotos fotos={fotos} onCambio={setFotos} max={3} textoSubir="Subir fotos (hasta 3)" onSubiendoCambio={setSubiendoFotos} />
      </SeccionForm>

      <SeccionVisibilidad activo={activo} onCambio={setActivo} />
    </Marco>
  );
}

/* ───────── Admin: Publicidad y Pueblo ───────── */
