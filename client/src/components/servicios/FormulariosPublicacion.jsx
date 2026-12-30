import { createElement, useEffect, useId, useRef, useState } from 'react';
import { Camera, Crop, Plus, Sparkles, Star, X } from 'lucide-react';
import { limpiarFotosPendientes, subirFotosPendientes } from '../../services/cloudinary';
import { registrarEventoMetrica } from '../../services/metricas';
import { iconoCategoria } from '../../utils/catalogo';
import { guardarTituloConRubro, longitudMaximaTitulo, separarRubroDelTitulo } from '../../utils/textoPublicacion';
import Interruptor from '../common/Interruptor';
import ModalRecorteImagen from '../common/ModalRecorteImagen';
import Spinner from '../common/Spinner';

const entrada = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600';
const OTRA_CATEGORIA = '__otra__';
const clasesEntrada = (error) => `${entrada}${error ? ' border-rose-400 ring-2 ring-rose-500/15' : ''}`;

function limpiarTelefono(valor) {
  return String(valor ?? '').replace(/\D/g, '');
}

function normalizarRedSocial(valor, red) {
  const limpio = String(valor ?? '').trim();
  if (!limpio) return '';
  if (/^https?:\/\//i.test(limpio)) {
    return limpio.replace(/^http:\/\//i, 'https://');
  }
  if (/^(www\.)?(instagram\.com|instagr\.am|facebook\.com|fb\.com|m\.facebook\.com)\//i.test(limpio)) {
    return `https://${limpio}`;
  }
  const usuario = limpio.replace(/^@+/, '').replace(/^\/+|\/+$/g, '');
  if (!usuario) return '';
  return red === 'instagram'
    ? `https://instagram.com/${usuario}`
    : `https://facebook.com/${usuario}`;
}

function enfocarPrimerCampo(ids) {
  const campo = document.getElementById(ids[0]);
  if (!campo) return;
  campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const enfocables = campo.matches('input, textarea, select, button')
    ? campo
    : campo.querySelector('input, textarea, select, button');
  enfocables?.focus({ preventScroll: true });
}

function useAvisoValidacion() {
  const [aviso, setAviso] = useState('');
  const temporizador = useRef(null);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  const avisar = () => {
    setAviso('Completá los campos marcados con *');
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setAviso(''), 2400);
  };

  return [aviso, avisar];
}

function telefonoValido(t) {
  let d = String(t ?? '').replace(/\D/g, '');
  if (d.startsWith('549')) d = d.slice(3);
  else if (d.startsWith('54')) d = d.slice(2);
  d = d.replace(/^0+/, '');
  return d.length === 10;
}

function Marco({
  titulo, subtitulo, paso, onVolver, onSiguiente, onPublicar, textoPublicar, onCancelar,
  guardando, subiendoFotos, error, aviso, bannerInferior, children,
}) {
  const ocupado = guardando || subiendoFotos;
  const textoAccion = subiendoFotos ? 'Subiendo fotos...' : guardando ? 'Guardando...' : textoPublicar;
  const tituloRef = useRef(null);

  useEffect(() => {
    tituloRef.current?.focus({ preventScroll: true });
    tituloRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [paso]);

  return (
    <div role="dialog" aria-modal="true" aria-label={titulo}
         className="fixed inset-0 z-[80] flex flex-col overflow-y-auto overscroll-contain bg-white md:items-center md:justify-center md:bg-slate-950/40 md:p-6">
      <div className="flex min-h-full flex-col md:min-h-0 md:max-h-[90vh] md:w-full md:max-w-3xl md:overflow-y-auto md:rounded-3xl md:border md:border-slate-200 md:bg-white md:shadow-2xl">
        <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-2 py-2 md:max-w-2xl md:px-5">
            <button type="button" onClick={onCancelar} disabled={ocupado} autoFocus
                    className="h-11 justify-self-start rounded-full px-3 text-base font-semibold text-slate-900 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
              Cancelar
            </button>
            <span className="truncate text-sm font-semibold text-slate-600">{titulo}</span>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col space-y-4 p-4 pb-6 md:max-w-2xl md:p-6 md:pb-6">
          <section aria-label="Progreso de publicación" className="space-y-3">
            <div className="flex items-center justify-between text-sm font-bold text-rose-700">
              <span>Paso {paso} de 3</span>
              <span>{Math.round((paso / 3) * 100)}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`Paso ${paso} de 3`}
              aria-valuemin={1}
              aria-valuemax={3}
              aria-valuenow={paso}
              className="h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <div className="h-full rounded-full bg-rose-600 transition-[width]" style={{ width: `${(paso / 3) * 100}%` }} />
            </div>
            <div>
              <h1 ref={tituloRef} tabIndex={-1} className="text-2xl font-extrabold leading-tight text-slate-900 focus:outline-none">
                {titulo}
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{subtitulo}</p>
            </div>
          </section>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
          <fieldset disabled={ocupado} className="flex flex-1 flex-col space-y-4 disabled:opacity-70">
            {children}
          </fieldset>
        </div>
        <footer className="sticky bottom-0 z-20 mt-auto border-t border-slate-200 bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:rounded-b-3xl">
          {bannerInferior && (
            <div className="mx-auto mb-3 w-full max-w-md md:max-w-2xl">
              {bannerInferior}
            </div>
          )}
          <div className="mx-auto flex max-w-md gap-3 md:max-w-2xl">
            <button
              type="button"
              onClick={onVolver}
              disabled={ocupado}
              className="min-h-14 flex-1 rounded-xl border-2 border-slate-300 bg-white px-4 text-base font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Volver
            </button>
            {paso < 3 ? (
              <button
                type="button"
                onClick={onSiguiente}
                disabled={ocupado}
                className="min-h-14 flex-[1.5] rounded-xl bg-rose-600 px-5 text-lg font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:bg-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                Siguiente
              </button>
            ) : (
              <button
                type="button"
                onClick={onPublicar}
                disabled={ocupado}
                className="min-h-14 flex-[1.5] rounded-xl bg-rose-600 px-5 text-lg font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:bg-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <span className="inline-flex items-center justify-center gap-2">
                  {ocupado && <Spinner />}
                  {textoAccion}
                </span>
              </button>
            )}
          </div>
        </footer>
        {aviso && (
          <p role="status" className="fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white shadow-lg">
            {aviso}
          </p>
        )}
      </div>
    </div>
  );
}

function SeccionForm({ numero, titulo, children }) {
  return (
    <section aria-label={titulo} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold tracking-tight text-slate-900">{numero}. {titulo}</h2>
      {children}
    </section>
  );
}

function Campo({ id, etiqueta, obligatorio = false, ayuda, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-900">
        {etiqueta}{obligatorio && <span className="ml-0.5 font-bold text-rose-600">*</span>}
      </label>
      {children}
      {error ? <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-rose-600">{error}</p>
             : ayuda && <p className="mt-1 text-xs text-slate-600">{ayuda}</p>}
    </div>
  );
}

function normalizarCategoria(valor) {
  return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function gruposCategoriasSeguros(grupos) {
  if (!Array.isArray(grupos)) return [];
  return grupos
    .filter((grupo) => grupo && typeof grupo === 'object' && !Array.isArray(grupo))
    .map((grupo) => ({
      ...grupo,
      nombre: typeof grupo.nombre === 'string' ? grupo.nombre : 'Otras categorías',
      categorias: (Array.isArray(grupo.categorias) ? grupo.categorias : [])
        .filter((categoria) => categoria && typeof categoria === 'object' && !Array.isArray(categoria)
          && typeof categoria.slug === 'string' && typeof categoria.nombre === 'string')
        .map((categoria) => ({
          ...categoria,
          Icono: iconoCategoria(categoria.Icono ?? categoria.icono, categoria.nombre),
          claves: Array.isArray(categoria.claves)
            ? categoria.claves.filter((clave) => typeof clave === 'string') : [],
        })),
    }))
    .filter((grupo) => grupo.categorias.length > 0);
}

const categoriasDeGrupos = (grupos) => gruposCategoriasSeguros(grupos).flatMap((grupo) => grupo.categorias);

function SelectorCategoria({ id, grupos, valor, nombrePersonalizado, onCambio, error }) {
  const lista = gruposCategoriasSeguros(grupos);
  const categorias = lista.flatMap((grupo) => grupo.categorias);
  const elegida = categorias.find((categoria) => categoria.slug === valor);
  const [busqueda, setBusqueda] = useState(() => elegida?.nombre ?? nombrePersonalizado ?? '');
  const mostrandoOtra = valor === OTRA_CATEGORIA;
  const limpiarSeleccion = () => {
    setBusqueda('');
    onCambio('', '');
  };

  if (mostrandoOtra) {
    return (
      <div className={`space-y-3 rounded-xl border p-3 ${error ? 'border-rose-400 ring-2 ring-rose-500/15' : 'border-slate-200 bg-white'}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-700">Categoría personalizada</p>
          <button type="button" onClick={limpiarSeleccion}
                  className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-rose-700">
            ✕ Quitar
          </button>
        </div>
        <input id={id} type="text" value={nombrePersonalizado} maxLength={60}
               aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
               onChange={(e) => onCambio(OTRA_CATEGORIA, e.target.value)}
               placeholder="Escribí el nombre exacto de tu rubro"
               className={clasesEntrada(Boolean(error))} />
      </div>
    );
  }

  if (elegida) {
    return (
      <div className={`flex items-center gap-3 rounded-xl border p-3 ${error ? 'border-rose-400 ring-2 ring-rose-500/15' : 'border-slate-200 bg-white'}`}>
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-slate-800">
          {createElement(iconoCategoria(elegida.Icono ?? elegida.icono, elegida.nombre), {
            size: 17, 'aria-hidden': true, className: 'shrink-0 text-rose-600',
          })}
          <input id={id} type="text" readOnly value={elegida.nombre}
                 aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
                 className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-semibold text-slate-800 focus:outline-none" />
        </div>
        <button type="button" onClick={limpiarSeleccion}
                className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-rose-700">
          ✕ Cambiar
        </button>
      </div>
    );
  }

  const termino = normalizarCategoria(busqueda);
  const filtrados = lista.map((grupo) => ({
    ...grupo,
    categorias: (grupo.categorias ?? []).filter((categoria) => (
      !termino || normalizarCategoria(`${categoria.nombre} ${grupo.nombre} ${(categoria.claves ?? []).join(' ')}`).includes(termino)
    )),
  })).filter((grupo) => grupo.categorias.length > 0);
  const sinCoincidencias = Boolean(termino) && filtrados.length === 0;

  const cambiarBusqueda = (texto) => {
    setBusqueda(texto);
    const busca = normalizarCategoria(texto);
    const coincidencias = lista.some((grupo) => (grupo.categorias ?? []).some((categoria) => (
      normalizarCategoria(`${categoria.nombre} ${grupo.nombre} ${(categoria.claves ?? []).join(' ')}`).includes(busca)
    )));
    if (busca && !coincidencias) onCambio(OTRA_CATEGORIA, texto);
    else onCambio('', '');
  };

  return (
    <div className={`space-y-3 rounded-xl border p-3 ${error ? 'border-rose-400 ring-2 ring-rose-500/15' : 'border-slate-200 bg-white'}`}>
      <input id={id} type="search" value={busqueda} onChange={(e) => cambiarBusqueda(e.target.value)}
             aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
             placeholder="Escribí para buscar tu rubro o elegí uno..." className={clasesEntrada(Boolean(error))} />

      <div className="space-y-3">
        {filtrados.map((grupo) => (
          <div key={grupo.nombre}>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{grupo.nombre}</p>
            <div className="flex flex-wrap gap-2">
              {grupo.categorias.map((categoria) => (
                <button key={categoria.slug} type="button"
                        onClick={() => { setBusqueda(categoria.nombre); onCambio(categoria.slug, ''); }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700">
                  {createElement(iconoCategoria(categoria.Icono ?? categoria.icono, categoria.nombre), { size: 16, 'aria-hidden': true })}
                  {categoria.nombre}
                </button>
              ))}
            </div>
          </div>
        ))}
        {sinCoincidencias && (
          <p className="text-xs text-slate-500">No encontramos ese rubro. Podés usarlo como categoría personalizada.</p>
        )}
        <button type="button" aria-pressed={valor === OTRA_CATEGORIA}
                onClick={() => onCambio(OTRA_CATEGORIA, busqueda)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700">
          + Otra categoría
        </button>
      </div>
    </div>
  );
}

function AyudasDescripcion({ frases, onElegir }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2" aria-label="Frases sugeridas">
      {frases.map((frase) => (
        <button key={frase} type="button" onClick={() => onElegir(frase)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700">
          + {frase}
        </button>
      ))}
    </div>
  );
}

function esImagenValida(archivo) {
  if (!archivo) return false;
  if (archivo.type && archivo.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(archivo.name ?? '');
}

function ZonaFotos({
  fotos,
  onCambio,
  max,
  textoSubir,
  subiendo = false,
  bloqueado = false,
  pendientesRef,
  aspectoInicial = '4:3',
  permitirCambiarAspecto = true,
  permitirElegirPortada = false,
}) {
  const inputId = useId();
  const ref = useRef(null);
  const ocupado = subiendo || bloqueado;
  const [errorFoto, setErrorFoto] = useState('');
  const [colaRecorte, setColaRecorte] = useState([]);
  const [reencuadrandoUrl, setReencuadrandoUrl] = useState(null);
  const [archivosOriginales, setArchivosOriginales] = useState(() => new Map());

  const archivoActualRecorte = colaRecorte[0] ?? null;

  const agregar = (e) => {
    const seleccionados = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!seleccionados.length) {
      setReencuadrandoUrl(null);
      return;
    }
    const disponibles = reencuadrandoUrl ? 1 : max - fotos.length;
    const archivos = seleccionados
      .filter(esImagenValida)
      .slice(0, Math.max(0, disponibles));
    if (!archivos.length) {
      setReencuadrandoUrl(null);
      setErrorFoto('El archivo elegido no es una imagen compatible. Probá con JPG, PNG o WebP.');
      return;
    }
    setErrorFoto('');
    setColaRecorte(archivos);
  };

  const avanzarCola = () => {
    setColaRecorte((actual) => actual.slice(1));
    setReencuadrandoUrl(null);
  };

  const confirmarRecorte = (archivoRecortado) => {
    const archivoOriginal = archivoActualRecorte;
    const urlAReemplazar = reencuadrandoUrl;
    avanzarCola();
    setErrorFoto('');

    if (!archivoRecortado) return;

    // Identificador/preview local para mostrar en fotos sin subir todavía
    const previewUrl = URL.createObjectURL(archivoRecortado);

    const siguiente = new Map(archivosOriginales);
    if (urlAReemplazar) {
      const entradaAnterior = siguiente.get(urlAReemplazar);
      const previewAnterior = entradaAnterior?.previewUrl ?? urlAReemplazar;
      if (previewAnterior.startsWith('blob:')) URL.revokeObjectURL(previewAnterior);
      siguiente.delete(urlAReemplazar);
    }
    siguiente.set(previewUrl, {
      archivo: archivoRecortado,
      original: archivoOriginal ?? null,
      previewUrl,
      pendienteSubida: true,
    });
    pendientesRef.current = siguiente;
    setArchivosOriginales(siguiente);

    if (urlAReemplazar) {
      onCambio(fotos.map((u) => (u === urlAReemplazar ? previewUrl : u)));
    } else {
      onCambio([...fotos, previewUrl].slice(0, max));
    }
  };

  const reencuadrarExistente = (url) => {
    const entrada = archivosOriginales.get(url);
    if (!entrada?.archivo) return;
    setReencuadrandoUrl(url);
    setColaRecorte([entrada.archivo]);
  };

  const elegirComoPortada = (indice) => {
    if (indice <= 0 || indice >= fotos.length) return;
    const elegida = fotos[indice];
    const resto = fotos.filter((_, k) => k !== indice);
    onCambio([elegida, ...resto]);
  };

useEffect(() => {
  setArchivosOriginales(new Map(pendientesRef.current));
}, [pendientesRef]);

const quitar = (i) => {
  const urlQuitada = fotos[i];
  if (urlQuitada) {
    const entrada = archivosOriginales.get(urlQuitada);
    const urlBlob = entrada?.previewUrl?.startsWith('blob:')
      ? entrada.previewUrl
      : (urlQuitada.startsWith('blob:') ? urlQuitada : null);
    if (urlBlob) URL.revokeObjectURL(urlBlob);
    const siguiente = new Map(archivosOriginales);
    siguiente.delete(urlQuitada);
    pendientesRef.current = siguiente;
    setArchivosOriginales(siguiente);
  }
  onCambio(fotos.filter((_, k) => k !== i));
};

  const activarConTeclado = (e, urlReemplazo = null) => {
    if (ocupado) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setReencuadrandoUrl(urlReemplazo);
      ref.current?.click();
    }
  };

  return (
    <div className="relative space-y-3">
      <input
        id={inputId}
        ref={ref}
        type="file"
        accept="image/*"
        multiple={max > 1}
        disabled={ocupado}
        onChange={agregar}
        className="sr-only"
      />

      {fotos.length > 0 && (
        <ul className={`grid gap-2.5 ${max === 1 ? 'grid-cols-1' : permitirElegirPortada ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3'}`}>
          {fotos.map((src, i) => {
            const puedeReencuadrar = archivosOriginales.has(src);
            const esPortada = permitirElegirPortada && i === 0;
            return (
              <li
                key={`${src}-${i}`}
                className={`group relative overflow-hidden rounded-xl border bg-white ${
                  esPortada ? 'border-rose-500 ring-2 ring-rose-600/20' : 'border-slate-200'
                }`}
              >
                <img
                  src={src}
                  alt={esPortada ? 'Portada elegida' : `Foto ${i + 1} elegida`}
                  className={`w-full object-cover ${max === 1 ? 'aspect-[16/9] max-h-52' : 'aspect-square'}`}
                />
                {esPortada && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                    <Star size={11} aria-hidden className="fill-white" /> Portada
                  </span>
                )}
                <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                  {puedeReencuadrar && max > 1 && (
                    <button
                      type="button"
                      onClick={() => reencuadrarExistente(src)}
                      aria-label={`Reencuadrar foto ${i + 1}`}
                      title="Reencuadrar"
                      className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-800 shadow hover:text-rose-600"
                    >
                      <Crop size={15} aria-hidden />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => quitar(i)}
                    aria-label={`Quitar foto ${i + 1}`}
                    title="Quitar"
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-900 shadow hover:text-rose-600"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </div>

                {permitirElegirPortada && i > 0 && (
                  <button
                    type="button"
                    onClick={() => elegirComoPortada(i)}
                    className="w-full border-t border-slate-100 bg-slate-50/90 py-1.5 text-center text-[11px] font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    Usar de portada
                  </button>
                )}

                {max === 1 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 p-2.5">
                    {puedeReencuadrar && (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => reencuadrarExistente(src)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Crop size={14} aria-hidden /> Reencuadrar portada
                      </button>
                    )}
                    <label
                      htmlFor={ocupado ? undefined : inputId}
                      role="button"
                      tabIndex={ocupado ? -1 : 0}
                      onClick={() => !ocupado && setReencuadrandoUrl(src)}
                      onKeyDown={(e) => activarConTeclado(e, src)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 ${
                        ocupado ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      <Camera size={14} aria-hidden /> Cambiar imagen
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {errorFoto && <p role="alert" className="text-sm font-semibold text-red-700">{errorFoto}</p>}

      {fotos.length === 0 ? (
        <label
          htmlFor={ocupado ? undefined : inputId}
          role="button"
          tabIndex={ocupado ? -1 : 0}
          onClick={() => !ocupado && setReencuadrandoUrl(null)}
          onKeyDown={(e) => activarConTeclado(e, null)}
          className={`flex w-full cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-6 text-center text-slate-800 transition hover:border-rose-300 hover:bg-rose-50/40 active:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
            ocupado ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <Camera size={30} aria-hidden className="text-slate-600" />
          <span className="text-sm font-semibold">{subiendo ? 'Subiendo foto...' : textoSubir}</span>
          <span className="text-xs text-slate-500">
            {permitirElegirPortada
              ? 'La primera será tu portada · Podés reencuadrar y elegir cuál destacar'
              : max > 1
                ? `Hasta ${max} fotos · Podés reencuadrar antes de subir`
                : 'Podés ajustar el encuadre antes de subir'}
          </span>
        </label>
      ) : fotos.length < max && (
        <label
          htmlFor={ocupado ? undefined : inputId}
          role="button"
          tabIndex={ocupado ? -1 : 0}
          onClick={() => !ocupado && setReencuadrandoUrl(null)}
          onKeyDown={(e) => activarConTeclado(e, null)}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50/50 hover:text-rose-700 ${
            ocupado ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <Camera size={17} aria-hidden />
          {subiendo ? 'Subiendo fotos...' : `Agregar más fotos (${fotos.length} de ${max})`}
        </label>
      )}

      {archivoActualRecorte && (
        <ModalRecorteImagen
          key={`${archivoActualRecorte.name}-${archivoActualRecorte.lastModified}-${archivoActualRecorte.size}`}
          archivo={archivoActualRecorte}
          aspectoInicial={aspectoInicial}
          permitirCambiarAspecto={permitirCambiarAspecto}
          onConfirmar={confirmarRecorte}
          onCancelar={avanzarCola}
        />
      )}
    </div>
  );
}

const etiquetaGuardar = (activo, edicion) => (!activo ? 'Guardar pausado' : edicion ? 'Guardar' : 'Publicar');

function SeccionVisibilidad({ activo, onCambio }) {
  return (
    <section aria-label="Visibilidad" className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="min-w-0">
        <p className="font-bold text-slate-900">Visible para los vecinos</p>
        <p className="mt-0.5 text-sm text-slate-600">
          {activo ? 'Tu publicación se mostrará en Red Trejo.' : 'Quedará guardada, pero no se verá.'}
        </p>
      </div>
      <Interruptor activo={activo} onCambio={onCambio} etiqueta="Visible para los vecinos" />
    </section>
  );
}

const DIAS = [['lun', 'Lun'], ['mar', 'Mar'], ['mie', 'Mié'], ['jue', 'Jue'], ['vie', 'Vie'], ['sab', 'Sáb'], ['dom', 'Dom']];
const hora = (h) => (h ? `${Number(h.split(':')[0])}:${h.split(':')[1] ?? '00'}` : '');

function armarHorarios({ dias, mananaDesde, mananaHasta, tardeDesde, tardeHasta, abierto24 }) {
  const idx = DIAS.map(([k], i) => (dias.includes(k) ? i : -1)).filter((i) => i >= 0);
  const tramos = [];
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j += 1;
    tramos.push(j - i >= 2 ? `${DIAS[idx[i]][1]} a ${DIAS[idx[j]][1]}` : idx.slice(i, j + 1).map((n) => DIAS[n][1]).join(', '));
    i = j + 1;
  }
  if (abierto24) {
    return [tramos.join(', '), 'Abierto 24hs'].filter(Boolean).join(' · ');
  }
  const rangoManana = mananaDesde && mananaHasta ? `${hora(mananaDesde)} a ${hora(mananaHasta)}` : '';
  const rangoTarde = tardeDesde && tardeHasta ? `${hora(tardeDesde)} a ${hora(tardeHasta)}` : '';
  const textoHoras = rangoManana && rangoTarde
    ? `Mañana ${rangoManana} · Tarde ${rangoTarde}`
    : rangoManana || rangoTarde;

  return [tramos.join(', '), textoHoras]
    .filter(Boolean)
    .join(' · ');
}

export function FormularioServicio({
  grupos, inicial, usuario, planes, onVerPlanes, onCancelar, onVolverTipo, onGuardar,
}) {
  const disp = inicial?.disponibilidad ?? {};
  const categoriasPredefinidas = categoriasDeGrupos(grupos);
  const categoriaInicial = inicial?.categoriaSlug ?? '';
  const categoriaInicialPredefinida = categoriasPredefinidas.some((item) => item.slug === categoriaInicial);
  const nombreInicial = separarRubroDelTitulo(inicial?.nombre);
  const esCategoriaGeneralServicio = ['otros', 'varios', 'otros-servicios'].includes(categoriaInicial);
  const rubroInicial = nombreInicial.rubro
    || (categoriaInicial && !categoriaInicialPredefinida && !esCategoriaGeneralServicio ? inicial?.categoria ?? '' : '');
  const categoriaFormularioInicial = rubroInicial
    ? OTRA_CATEGORIA
    : categoriaInicialPredefinida ? categoriaInicial : '';

  const abierto24Inicial = Boolean(inicial?.urgencias24);
  const fotosIniciales = Array.isArray(inicial?.fotos) ? inicial.fotos.filter(Boolean) : [];
  const [nombre, setNombre] = useState(nombreInicial.titulo);
  const [categoria, setCategoria] = useState(categoriaFormularioInicial);
  const [categoriaNombre, setCategoriaNombre] = useState(rubroInicial);
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [telefono, setTelefono] = useState(inicial?.telefono ?? '');
  const [direccion, setDireccion] = useState(inicial?.direccion ?? '');
  const [instagram, setInstagram] = useState(disp.instagram ?? '');
  const [facebook, setFacebook] = useState(disp.facebook ?? '');
  const [dias, setDias] = useState(Array.isArray(disp.dias) ? disp.dias : []);
  const [mananaDesde, setMananaDesde] = useState(abierto24Inicial ? '' : (disp.mananaDesde ?? disp.desde ?? ''));
  const [mananaHasta, setMananaHasta] = useState(abierto24Inicial ? '' : (disp.mananaHasta ?? disp.hasta ?? ''));
  const [tardeDesde, setTardeDesde] = useState(abierto24Inicial ? '' : (disp.tardeDesde ?? ''));
  const [tardeHasta, setTardeHasta] = useState(abierto24Inicial ? '' : (disp.tardeHasta ?? ''));
  const [conTurnoTarde, setConTurnoTarde] = useState(!abierto24Inicial && Boolean(disp.tardeDesde || disp.tardeHasta));
  const [abierto24, setAbierto24] = useState(abierto24Inicial);
  const [fotos, setFotos] = useState(fotosIniciales.slice(0, 6));
  const fotosPendientesRef = useRef(new Map());
  useEffect(() => () => limpiarFotosPendientes(fotosPendientesRef), []);
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFotos, setSubiendoFotos] = useState(false);
  const [paso, setPaso] = useState(1);
  const [errorGuardar, setErrorGuardar] = useState('');
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [intentoContacto, setIntentoContacto] = useState(false);
  const [aviso, avisar] = useAvisoValidacion();

  const telOk = telefonoValido(telefono);
  const categoriaOk = Boolean(categoria) && (categoria !== OTRA_CATEGORIA || Boolean(categoriaNombre.trim()));
  const maxNombre = longitudMaximaTitulo(categoria === OTRA_CATEGORIA ? categoriaNombre : '', 60);
  const errorNombre = intentoGuardar && !nombre.trim()
    ? 'Completá el nombre.'
    : intentoGuardar && nombre.length > maxNombre
      ? 'Acortá el nombre para que entre junto al rubro personalizado.'
      : '';
  const errorCategoria = intentoGuardar && !categoriaOk ? 'Elegí una categoría o escribí el nombre del rubro.' : '';
  const errorTelefono = intentoContacto && !telOk
    ? 'Ingresá un teléfono válido con código de área y número.'
    : '';
  const estaDestacado = inicial?.verificado === true || inicial?.destacado === true || inicial?.plan === 'premium';
  const maxDescripcion = estaDestacado ? 500 : 150;
  const puedeSubirTrabajos = estaDestacado || Boolean(usuario?.esAdmin);
  const whatsappPlanes = String(planes?.whatsappVentas ?? '').replace(/\D/g, '');
  const bannerPlan = estaDestacado ? (
    <section aria-label="Estado de tu Plan Profesional" className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-blue-600 shadow-sm">
        <Sparkles size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-slate-900">Plan Profesional activo</h2>
        <p className="text-xs text-slate-600">
          {inicial?.premiumHasta
            ? `Vence el ${new Date(`${String(inicial.premiumHasta).slice(0, 10)}T12:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}`
            : 'Consultá por tu plan destacado.'}
        </p>
      </div>
      {whatsappPlanes.length >= 8 ? (
        <a
          href={`https://wa.me/${whatsappPlanes}?text=${encodeURIComponent(`Hola! Quiero renovar el Plan Profesional de "${inicial?.nombre || nombre}" (ID #${inicial?.id}) en Red Trejo.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => registrarEventoMetrica({
            tipo: 'whatsapp_click',
            destinoId: inicial?.id ?? 'plan_profesional',
            origen: 'formulario_renovacion',
          })}
          className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
        >
          Consultar
        </a>
      ) : onVerPlanes ? (
        <button type="button" onClick={onVerPlanes}
                className="shrink-0 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-800">
          Consultar
        </button>
      ) : null}
    </section>
  ) : onVerPlanes ? (
    <section aria-label="Destacar perfil" className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-amber-600 shadow-sm">
        <Star size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-slate-900">Destacá tu perfil</h2>
        <p className="text-xs text-slate-600">Aparecé primero y sumá más fotos.</p>
      </div>
      <button type="button" onClick={onVerPlanes}
              className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100">
        Ver planes
      </button>
    </section>
  ) : null;

  const faltantesPrincipales = [
    (!nombre.trim() || nombre.length > maxNombre) && 'srv-nombre',
    !categoriaOk && 'srv-categoria',
  ].filter(Boolean);
  const faltantes = [
    ...faltantesPrincipales,
    !telOk && 'srv-telefono',
  ].filter(Boolean);

  const alternarDia = (k) => setDias((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d, k]));
  const cambiarCategoria = (slug, nombrePersonalizado) => {
    setCategoria(slug);
    setCategoriaNombre(nombrePersonalizado);
  };
  const agregarFrase = (frase) => setDescripcion((actual) => (
  `${actual.trim()}${actual.trim() ? ' ' : ''}${frase}`.slice(0, maxDescripcion)
));

  const alternarAbierto24 = (activo24) => {
    setAbierto24(activo24);
    if (activo24) {
      setMananaDesde('');
      setMananaHasta('');
      setTardeDesde('');
      setTardeHasta('');
      setConTurnoTarde(false);
    }
  };

  const activarTurnoTarde = () => {
    if (abierto24) return;
    setConTurnoTarde(true);
  };
  const quitarTurnoTarde = () => {
    setConTurnoTarde(false);
    setTardeDesde('');
    setTardeHasta('');
  };

  const siguiente = () => {
    if (paso === 1) {
      setIntentoGuardar(true);
      if (faltantesPrincipales.length) {
        enfocarPrimerCampo(faltantesPrincipales);
        return;
      }
    }
    setPaso((actual) => Math.min(3, actual + 1));
  };

  const volverPaso = () => {
    if (paso === 1) {
      if (onVolverTipo) onVolverTipo();
      else onCancelar();
      return;
    }
    setPaso((actual) => Math.max(1, actual - 1));
  };

  const guardar = async () => {
    if (guardando || subiendoFotos) return;
    setIntentoGuardar(true);
    setIntentoContacto(true);
    if (faltantes.length) {
      avisar();
      enfocarPrimerCampo(faltantes);
      return;
    }
    const mDesde = abierto24 ? '' : mananaDesde;
    const mHasta = abierto24 ? '' : mananaHasta;
    const tDesde = !abierto24 && conTurnoTarde ? tardeDesde : '';
    const tHasta = !abierto24 && conTurnoTarde ? tardeHasta : '';
    const hayDisponibilidad = dias.length > 0 || abierto24 || (mDesde && mHasta) || (tDesde && tHasta);
    const fotosFinales = (puedeSubirTrabajos ? fotos : fotos.slice(0, 1)).filter(Boolean);
    const instagramLimpio = normalizarRedSocial(instagram, 'instagram');
    const facebookLimpio = normalizarRedSocial(facebook, 'facebook');

    setGuardando(true);
    setErrorGuardar('');
    try {
      const pendientes = fotosPendientesRef.current;
      const haySubidasPendientes = fotosFinales.some((foto) => {
        const entrada = pendientes.get(foto);
        return entrada?.pendienteSubida && !entrada.urlSubida;
      });
      setSubiendoFotos(haySubidasPendientes);
      const fotosConUrl = await subirFotosPendientes(fotosFinales, pendientes);
      await onGuardar({
        nombre: guardarTituloConRubro(nombre, categoria === OTRA_CATEGORIA ? categoriaNombre : ''),
        categoriaSlug: categoria === OTRA_CATEGORIA ? 'personalizada' : categoria,
        categoriaNombre: categoria === OTRA_CATEGORIA ? categoriaNombre.trim() : null,
        descripcion: descripcion.trim(),
        telefono: limpiarTelefono(telefono),
        direccion: direccion.trim(),
        horarios: hayDisponibilidad
          ? armarHorarios({
              dias,
              mananaDesde: mDesde,
              mananaHasta: mHasta,
              tardeDesde: tDesde,
              tardeHasta: tHasta,
              abierto24,
            })
          : (inicial?.horarios ?? ''),
        disponibilidad: {
          dias,
          desde: mDesde,
          hasta: mHasta,
          mananaDesde: mDesde,
          mananaHasta: mHasta,
          tardeDesde: tDesde,
          tardeHasta: tHasta,
          urgencias24: abierto24,
          instagram: instagramLimpio,
          facebook: facebookLimpio,
        },
        urgencias24: abierto24,
        foto: fotosConUrl[0] ?? '',
        fotos: fotosConUrl,
        interesPremium: Boolean(inicial?.interesPremium),
        activo,
      });
      limpiarFotosPendientes(pendientes);
      setFotos(fotosConUrl);
    } catch (error) {
      setErrorGuardar(error?.message || 'No se pudo guardar el servicio. Tus datos siguen en el formulario; probá de nuevo.');
    } finally {
      setSubiendoFotos(false);
      setGuardando(false);
    }
  };

  return (
    <Marco
           titulo={paso === 1 ? 'Datos principales' : paso === 2 ? 'Descripción y fotos' : 'Contacto'}
           subtitulo={paso === 1 ? 'Contanos qué ofrecés.' : paso === 2 ? 'Mostrá tu trabajo con tus palabras y algunas fotos.' : 'Dejá un teléfono para que puedan contactarte.'}
           paso={paso} onVolver={volverPaso} onSiguiente={siguiente} onPublicar={guardar}
           textoPublicar={etiquetaGuardar(activo, Boolean(inicial))}
           bannerInferior={bannerPlan}
           onCancelar={onCancelar} guardando={guardando}
           subiendoFotos={subiendoFotos} error={errorGuardar} aviso={aviso}>
      {paso === 1 && <SeccionForm numero={1} titulo="Lo que ofrecés">
        <Campo id="srv-nombre" etiqueta="Nombre del profesional o negocio" obligatorio error={errorNombre}>
          <input id="srv-nombre" type="text" value={nombre} maxLength={maxNombre} onChange={(e) => setNombre(e.target.value)}
                 aria-invalid={Boolean(errorNombre)} aria-describedby={errorNombre ? 'srv-nombre-error' : undefined}
                 placeholder="Ej. Gómez Instalaciones" className={clasesEntrada(Boolean(errorNombre))} />
        </Campo>
        <Campo id="srv-categoria" etiqueta="Categoría" obligatorio error={errorCategoria}>
          <SelectorCategoria id="srv-categoria" grupos={grupos} valor={categoria}
                             nombrePersonalizado={categoriaNombre} onCambio={cambiarCategoria} error={errorCategoria} />
        </Campo>
      </SeccionForm>}

      {paso === 2 && <SeccionForm numero={2} titulo="Descripción y fotos">
        <Campo id="srv-descripcion" etiqueta={estaDestacado ? 'Descripción detallada' : 'Breve descripción'}>
          <textarea
            id="srv-descripcion"
            rows={estaDestacado ? 5 : 3}
            value={descripcion}
            maxLength={maxDescripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Qué hacés y en qué zonas trabajás"
            className={`${entrada} resize-none`}
          />
          <p className="mt-1 text-right text-xs text-slate-600">
            {descripcion.length}/{maxDescripcion}
          </p>
          <AyudasDescripcion
            frases={['Atiendo a domicilio', 'Presupuesto sin cargo', 'Trabajo con garantía', 'Experiencia comprobable']}
            onElegir={agregarFrase}
          />
        </Campo>
        <div className="space-y-2.5">
          {puedeSubirTrabajos ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm leading-relaxed text-slate-600">
                Subí hasta 6 fotos de tu trabajo. La primera será la imagen principal.
              </p>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
                <Sparkles size={12} aria-hidden /> Premium
              </span>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-slate-600">
              Elegí una foto para que los vecinos reconozcan tu trabajo.
            </p>
          )}
          <ZonaFotos
            fotos={puedeSubirTrabajos ? fotos : fotos.slice(0, 1)}
            onCambio={setFotos}
            max={puedeSubirTrabajos ? 6 : 1}
            subiendo={subiendoFotos}
            bloqueado={guardando}
            pendientesRef={fotosPendientesRef}
            aspectoInicial="16:9"
            permitirElegirPortada={puedeSubirTrabajos}
            textoSubir={puedeSubirTrabajos ? 'Subir fotos (hasta 6)' : 'Subir foto'}
          />
        </div>
      </SeccionForm>}

      {paso === 3 && <>
      <SeccionForm numero={3} titulo="Tu contacto">
        <Campo id="srv-telefono" etiqueta="Teléfono" obligatorio
               ayuda={!errorTelefono ? 'Incluí el código de área y el número.' : ''}
               error={errorTelefono}>
          <input id="srv-telefono" type="tel" inputMode="tel" value={telefono} maxLength={20}
                 aria-invalid={Boolean(errorTelefono)} aria-describedby={errorTelefono ? 'srv-telefono-error' : undefined}
                 onChange={(e) => setTelefono(e.target.value)}
                 placeholder="Ej. 3525 412233" className={clasesEntrada(Boolean(errorTelefono))} />
        </Campo>
      </SeccionForm>

      <details className="rounded-2xl border border-slate-200 bg-white p-4">
        <summary className="cursor-pointer text-base font-bold text-slate-900">Más datos (opcional)</summary>
        <div className="mt-4 space-y-4">
      <SeccionForm numero={4} titulo="Ubicación y redes">
        <Campo id="srv-direccion" etiqueta="Ubicación o barrio (opcional)">
          <input id="srv-direccion" type="text" value={direccion} maxLength={120}
                 onChange={(e) => setDireccion(e.target.value)}
                 placeholder="Ej: Barrio Centro, Av. San Martín..."
                 className={entrada} />
        </Campo>
        <Campo id="srv-instagram" etiqueta="Instagram (opcional)">
          <input id="srv-instagram" type="text" value={instagram} maxLength={200}
                 onChange={(e) => setInstagram(e.target.value)}
                 placeholder="Ej: @tuusuario o instagram.com/tuusuario"
                 className={entrada} />
        </Campo>
        <Campo id="srv-facebook" etiqueta="Facebook (opcional)">
          <input id="srv-facebook" type="text" value={facebook} maxLength={200}
                 onChange={(e) => setFacebook(e.target.value)}
                 placeholder="Ej: facebook.com/tupagina"
                 className={entrada} />
        </Campo>
      </SeccionForm>

      <SeccionForm numero={5} titulo="Horarios y disponibilidad">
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

        <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 font-semibold transition ${
          abierto24
            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900'
            : 'border-gray-300 bg-white text-slate-900'
        }`}>
          <input
            type="checkbox"
            checked={abierto24}
            onChange={(e) => alternarAbierto24(e.target.checked)}
            className="h-5 w-5 accent-emerald-600"
          />
          Abierto 24hs
        </label>

        <div className={`space-y-3 rounded-xl border border-slate-200/80 bg-white p-3 transition ${abierto24 ? 'opacity-50' : ''}`}>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {conTurnoTarde ? 'Turno mañana' : 'Horario de atención'}
          </p>
          {abierto24 && (
            <p className="text-xs font-medium text-emerald-700">
              Con «Abierto 24hs» activado no hace falta cargar horarios.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Campo id="srv-desde" etiqueta="Desde">
              <input id="srv-desde" type="time" value={mananaDesde} disabled={abierto24} onChange={(e) => setMananaDesde(e.target.value)} className={entrada} />
            </Campo>
            <Campo id="srv-hasta" etiqueta="Hasta">
              <input id="srv-hasta" type="time" value={mananaHasta} disabled={abierto24} onChange={(e) => setMananaHasta(e.target.value)} className={entrada} />
            </Campo>
          </div>

          {!conTurnoTarde ? (
            <button
              type="button"
              disabled={abierto24}
              onClick={activarTurnoTarde}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-700 disabled:pointer-events-none"
            >
              <Plus size={14} aria-hidden /> Agregar turno tarde (horario cortado)
            </button>
          ) : (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Turno tarde</p>
                <button
                  type="button"
                  disabled={abierto24}
                  onClick={quitarTurnoTarde}
                  className="text-xs font-semibold text-slate-500 transition hover:text-rose-600"
                >
                  ✕ Quitar turno tarde
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Campo id="srv-tarde-desde" etiqueta="Desde">
                  <input id="srv-tarde-desde" type="time" value={tardeDesde} disabled={abierto24} onChange={(e) => setTardeDesde(e.target.value)} className={entrada} />
                </Campo>
                <Campo id="srv-tarde-hasta" etiqueta="Hasta">
                  <input id="srv-tarde-hasta" type="time" value={tardeHasta} disabled={abierto24} onChange={(e) => setTardeHasta(e.target.value)} className={entrada} />
                </Campo>
              </div>
            </div>
          )}
        </div>

        {inicial?.horarios && dias.length === 0 && !abierto24 && !(mananaDesde && mananaHasta) && !(tardeDesde && tardeHasta) && (
          <p className="text-xs text-slate-600">
            Horario actual: {String(inicial.horarios).replace(/Urgencias 24hs/gi, 'Abierto 24hs')}. Se mantiene si no elegís días ni horas.
          </p>
        )}
      </SeccionForm>
        </div>
      </details>

      <div className="mt-auto space-y-3">
        <SeccionVisibilidad activo={activo} onCambio={setActivo} />
      </div>
      </>}
    </Marco>
  );
}

export function FormularioProducto({ grupos, inicial, onCancelar, onVolverTipo, onGuardar }) {
  const fotosIniciales = Array.isArray(inicial?.fotos) && inicial.fotos.length
    ? inicial.fotos : [inicial?.imagen].filter(Boolean);
  const categoriasPredefinidas = categoriasDeGrupos(grupos);
  const categoriaInicial = inicial?.categoriaSlug ?? '';
  const categoriaInicialPredefinida = categoriasPredefinidas.some((item) => item.slug === categoriaInicial);
  const tituloInicial = separarRubroDelTitulo(inicial?.titulo);
  const rubroInicial = tituloInicial.rubro
    || (categoriaInicial && !categoriaInicialPredefinida ? inicial?.categoria ?? '' : '');
  const categoriaFormularioInicial = rubroInicial
    ? OTRA_CATEGORIA
    : categoriaInicialPredefinida ? categoriaInicial : '';
  const variantesIniciales = Array.isArray(inicial?.variantes)
    ? inicial.variantes.map((v) => ({
        etiqueta: v?.etiqueta ?? '',
        precio: v?.precio != null ? String(v.precio) : '',
      }))
    : [];

  const [titulo, setTitulo] = useState(tituloInicial.titulo);
  const [precio, setPrecio] = useState(inicial?.precio != null ? String(inicial.precio) : '');
  const [estado, setEstado] = useState(inicial?.estado ?? '');
  const [categoria, setCategoria] = useState(categoriaFormularioInicial);
  const [categoriaNombre, setCategoriaNombre] = useState(rubroInicial);
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [telefono, setTelefono] = useState(inicial?.whatsapp ?? '');
  const [barrio, setBarrio] = useState(inicial?.barrio ?? '');
  const [fotos, setFotos] = useState(fotosIniciales.slice(0, 3));
  const fotosPendientesRef = useRef(new Map());
  useEffect(() => () => limpiarFotosPendientes(fotosPendientesRef), []);
  const [variantes, setVariantes] = useState(variantesIniciales);
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFotos, setSubiendoFotos] = useState(false);
  const [paso, setPaso] = useState(1);
  const [errorGuardar, setErrorGuardar] = useState('');
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [intentoContacto, setIntentoContacto] = useState(false);
  const [aviso, avisar] = useAvisoValidacion();

  const categoriaOk = Boolean(categoria) && (categoria !== OTRA_CATEGORIA || Boolean(categoriaNombre.trim()));
  const maxTitulo = longitudMaximaTitulo(categoria === OTRA_CATEGORIA ? categoriaNombre : '', 70);
  const errorTelefono = intentoContacto && !telefonoValido(telefono)
    ? 'Ingresá un teléfono válido para que puedan contactarte.'
    : '';
  const errores = {
    titulo: intentoGuardar && !titulo.trim()
      ? 'Completá el título del producto.'
      : intentoGuardar && titulo.length > maxTitulo
        ? 'Acortá el título para que entre junto al rubro personalizado.'
        : '',
    precio: intentoGuardar && precio === '' ? 'Ingresá un precio; si es gratis, indicá 0.' : '',
    estado: intentoGuardar && !estado ? 'Elegí si el producto es nuevo o usado.' : '',
    categoria: intentoGuardar && !categoriaOk ? 'Elegí una categoría o escribí el nombre del rubro.' : '',
    telefono: errorTelefono,
  };
  const faltantesPrincipales = [
    (!titulo.trim() || titulo.length > maxTitulo) && 'prd-titulo',
    precio === '' && 'prd-precio',
    !estado && 'prd-estado',
    !categoriaOk && 'prd-categoria',
  ].filter(Boolean);
  const faltantesContacto = !telefonoValido(telefono) ? ['prd-telefono'] : [];

  const cambiarCategoria = (slug, nombrePersonalizado) => {
    setCategoria(slug);
    setCategoriaNombre(nombrePersonalizado);
  };
  const agregarFrase = (frase) => setDescripcion((actual) => (
    `${actual.trim()}${actual.trim() ? ' ' : ''}${frase}`.slice(0, 400)
  ));

  const agregarVariante = () => {
    if (variantes.length >= 20) return;
    setVariantes((actual) => [...actual, { etiqueta: '', precio: '' }]);
  };
  const actualizarVariante = (indice, campo, valor) => {
    setVariantes((actual) => actual.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)));
  };
  const quitarVariante = (indice) => {
    setVariantes((actual) => actual.filter((_, i) => i !== indice));
  };

  const siguiente = () => {
    if (paso === 1) {
      setIntentoGuardar(true);
      if (faltantesPrincipales.length) {
        enfocarPrimerCampo(faltantesPrincipales);
        return;
      }
    }
    setPaso((actual) => Math.min(3, actual + 1));
  };

  const volverPaso = () => {
    if (paso === 1) {
      if (onVolverTipo) onVolverTipo();
      else onCancelar();
      return;
    }
    setPaso((actual) => Math.max(1, actual - 1));
  };

  const guardar = async () => {
    if (guardando || subiendoFotos) return;
    setIntentoGuardar(true);
    setIntentoContacto(true);
    if (faltantesPrincipales.length) {
      setPaso(1);
      avisar();
      return;
    }
    if (faltantesContacto.length) {
      avisar();
      enfocarPrimerCampo(faltantesContacto);
      return;
    }
    const variantesLimpias = variantes
      .map((v) => ({
        etiqueta: String(v.etiqueta ?? '').trim(),
        precio: v.precio !== '' && v.precio != null ? Number(v.precio) : null,
      }))
      .filter((v) => v.etiqueta.length > 0)
      .slice(0, 20);

    setGuardando(true);
    setErrorGuardar('');
    try {
      const pendientes = fotosPendientesRef.current;
      const haySubidasPendientes = fotos.some((foto) => {
        const entrada = pendientes.get(foto);
        return entrada?.pendienteSubida && !entrada.urlSubida;
      });
      setSubiendoFotos(haySubidasPendientes);
      const fotosConUrl = await subirFotosPendientes(fotos, pendientes);
      await onGuardar({
        titulo: guardarTituloConRubro(titulo, categoria === OTRA_CATEGORIA ? categoriaNombre : ''),
        precio: Number(precio),
        estado,
        categoriaSlug: categoria === OTRA_CATEGORIA ? 'personalizada' : categoria,
        categoriaNombre: categoria === OTRA_CATEGORIA ? categoriaNombre.trim() : null,
        descripcion: descripcion.trim(),
        telefono: limpiarTelefono(telefono),
        barrio: barrio.trim(),
        fotos: fotosConUrl,
        variantes: variantesLimpias,
        activo,
      });
      limpiarFotosPendientes(pendientes);
      setFotos(fotosConUrl);
    } catch (error) {
      setErrorGuardar(error?.message || 'No se pudo guardar el producto. Tus datos siguen en el formulario; probá de nuevo.');
    } finally {
      setSubiendoFotos(false);
      setGuardando(false);
    }
  };

  return (
    <Marco
           titulo={paso === 1 ? 'Datos principales' : paso === 2 ? 'Descripción y fotos' : 'Contacto'}
           subtitulo={paso === 1 ? 'Contanos qué producto querés publicar.' : paso === 2 ? 'Agregá algunos detalles y fotos.' : 'Dejá un teléfono para que puedan contactarte.'}
           paso={paso} onVolver={volverPaso} onSiguiente={siguiente} onPublicar={guardar}
           textoPublicar={etiquetaGuardar(activo, Boolean(inicial))}
           onCancelar={onCancelar} guardando={guardando}
           subiendoFotos={subiendoFotos} error={errorGuardar} aviso={aviso}>
      {paso === 1 && <SeccionForm numero={1} titulo="Lo que vendés">
        <Campo id="prd-titulo" etiqueta="Título del producto" obligatorio error={errores.titulo}>
          <input id="prd-titulo" type="text" value={titulo} maxLength={maxTitulo} onChange={(e) => setTitulo(e.target.value)}
                 aria-invalid={Boolean(errores.titulo)} aria-describedby={errores.titulo ? 'prd-titulo-error' : undefined}
                 placeholder="Ej: Bicicleta de montaña 29" className={clasesEntrada(Boolean(errores.titulo))} />
        </Campo>
        <Campo id="prd-precio" etiqueta="Precio ($)" obligatorio
               ayuda={!errores.precio ? 'Solo números. Poné 0 si lo regalás.' : ''} error={errores.precio}>
          <div className="relative">
            <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-semibold text-slate-600">$</span>
            <input id="prd-precio" type="text" inputMode="numeric" value={precio} maxLength={10}
                   onChange={(e) => setPrecio(e.target.value.replace(/\D/g, ''))} placeholder="280000"
                   aria-invalid={Boolean(errores.precio)} aria-describedby={errores.precio ? 'prd-precio-error' : undefined}
                   className={`${clasesEntrada(Boolean(errores.precio))} pl-8`} />
          </div>
        </Campo>

        <Campo id="prd-categoria" etiqueta="Categoría" obligatorio error={errores.categoria}>
          <SelectorCategoria id="prd-categoria" grupos={grupos} valor={categoria}
                             nombrePersonalizado={categoriaNombre} onCambio={cambiarCategoria} error={errores.categoria} />
        </Campo>

        <details className="rounded-xl border border-slate-200 px-3 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">
            Opciones o variantes <span className="font-normal text-slate-500">(opcional)</span>
          </summary>
          <div className="mt-3">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Presentaciones</span>
            {variantes.length < 20 && (
              <button
                type="button"
                onClick={agregarVariante}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
              >
                + Agregar opción
              </button>
            )}
          </div>

          {variantes.length === 0 ? (
            <p className="text-xs text-slate-600">
              Sumalas si tenés distintos colores, modelos o tamaños (con el mismo precio o distinto).
            </p>
          ) : (
            <div className="space-y-2">
              {variantes.map((v, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={v.etiqueta}
                    maxLength={100}
                    onChange={(e) => actualizarVariante(idx, 'etiqueta', e.target.value)}
                    placeholder="Ej: Negra / Flúo, Grande..."
                    aria-label={`Nombre de opción ${idx + 1}`}
                    className={`${entrada} min-w-0 flex-1 py-2.5 text-sm`}
                  />
                  <div className="relative w-28 shrink-0 sm:w-32">
                    <span aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">$</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={v.precio}
                      maxLength={10}
                      onChange={(e) => actualizarVariante(idx, 'precio', e.target.value.replace(/\D/g, ''))}
                      placeholder="Igual"
                      aria-label={`Precio opcional de opción ${idx + 1}`}
                      className={`${entrada} py-2.5 pl-6 pr-2 text-sm`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => quitarVariante(idx)}
                    aria-label={`Quitar opción ${idx + 1}`}
                    title="Quitar"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </div>
              ))}
              <p className="text-[11px] text-slate-500">
                Si dejás el precio vacío (&quot;Igual&quot;), toma el precio principal de arriba.
              </p>
            </div>
          )}
          </div>
        </details>

        <div>
          <p id="prd-estado-label" className="mb-1 text-sm font-semibold text-slate-900">
            Estado<span className="ml-0.5 font-bold text-rose-600">*</span>
          </p>
          <div id="prd-estado" role="radiogroup" aria-labelledby="prd-estado-label"
               aria-invalid={Boolean(errores.estado)} className={`grid grid-cols-2 gap-2 rounded-lg ${
                 errores.estado ? 'border border-rose-400 p-1 ring-2 ring-rose-500/15' : ''
               }`}>
            {[['nuevo', 'Nuevo'], ['usado', 'Usado']].map(([valor, texto]) => (
              <button key={valor} type="button" role="radio" aria-checked={estado === valor} onClick={() => setEstado(valor)}
                      className={`rounded-lg border py-3 font-semibold ${estado === valor ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-200 bg-white text-slate-800'}`}>
                {texto}
              </button>
            ))}
          </div>
          {errores.estado && <p id="prd-estado-error" role="alert" className="mt-1 text-xs text-rose-600">{errores.estado}</p>}
        </div>
      </SeccionForm>}

      {paso === 2 && <SeccionForm numero={2} titulo="Descripción y fotos">
        <Campo id="prd-descripcion" etiqueta="Descripción detallada" ayuda="Contá el estado, el uso, medidas o características.">
          <textarea id="prd-descripcion" rows={5} value={descripcion} maxLength={400} onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Ej: Tiene 21 velocidades y frenos a disco. Se usó pocas veces."
                    className={`${entrada} resize-none`} />
          <p className="mt-1 text-right text-xs text-slate-600">{descripcion.length}/400</p>
          <AyudasDescripcion
            frases={['En excelente estado', 'Precio conversable', 'Se retira por el centro', 'Pocas unidades disponibles']}
            onElegir={agregarFrase}
          />
        </Campo>
        <div>
          <p className="text-sm font-semibold text-slate-900">Fotos (opcional)</p>
          <p className="mb-2 text-sm text-slate-600">Las fotos ayudan a que más personas se interesen.</p>
          <ZonaFotos
            fotos={fotos}
            onCambio={setFotos}
            max={3}
            subiendo={subiendoFotos}
            bloqueado={guardando}
            pendientesRef={fotosPendientesRef}
            aspectoInicial="1:1"
            textoSubir="Subir fotos (hasta 3)"
          />
        </div>
      </SeccionForm>}

      {paso === 3 && <>
      <SeccionForm numero={3} titulo="Tu contacto">
        <Campo id="prd-telefono" etiqueta="WhatsApp o teléfono" obligatorio
               ayuda={!errores.telefono ? 'Incluí el código de área y el número.' : ''}
               error={errores.telefono}>
          <input id="prd-telefono" type="tel" inputMode="tel" value={telefono} maxLength={20}
                 aria-invalid={Boolean(errores.telefono)}
                 aria-describedby={errores.telefono ? 'prd-telefono-error' : undefined}
                 onChange={(e) => setTelefono(e.target.value)} placeholder="Ej. 3525 412233"
                 className={clasesEntrada(Boolean(errores.telefono))} />
        </Campo>
      </SeccionForm>

      <details className="rounded-2xl border border-slate-200 bg-white p-4">
        <summary className="cursor-pointer text-base font-bold text-slate-900">Más datos (opcional)</summary>
        <div className="mt-4 space-y-4">
          <SeccionForm numero={4} titulo="Ubicación">
            <Campo id="prd-barrio" etiqueta="Ubicación o barrio (opcional)">
              <input id="prd-barrio" type="text" value={barrio} maxLength={80}
                     onChange={(e) => setBarrio(e.target.value)}
                     placeholder="Ej: Barrio Centro, Av. San Martín..."
                     className={entrada} />
            </Campo>
          </SeccionForm>
        </div>
      </details>
      <div className="mt-auto">
        <SeccionVisibilidad activo={activo} onCambio={setActivo} />
      </div>
      </>}
    </Marco>
  );
}