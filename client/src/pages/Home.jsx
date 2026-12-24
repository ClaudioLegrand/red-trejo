// src/pages/Home.jsx
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bus, Siren, Tag } from 'lucide-react';
import { api, limpiarSesionLocal, obtenerTokenValido } from '../services/api';
import { BarraInferior, Buscador, GrillaPopulares, HojaPublicar } from '../components/common/ControlesHome';
import NotificacionToast from '../components/common/NotificacionToast';
import AvisoWebView from '../components/common/AvisoWebView';
import TarjetaProfesional from '../components/servicios/TarjetaProfesional';
import TarjetaClasificado from '../components/clasificados/TarjetaClasificado';
import DetalleVista from '../components/common/DetalleVista';
import VistaCategorias from '../components/common/VistaCategorias';
import CarruselPatrocinios from '../components/banners/CarruselPatrocinios';
import { Hoja, ColectivosContenido, SosContenido } from '../components/pueblo/ModalesPueblo';
import { formatearPrecio } from '../utils/formatos';
import {
  CATEGORIAS_BASE, POR_PAGINA, categoriasIguales, conCategoria, guardarCategoriasCache, hoyLocal, iconoCategoria,
  leerCategoriasCache, mensajeGuardado, normalizar, seccionesConCategorias, textoBuscable,
} from '../utils/catalogo';
import { separarRubroDelTitulo } from '../utils/textoPublicacion';
import { promocionVigente } from '../utils/promociones';
import { useEstadoCarga } from '../hooks/useEstadoCarga';
import useInstalarPwa from '../hooks/useInstalarPwa';
import useDatosRedTrejo from '../hooks/useDatosRedTrejo';
import useHistorialNavegacion from '../hooks/useHistorialNavegacion';
import VistaPerfil from '../components/perfil/VistaPerfil';
import PanelAdmin from '../components/admin/PanelAdmin';
import { FormularioServicio, FormularioProducto } from '../components/servicios/FormulariosPublicacion';
import ModalPlanes from '../components/pueblo/ModalPlanes';

const esProfesionalDestacado = (profesional) => (
  profesional?.verificado === true || profesional?.plan === 'premium'
);

const tienePromocion = (item) => promocionVigente(item);

function EsqueletoInicio({ esServicios, mostrarAnuncio }) {
  const tarjetas = [0, 1, 2, 3, 4, 5];

  return (
    <div role="status" aria-label="Cargando publicaciones">
      <div aria-hidden="true">
        {mostrarAnuncio && (
          <div className="px-4 pt-3 md:px-0">
            <div className="skeleton-shimmer aspect-[2/1] w-[85%] max-w-[320px] rounded-2xl md:aspect-auto md:h-40 md:w-[calc(50%-0.375rem)] md:max-w-none" />
          </div>
        )}
        <div className="flex justify-end px-4 pt-2">
          <div className="skeleton-shimmer h-3 w-36 rounded-full" />
        </div>
        <div className="mx-4 mt-3 h-12 rounded-xl border border-slate-200 bg-white md:mx-auto md:max-w-2xl" />
        {esServicios && (
          <div className="px-4 pt-3">
            <div className="skeleton-shimmer h-8 w-24 rounded-full" />
          </div>
        )}
        <div className="grid grid-cols-4 gap-2 px-4 pt-3 md:grid-cols-8 md:gap-3">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((categoria) => (
            <div key={categoria} className="flex h-[68px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white">
              <div className="skeleton-shimmer h-5 w-5 rounded-full" />
              <div className="skeleton-shimmer h-2 w-3/4 rounded-full" />
            </div>
          ))}
        </div>
        <div className="mt-5 px-4">
          <div className="skeleton-shimmer h-4 w-40 rounded-full" />
        </div>
        <div className={`mt-3 grid gap-3 px-4 md:gap-5 ${
          esServicios ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 md:grid-cols-2 lg:grid-cols-3'
        }`}>
          {tarjetas.map((tarjeta) => (
            <article key={tarjeta} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="skeleton-shimmer h-40 sm:h-44" />
              <div className="space-y-3 p-4">
                <div className="skeleton-shimmer h-4 w-3/4 rounded-full" />
                <div className="skeleton-shimmer h-3 w-1/2 rounded-full" />
                <div className="skeleton-shimmer h-3 w-1/3 rounded-full" />
                <div className="skeleton-shimmer h-11 rounded-xl" />
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

const PLANES_BASE = {
  whatsappVentas: '',
  precioPremium: '15000',
  mostrarPrecioPremium: true,
  notaPremium: '',
  precioPublicidad: '22000',
  mostrarPrecioPublicidad: true,
  notaPublicidad: '',
  mostrarColectivos: false,
  mostrarSos: false,
};

function leerPlanesCache() {
  try {
    const guardado = JSON.parse(localStorage.getItem('redtrejo_planes') || 'null');
    return guardado && typeof guardado === 'object' ? { ...PLANES_BASE, ...guardado } : PLANES_BASE;
  } catch {
    return PLANES_BASE;
  }
}

function leerAdminCache() {
  try {
    const guardado = JSON.parse(localStorage.getItem('redtrejo_admin_cache') || 'null');
    return guardado && typeof guardado === 'object' ? guardado : null;
  } catch {
    return null;
  }
}

function guardarAdminCache(datos) {
  try {
    localStorage.setItem('redtrejo_admin_cache', JSON.stringify(datos));
  } catch {
    // Ignorar si el almacenamiento local está lleno o bloqueado.
  }
}

function leerPerfilCache(usuarioId) {
  if (!usuarioId) return null;
  try {
    const guardado = JSON.parse(localStorage.getItem('redtrejo_perfil_cache') || 'null');
    return guardado && guardado.usuarioId === usuarioId ? guardado : null;
  } catch {
    return null;
  }
}

function guardarPerfilCache(usuarioId, datos) {
  if (!usuarioId) return;
  try {
    localStorage.setItem('redtrejo_perfil_cache', JSON.stringify({ usuarioId, ...datos }));
  } catch {
    // Ignorar si el almacenamiento local está lleno o bloqueado.
  }
}

export default function Home() {
  const { estaProcesando, ejecutar } = useEstadoCarga();
  const instalacionPwa = useInstalarPwa();
  const [usuario, setUsuario] = useState(() => {
    try {
      if (!obtenerTokenValido()) return null;
      const guardado = localStorage.getItem('redtrejo_usuario');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      limpiarSesionLocal();
      return null;
    }
  });
  const [tabActivo, setTabActivo] = useState('servicios');
  const [vistaActual, setVistaActual] = useState(null);
  const [panel, setPanel] = useState(null);
  const [planesAbierto, setPlanesAbierto] = useState(false);
  const [planes, setPlanes] = useState(leerPlanesCache);
  const aplicarPlanes = useCallback((data) => {
    if (!data || typeof data !== 'object') return;
    setPlanes((actual) => {
      const siguiente = { ...actual, ...data };
      try {
        localStorage.setItem('redtrejo_planes', JSON.stringify(siguiente));
      } catch {
        // Ignorar si el almacenamiento local está lleno o bloqueado.
      }
      return siguiente;
    });
  }, []);
  const [publicarAbierto, setPublicarAbierto] = useState(false);
  const [avisoPerfil, setAvisoPerfil] = useState('');
  const [toast, setToast] = useState('');
  const [perfilCacheInicial] = useState(() => leerPerfilCache(usuario?.id));
  const [serviciosPerfil, setServiciosPerfil] = useState(() => perfilCacheInicial?.servicios ?? []);
  const [productosPerfil, setProductosPerfil] = useState(() => perfilCacheInicial?.productos ?? []);
  const [estadoCargaPerfil, setEstadoCargaPerfil] = useState(() => (
    Array.isArray(perfilCacheInicial?.servicios) && Array.isArray(perfilCacheInicial?.productos)
      ? 'listo'
      : 'cargando'
  ));
  const [errorPerfil, setErrorPerfil] = useState('');
  const [revisionCargaPerfil, setRevisionCargaPerfil] = useState(0);
  const [categoriasIniciales] = useState(() => {
    const cache = leerCategoriasCache();
    return cache.length > 0 ? cache : CATEGORIAS_BASE;
  });
  const [categoriasPublicas, setCategoriasPublicas] = useState(categoriasIniciales);
  const [categoriasAdmin, setCategoriasAdmin] = useState([]);
  const [revisionSocket, setRevisionSocket] = useState(0);
  const revisionCategoriasRef = useRef(0);
  const cargarDatosAdminRef = useRef(null);
  const bloqueoSyncAdminHastaRef = useRef(0);
  const actualizarDetalleAbiertoRef = useRef(null);
  const recibirCategoriasActualizadas = useCallback((categorias) => {
    revisionCategoriasRef.current += 1;
    setRevisionSocket((revision) => revision + 1);
    const lista = Array.isArray(categorias) && categorias.length > 0 ? categorias : CATEGORIAS_BASE;
    guardarCategoriasCache(lista);
    setCategoriasPublicas((actuales) => (
      categoriasIguales(actuales, lista) ? actuales : lista
    ));
    setCategoriasAdmin((actuales) => (
      categoriasIguales(actuales, lista) ? actuales : lista
    ));
  }, []);
  const recibirPublicacionesActualizadas = useCallback((tipo) => {
  setRevisionSocket((revision) => revision + 1);
  if (tipo === 'PROFESIONALES') {
    actualizarDetalleAbiertoRef.current?.();
  }
  const token = localStorage.getItem('redtrejo_token');
    if (usuario?.id && token && Date.now() > bloqueoSyncAdminHastaRef.current) {
      api.obtenerPerfil()
        .then((perfil) => {
          if (!Array.isArray(perfil?.servicios) || !Array.isArray(perfil?.productos)) return;
          setServiciosPerfil(perfil.servicios.map((publicacion) => ({
            ...publicacion,
            disponibilidad: typeof publicacion.disponibilidad === 'string'
              ? JSON.parse(publicacion.disponibilidad)
              : publicacion.disponibilidad,
          })));
          setProductosPerfil(perfil.productos);
        })
        .catch((error) => console.error('Error sincronizando publicaciones del perfil:', error));
    }
    if (usuario?.esAdmin && Date.now() > bloqueoSyncAdminHastaRef.current) {
      void cargarDatosAdminRef.current?.();
    }
  }, [usuario]);
  const {
    cargando, cargandoBanners, profesionales, setProfesionales, clasificados, setClasificados,
    patrocinios, setPatrocinios, farmacia, setFarmacia, colectivos,
    setColectivos, emergencias, setEmergencias,
  } = useDatosRedTrejo({
    onError: () => setToast('No se pudo conectar con el servidor Java'),
    onCategoriasActualizadas: recibirCategoriasActualizadas,
    onPublicacionesActualizadas: recibirPublicacionesActualizadas,
    onPlanesActualizadas: aplicarPlanes,
    bloqueoSyncHastaRef: bloqueoSyncAdminHastaRef,
  });
  useEffect(() => {
    actualizarDetalleAbiertoRef.current = () => {
      if (vistaActual?.tipo !== 'profesional' || vistaActual?.id == null) return;
      const idAbierto = vistaActual.id;
      api.obtenerProfesional(idAbierto)
        .then((detalle) => {
          setProfesionales((lista) => lista.map((p) => {
            if (p.id !== idAbierto) return p;
            const comentariosNuevos = Array.isArray(detalle.comentarios) ? detalle.comentarios : [];
            const comentariosActuales = Array.isArray(p.comentarios) ? p.comentarios : [];
            const sinCambios = p.totalVotos === detalle.totalVotos
              && p.promedio === detalle.promedio
              && comentariosActuales.length === comentariosNuevos.length
              && comentariosActuales[0]?.id === comentariosNuevos[0]?.id;
            if (sinCambios) return p;
            return {
              ...p,
              ...detalle,
              disponibilidad: typeof detalle.disponibilidad === 'string'
                ? JSON.parse(detalle.disponibilidad)
                : detalle.disponibilidad,
            };
          }));
        })
        .catch((error) => console.error('Error sincronizando reseñas en vivo:', error));
    };
  });
  const [filtros, setFiltros] = useState({
    servicios: { categoria: null, busqueda: '' },
    clasificados: { categoria: null, busqueda: '' },
  });
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [soloPromos, setSoloPromos] = useState(false);
  // Estado de la plataforma
  const [volverA, setVolverA] = useState(null);
  const [admin, setAdmin] = useState({ tab: 'usuarios', usuarioId: null, busqueda: '' });
  const [adminCacheInicial] = useState(leerAdminCache);
  const [usuarios, setUsuarios] = useState(() => adminCacheInicial?.usuarios ?? []);
  const [registros, setRegistros] = useState(() => adminCacheInicial?.registros ?? []);
  const cargandoAdminRef = useRef(false);
  const centinela = useRef(null);
  const scrollGuardado = useRef(0);
  const scrollAdmin = useRef(0);
  const enlaceDirectoProcesado = useRef(false);
  const codigoPublicoPendiente = useRef(null);
  const toqueTabInicio = useRef(null);

  useEffect(() => {
    let vigente = true;
    const revisionInicial = revisionCategoriasRef.current;
    api.obtenerCategorias()
      .then((categorias) => {
        if (!vigente || revisionCategoriasRef.current !== revisionInicial) return;
        recibirCategoriasActualizadas(categorias);
      })
      .catch((error) => {
        console.error('Error cargando el catálogo de categorías:', error);
      });
    return () => { vigente = false; };
  }, [recibirCategoriasActualizadas]);

  useEffect(() => {
  let vigente = true;
  api.obtenerPlanes()
    .then((data) => {
      if (vigente) aplicarPlanes(data);
    })
    .catch((error) => {
      console.error('Error cargando planes comerciales:', error);
    });
  return () => { vigente = false; };
}, [aplicarPlanes]);

  useEffect(() => {
    let vigente = true;
    if (!usuario?.id) return undefined;

    const tieneCache = Array.isArray(perfilCacheInicial?.servicios)
      && Array.isArray(perfilCacheInicial?.productos);

    api.obtenerPerfil()
      .then((perfil) => {
        if (!vigente) return;
        if (!Array.isArray(perfil?.servicios) || !Array.isArray(perfil?.productos)) {
          throw new Error('La respuesta del perfil no contiene las publicaciones esperadas.');
        }
        const serviciosAdaptados = perfil.servicios.map((p) => ({
          ...p,
          disponibilidad: typeof p.disponibilidad === 'string' ? JSON.parse(p.disponibilidad) : p.disponibilidad,
        }));
        setServiciosPerfil(serviciosAdaptados);
        setProductosPerfil(perfil.productos);
        setEstadoCargaPerfil('listo');
        setErrorPerfil('');
        guardarPerfilCache(usuario.id, {
          servicios: serviciosAdaptados,
          productos: perfil.productos,
        });
      })
      .catch((err) => {
        console.error('Error cargando publicaciones del perfil:', err);
        if (vigente) {
          setErrorPerfil('No pudimos actualizar tus publicaciones. Revisá tu conexión y volvé a intentar.');
          if (!tieneCache) setEstadoCargaPerfil('error');
        }
      });

    return () => { vigente = false; };
  }, [usuario, revisionCargaPerfil, perfilCacheInicial]);

  useEffect(() => {
    const cerrarPorVencimiento = (mensaje = 'Tu sesión venció. Iniciá sesión con Google para continuar.') => {
      limpiarSesionLocal();
      setUsuario((actual) => {
        if (!actual) return null;
        setServiciosPerfil([]);
        setProductosPerfil([]);
        setPublicarAbierto(false);
        setVistaActual((vista) => (
          vista && ['admin', 'form-servicio', 'form-producto'].includes(vista.tipo)
            ? null
            : vista
        ));
        setToast(mensaje);
        return null;
      });
    };

    const verificarVigenciaSesion = () => {
      if (localStorage.getItem('redtrejo_usuario') && !obtenerTokenValido()) {
        cerrarPorVencimiento();
      }
    };

    const alVencerSesion = (evento) => {
      cerrarPorVencimiento(evento?.detail?.mensaje);
    };

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') {
        verificarVigenciaSesion();
      }
    };

    verificarVigenciaSesion();
    window.addEventListener('redtrejo:sesion-vencida', alVencerSesion);
    window.addEventListener('focus', verificarVigenciaSesion);
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    return () => {
      window.removeEventListener('redtrejo:sesion-vencida', alVencerSesion);
      window.removeEventListener('focus', verificarVigenciaSesion);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    };
  }, []);

  const estadoNavegacion = {
    tabActivo,
    vistaActual,
    panel,
    publicarAbierto,
    volverA,
    categorias: {
      servicios: filtros.servicios.categoria,
      clasificados: filtros.clasificados.categoria,
    },
    admin: { tab: admin.tab, usuarioId: admin.usuarioId },
  };
  const { reemplazarSiguiente } = useHistorialNavegacion(estadoNavegacion, (estado) => {
    setTabActivo(estado.tabActivo ?? 'servicios');
    setVistaActual(estado.vistaActual ?? null);
    setPanel(estado.panel ?? null);
    setPublicarAbierto(Boolean(estado.publicarAbierto));
    setVolverA(estado.volverA ?? null);
    setFiltros((actuales) => ({
      servicios: { ...actuales.servicios, categoria: estado.categorias?.servicios ?? null },
      clasificados: { ...actuales.clasificados, categoria: estado.categorias?.clasificados ?? null },
    }));
    setAdmin((actual) => ({
      ...actual,
      tab: estado.admin?.tab ?? 'usuarios',
      usuarioId: estado.admin?.usuarioId ?? null,
    }));
  });

  const abrirEnlaceDirecto = (tipo, item) => {
    setTabActivo(tipo === 'clasificado' ? 'clasificados' : 'servicios');
    setVistaActual({ tipo, id: item.id });
    scrollGuardado.current = 0;
  };

  useEffect(() => {
    if (enlaceDirectoProcesado.current) return;
    const parametros = new URLSearchParams(window.location.search);
    const productoId = parametros.get('producto');
    const servicioId = parametros.get('servicio');

    if (!productoId && !servicioId) {
      enlaceDirectoProcesado.current = true;
      return;
    }
    if (cargando) return;

    const limpiarParametros = () => {
      parametros.delete('producto');
      parametros.delete('servicio');
      const busqueda = parametros.toString();
      const urlLimpia = `${window.location.pathname}${busqueda ? `?${busqueda}` : ''}${window.location.hash}`;
      window.history.replaceState(window.history.state, '', urlLimpia);
    };
    const abrirPublicacion = (tipo, item) => {
      if (item.codigoPublico) {
        codigoPublicoPendiente.current = { tipo, id: item.id, codigo: item.codigoPublico };
      }
      startTransition(() => abrirEnlaceDirecto(tipo, item));
    };
    const producto = productoId
      ? clasificados.find((item) => String(item.id) === productoId || item.codigoPublico === productoId)
      : null;
    const servicio = !producto && servicioId
      ? profesionales.find((item) => String(item.id) === servicioId || item.codigoPublico === servicioId)
      : null;

    enlaceDirectoProcesado.current = true;
    limpiarParametros();
    if (producto) {
      abrirPublicacion('clasificado', producto);
    } else if (servicio) {
      abrirPublicacion('profesional', servicio);
    } else if (productoId) {
      api.obtenerClasificado(productoId)
        .then((item) => {
          setClasificados((lista) => lista.some((actual) => actual.id === item.id)
            ? lista.map((actual) => actual.id === item.id ? { ...actual, ...item } : actual)
            : [item, ...lista]);
          abrirPublicacion('clasificado', item);
        })
        .catch((error) => {
          console.error('Error abriendo clasificado compartido:', error);
          setToast('No se pudo abrir la publicación compartida.');
        });
    } else if (servicioId) {
      api.obtenerProfesional(servicioId)
        .then((item) => {
          const servicioNormalizado = {
            ...item,
            disponibilidad: typeof item.disponibilidad === 'string'
              ? JSON.parse(item.disponibilidad)
              : item.disponibilidad,
          };
          setProfesionales((lista) => lista.some((actual) => actual.id === item.id)
            ? lista.map((actual) => actual.id === item.id ? { ...actual, ...servicioNormalizado } : actual)
            : [servicioNormalizado, ...lista]);
          abrirPublicacion('profesional', servicioNormalizado);
        })
        .catch((error) => {
          console.error('Error abriendo servicio compartido:', error);
          setToast('No se pudo abrir la publicación compartida.');
        });
    }
  }, [cargando, clasificados, profesionales, setClasificados, setProfesionales]);

  const cargarDatosAdmin = async () => {
    if (cargandoAdminRef.current || Date.now() < bloqueoSyncAdminHastaRef.current) return;
      cargandoAdminRef.current = true;
    const revisionInicial = revisionCategoriasRef.current;
    try {
      const [data, categorias] = await Promise.all([
        api.obtenerDatosAdmin(),
        api.obtenerCategoriasAdmin().catch(() => api.obtenerCategorias().catch(() => [])),
      ]);
      const listaUsuarios = data.usuarios ?? [];
      const listaPatrocinios = data.patrocinios ?? [];
      const listaRegistros = data.registros ?? [];

      setUsuarios(listaUsuarios);
      setProfesionales(
        (data.profesionales ?? []).map((p) => ({
          ...p,
          disponibilidad: typeof p.disponibilidad === 'string' ? JSON.parse(p.disponibilidad) : p.disponibilidad,
        }))
      );
      setClasificados((data.clasificados ?? []).map((c) => ({ ...c, propietario: c.vendedor })));
      setPatrocinios(listaPatrocinios);
      setRegistros(listaRegistros);
      guardarAdminCache({
        usuarios: listaUsuarios,
        patrocinios: listaPatrocinios,
        registros: listaRegistros,
      });

      const listaCategorias = Array.isArray(categorias) ? categorias : [];
      if (listaCategorias.length > 0 && revisionCategoriasRef.current === revisionInicial) {
        recibirCategoriasActualizadas(listaCategorias);
      }
    } catch (err) {
      console.error('Error cargando datos de admin:', err);
      setToast('No se pudieron cargar los datos de administración');
    } finally {
      cargandoAdminRef.current = false;
    }
  };
  useEffect(() => {
    cargarDatosAdminRef.current = cargarDatosAdmin;
  });

  useEffect(() => {
    if (vistaActual?.tipo === 'admin' && usuario?.esAdmin) {
      void cargarDatosAdminRef.current?.();
    }
  }, [vistaActual?.tipo, usuario?.esAdmin]);

  const tabDatos = tabActivo === 'clasificados' ? 'clasificados' : 'servicios';
  const seccionesCatalogo = useMemo(() => seccionesConCategorias(categoriasPublicas), [categoriasPublicas]);
  const seccion = seccionesCatalogo[tabDatos];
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
    if (tipo === 'form-servicio') {
      return id == null ? {} : (profesionales.find((x) => x.id === id) ?? serviciosPerfil.find((x) => x.id === id) ?? null);
    }
    if (tipo === 'form-producto') {
      return id == null ? {} : (clasificados.find((x) => x.id === id) ?? productosPerfil.find((x) => x.id === id) ?? null);
    }
    if (tipo === 'publicidad') return patrocinios.find((x) => x.id === id) ?? null;
    if (tipo === 'clasificado') {
      const c = clasificados.find((x) => x.id === id) ?? productosPerfil.find((x) => x.id === id);
      return c ? conCategoria('clasificados', c, seccionesCatalogo) : null;
    }
    const p = profesionales.find((x) => x.id === id) ?? serviciosPerfil.find((x) => x.id === id);
    return p ? conCategoria('servicios', p, seccionesCatalogo) : null;
  }, [vistaActual, profesionales, clasificados, patrocinios, serviciosPerfil, productosPerfil, seccionesCatalogo]);
  const enOtraVista = Boolean(vistaActual && datosVista);

  useEffect(() => {
    const pendiente = codigoPublicoPendiente.current;
    if (!pendiente || !enOtraVista || vistaActual?.tipo !== pendiente.tipo || vistaActual?.id !== pendiente.id) return;

    codigoPublicoPendiente.current = null;
    const parametros = new URLSearchParams(window.location.search);
    parametros.set(pendiente.tipo === 'clasificado' ? 'producto' : 'servicio', pendiente.codigo);
    const busqueda = parametros.toString();
    const urlCanonica = `${window.location.pathname}${busqueda ? `?${busqueda}` : ''}${window.location.hash}`;
    window.history.replaceState(window.history.state, '', urlCanonica);
  }, [enOtraVista, vistaActual]);

  const abrir = async (tipo, id, bannerOrigen = null) => {
    scrollGuardado.current = window.scrollY;
    setVistaActual({ tipo, id, bannerOrigen: tipo === 'profesional' ? bannerOrigen : null });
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
    setAdmin((a) => ({ ...a, tab: 'usuarios', usuarioId: null, busqueda: '' }));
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
      setEstadoCargaPerfil('cargando');
      setErrorPerfil('');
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
    limpiarSesionLocal();
    setUsuario(null);
    setServiciosPerfil([]);
    setProductosPerfil([]);
    setPublicarAbierto(false);
  };

  const alPublicar = () => {
    if (!usuario) { irAPerfil('Para publicar necesitás iniciar sesión.'); return; }
    setPublicarAbierto(true);
  };
  const elegirTipo = (clase) => {
    reemplazarSiguiente();
    setPublicarAbierto(false);
    abrir(clase === 'servicio' ? 'form-servicio' : 'form-producto');
  };

  /* ── Guardar en Java (Spring Boot -> Aiven) ── */
  const guardarServicio = async (v, id) => {

    const fotosEnvio = Array.isArray(v.fotos) ? v.fotos : (v.foto ? [v.foto] : []);
    const payload = {
      categoriaSlug: v.categoriaSlug,
      categoriaNombre: v.categoriaNombre || null,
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
      fotos: fotosEnvio,
    };
    try {
      const guardado = id != null
        ? await api.editarProfesional(id, payload)
        : await api.crearProfesional(payload);
      const propietarioPerfil = volverA === 'admin' && admin.usuarioId != null
        ? usuarios.find((u) => u.id === admin.usuarioId)
        : null;
      const asignacion = propietarioPerfil && id == null
        ? await api.asignarServicioAdmin(guardado.id, { email: propietarioPerfil.email })
        : null;

      const adaptado = {
        ...guardado,
        ...(asignacion ?? {}),
        propietario: asignacion?.propietario ?? guardado.propietario,
        propietarioId: asignacion?.propietarioId ?? guardado.propietarioId,
        disponibilidad: v.disponibilidad,
        fotos: fotosEnvio.length ? fotosEnvio : guardado.fotos ?? [],
      };

      if (id != null) setProfesionales((l) => l.some((p) => p.id === id)
        ? l.map((p) => (p.id === id ? { ...p, ...adaptado } : p))
        : adaptado.activo ? [adaptado, ...l] : l);
      else setProfesionales((l) => [adaptado, ...l]);
      if (adaptado.propietarioId === usuario?.id) {
        setServiciosPerfil((l) => id != null && l.some((p) => p.id === id)
          ? l.map((p) => (p.id === id ? { ...p, ...adaptado } : p))
          : [adaptado, ...l]);
      }

      setToast(mensajeGuardado(v.activo, id != null));
      registrar(`${id != null ? 'Servicio editado' : 'Nuevo servicio publicado'}: ${v.nombre}`);
      cerrarVista();
    } catch (err) {
      if (err.status === 401) setToast('Tu sesión venció. Volvé a iniciar sesión.');
      else if (err.status === 403) setToast('No tenés permiso para modificar este servicio.');
      else setToast('Error al guardar el servicio en el servidor');
      throw err;
    }
  };

  const guardarProducto = async (v, id) => {
    const payload = {
      categoriaSlug: v.categoriaSlug,
      categoriaNombre: v.categoriaNombre || null,
      titulo: v.titulo,
      precio: v.precio,
      estado: v.estado,
      descripcion: v.descripcion || null,
      barrio: v.barrio || null,
      whatsapp: v.telefono || null,
      activo: Boolean(v.activo),
      fotos: Array.isArray(v.fotos) ? v.fotos : [],
      variantes: Array.isArray(v.variantes) ? v.variantes : [],
    };
    try {
      const guardado = id != null
        ? await api.editarClasificado(id, payload)
        : await api.crearClasificado(payload);
      const propietarioPerfil = volverA === 'admin' && admin.usuarioId != null
        ? usuarios.find((u) => u.id === admin.usuarioId)
        : null;
      const asignacion = propietarioPerfil && id == null
        ? await api.asignarProductoAdmin(guardado.id, { email: propietarioPerfil.email })
        : null;

      const adaptado = {
        ...guardado,
        ...(asignacion ?? {}),
        propietario: asignacion?.vendedor ?? guardado.vendedor,
        vendedor: asignacion?.vendedor ?? guardado.vendedor,
        vendedorId: asignacion?.vendedorId ?? guardado.vendedorId,
        propietarioId: asignacion?.vendedorId ?? guardado.vendedorId,
        imagen: v.fotos[0] || guardado.imagen,
        fotos: v.fotos.length ? v.fotos : guardado.fotos ?? [],
        variantes: Array.isArray(guardado.variantes) ? guardado.variantes : payload.variantes,
      };

      if (id != null) setClasificados((l) => l.some((c) => c.id === id)
        ? l.map((c) => (c.id === id ? { ...c, ...adaptado } : c))
        : adaptado.activo ? [adaptado, ...l] : l);
      else setClasificados((l) => [adaptado, ...l]);
      if (adaptado.vendedorId === usuario?.id) {
        setProductosPerfil((l) => id != null && l.some((c) => c.id === id)
          ? l.map((c) => (c.id === id ? { ...c, ...adaptado } : c))
          : [adaptado, ...l]);
      }

      setToast(mensajeGuardado(v.activo, id != null));
      registrar(`${id != null ? 'Producto editado' : 'Producto publicado'}: ${v.titulo}`);
      cerrarVista();
    } catch (err) {
      if (err.status === 401) setToast('Tu sesión venció. Volvé a iniciar sesión.');
      else if (err.status === 403) setToast('No tenés permiso para modificar este producto.');
      else setToast('Error al guardar el producto en el servidor');
      throw err;
    }
  };

  /* ── Perfil: lo que el usuario tiene publicado ── */
  const filasServicios = useMemo(() => (!usuario ? [] : serviciosPerfil
    .map((p) => {
      const cat = seccionesCatalogo.servicios.porSlug[p.categoriaSlug];
      const titulo = separarRubroDelTitulo(p.nombre);
      return {
        id: p.id,
        titulo: titulo.titulo || 'Sin nombre',
        detalle: titulo.rubro || cat?.nombre || (typeof p.categoria === 'string' ? p.categoria : ''),
        imagen: Array.isArray(p.fotos) ? p.fotos[0] : undefined,
        Icono: cat?.Icono,
        plan: p.plan,
        verificado: Boolean(p.verificado),
        premiumHasta: p.premiumHasta ?? null,
        esGratis: p.plan !== 'premium' && !p.verificado,
        activo: p.activo === true,
      };
    })),
  [usuario, serviciosPerfil, seccionesCatalogo]);

  const filasProductos = useMemo(() => (!usuario ? [] : productosPerfil
    .map((c) => {
      const titulo = separarRubroDelTitulo(c.titulo);
      return { id: c.id, titulo: titulo.titulo || 'Sin título',
                   detalle: `${titulo.rubro ? `${titulo.rubro} · ` : ''}${formatearPrecio(c.precio)}${c.estado ? ` · ${c.estado === 'nuevo' ? 'Nuevo' : 'Usado'}` : ''}`,
                   imagen: c.imagen ?? (Array.isArray(c.fotos) ? c.fotos[0] : undefined),
                   Icono: seccionesCatalogo.clasificados.porSlug[c.categoriaSlug]?.Icono, activo: c.activo === true };
    })),
  [usuario, productosPerfil, seccionesCatalogo]);

  const alternarActivo = async (clase, id) => {
    return ejecutar(`activo-${clase}-${id}`, async () => {
      const actual = (clase === 'servicio' ? profesionales : clasificados).find((x) => x.id === id)
        ?? (clase === 'servicio' ? serviciosPerfil : productosPerfil).find((x) => x.id === id);
      const nuevoValor = !actual?.activo;
      try {
        if (clase === 'servicio') {
          await api.cambiarActivoProfesional(id, nuevoValor);
          setProfesionales((l) => l.some((x) => x.id === id)
            ? l.map((x) => (x.id === id ? { ...x, activo: nuevoValor } : x))
            : nuevoValor ? [actual, ...l] : l);
          setServiciosPerfil((l) => l.map((x) => (x.id === id ? { ...x, activo: nuevoValor } : x)));
        } else {
          await api.cambiarActivoClasificado(id, nuevoValor);
          setClasificados((l) => l.some((x) => x.id === id)
            ? l.map((x) => (x.id === id ? { ...x, activo: nuevoValor } : x))
            : nuevoValor ? [actual, ...l] : l);
          setProductosPerfil((l) => l.map((x) => (x.id === id ? { ...x, activo: nuevoValor } : x)));
        }
        setToast(nuevoValor ? 'Publicación activada: ya se ve en Red Trejo' : 'Publicación pausada: ya no se ve en Red Trejo');
        registrar(`${clase === 'servicio' ? 'Servicio' : 'Producto'} ${nuevoValor ? 'activado' : 'pausado'}: ${actual?.nombre ?? actual?.titulo ?? ''}`);
      } catch {
        setToast('Error al cambiar el estado en el servidor');
      }
    });
  };

  const editarPublicacion = (clase, id) => abrir(clase === 'servicio' ? 'form-servicio' : 'form-producto', id);

  const eliminarPublicacion = async (clase, id) => {
    return ejecutar(`eliminar-${clase}-${id}`, async () => {
      const quitada = (clase === 'servicio' ? profesionales : clasificados).find((x) => x.id === id)
        ?? (clase === 'servicio' ? serviciosPerfil : productosPerfil).find((x) => x.id === id);
      try {
        if (clase === 'servicio') {
          await api.eliminarProfesional(id);
          setProfesionales((l) => l.filter((p) => p.id !== id));
          setServiciosPerfil((l) => l.filter((p) => p.id !== id));
        } else {
          await api.eliminarClasificado(id);
          setClasificados((l) => l.filter((c) => c.id !== id));
          setProductosPerfil((l) => l.filter((c) => c.id !== id));
        }
        registrar(`${clase === 'servicio' ? 'Servicio' : 'Producto'} eliminado: ${quitada?.nombre ?? quitada?.titulo ?? ''}`);
        setToast('Publicación eliminada');
      } catch {
        setToast('Error al eliminar en el servidor');
      }
    });
  };

  const crearCuentaAdmin = async (datos, abrirPerfil = true) => {
    try {
      const creado = await api.crearCuentaAdmin(datos);
      setUsuarios((lista) => lista.some((u) => u.id === creado.id)
        ? lista.map((u) => u.id === creado.id ? { ...u, ...creado } : u)
        : [creado, ...lista]);
      if (abrirPerfil) setAdmin((actual) => ({ ...actual, usuarioId: creado.id }));
      setToast(creado.email?.toLowerCase().endsWith('@redtrejo.local')
        ? 'Cuenta creada sin Gmail. Podés vincularlo más adelante.'
        : 'Cuenta lista para iniciar sesión con Google');
      return creado;
    } catch (error) {
      setToast(error.status === 400 ? 'Revisá el nombre y el correo ingresados' : 'No se pudo crear la cuenta');
      return null;
    }
  };

  const editarUsuarioAdmin = async (id, nombre) => {
    try {
      const actualizado = await api.editarUsuarioAdmin(id, { nombre });
      setUsuarios((lista) => lista.map((u) => u.id === id ? { ...u, ...actualizado } : u));
      setProfesionales((lista) => lista.map((p) => p.propietarioId === id ? { ...p, propietario: actualizado.nombre } : p));
      setClasificados((lista) => lista.map((c) => c.vendedorId === id ? { ...c, propietario: actualizado.nombre, vendedor: actualizado.nombre } : c));
      setToast('Perfil actualizado');
      return true;
    } catch {
      setToast('No se pudo actualizar el perfil');
      return false;
    }
  };

  const vincularGmailAdmin = async (id, email) => {
    try {
      const actualizado = await api.vincularEmailAdmin(id, email);
      setUsuarios((lista) => [
        actualizado,
        ...lista.filter((usuarioActual) => usuarioActual.id !== id && usuarioActual.id !== actualizado.id),
      ]);
      setProfesionales((lista) => lista.map((profesional) => (
        profesional.propietarioId === id
          ? { ...profesional, propietarioId: actualizado.id, propietario: actualizado.nombre, cuentaGestionada: false }
          : profesional
      )));
      setClasificados((lista) => lista.map((clasificado) => (
        clasificado.vendedorId === id
          ? {
              ...clasificado,
              vendedorId: actualizado.id,
              propietarioId: actualizado.id,
              propietario: actualizado.nombre,
              vendedor: actualizado.nombre,
              cuentaGestionada: false,
            }
          : clasificado
      )));
      setAdmin((actual) => actual.usuarioId === id ? { ...actual, usuarioId: actualizado.id } : actual);
      void cargarDatosAdmin();
      setToast(actualizado.fusionada
        ? 'Gmail vinculado y cuentas fusionadas; se conservaron las publicaciones y reseñas.'
        : 'Gmail vinculado correctamente.');
      return true;
    } catch (error) {
      setToast(error?.status === 400
        ? 'Ingresá un correo válido.'
        : error?.message || 'No se pudo vincular el Gmail.');
      return false;
    }
  };

  const cambiarRolUsuarioAdmin = async (id, esAdmin) => {
    try {
      const actualizado = await api.cambiarRolAdmin(id, esAdmin);
      setUsuarios((lista) => lista.map((u) => u.id === id ? { ...u, ...actualizado } : u));
      setToast(esAdmin ? 'Permisos de administrador activados' : 'Permisos de administrador quitados');
      return true;
    } catch {
      setToast('No se pudo actualizar el rol');
      return false;
    }
  };

  const asignarPublicacionAdmin = async (clase, id, destino) => ejecutar(`asignar-${clase}-${id}`, async () => {
    try {
      const respuesta = clase === 'servicio'
        ? await api.asignarServicioAdmin(id, destino)
        : await api.asignarProductoAdmin(id, destino);
      const propietario = respuesta.usuario;
      if (propietario) {
        setUsuarios((lista) => lista.some((u) => u.id === propietario.id)
          ? lista.map((u) => u.id === propietario.id ? { ...u, ...propietario } : u)
          : [propietario, ...lista]);
      }
      if (clase === 'servicio') {
        setProfesionales((lista) => lista.map((p) => p.id === id
          ? { ...p, propietario: respuesta.propietario, propietarioId: respuesta.propietarioId }
          : p));
      } else {
        setClasificados((lista) => lista.map((c) => c.id === id
          ? {
              ...c,
              propietario: respuesta.vendedor,
              vendedor: respuesta.vendedor,
              vendedorId: respuesta.vendedorId,
              propietarioId: respuesta.vendedorId,
            }
          : c));
      }
      setToast('Publicación asociada al correo');
      return true;
    } catch (error) {
      setToast(error.status === 400 ? 'Ingresá un correo válido' : 'No se pudo asociar la publicación');
      return false;
    }
  });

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
    const suspendidosIds = new Set(usuarios.filter((u) => u.suspendido).map((u) => u.id));
    return (tabDatos === 'servicios' ? profesionales : clasificados)
      .filter((it) => {
        const propietarioId = it.propietarioId ?? it.vendedorId;
        const propietarioSuspendido = propietarioId != null
          ? suspendidosIds.has(propietarioId)
          : suspendidos.has(it.propietario ?? it.vendedor);
        return it.activo === true && !propietarioSuspendido;
      });
  }, [tabDatos, profesionales, clasificados, usuarios]);

  const cantidadPromos = useMemo(
    () => itemsTab.filter(tienePromocion).length,
    [itemsTab],
  );

  const patrociniosVisibles = patrocinios.filter((b) => b.activo !== false && (!b.vence || b.vence >= hoyLocal()));

  const filtrados = useMemo(() => {
    const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
    const base = itemsTab.filter((it) => {
      if (tabDatos === 'servicios' && soloPromos && !tienePromocion(it)) return false;
      if (categoriaSel && it.categoriaSlug !== categoriaSel) return false;
      if (palabras.length === 0) return true;
      const texto = textoBuscable(tabDatos, it, seccion);
      return palabras.every((w) => texto.includes(w));
    });
    return [...base].sort(tabDatos === 'servicios'
      ? (a, b) => Number(esProfesionalDestacado(b)) - Number(esProfesionalDestacado(a))
        || (b.promedio ?? 0) - (a.promedio ?? 0)
      : (a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
  }, [itemsTab, tabDatos, soloPromos, categoriaSel, busqueda, seccion]);

  const gruposServicios = useMemo(() => {
    if (tabDatos !== 'servicios' || categoriaSel) return [];

    const porCategoria = new Map();
    filtrados.forEach((profesional) => {
      const slug = profesional.categoriaSlug || 'sin-categoria';
      if (!porCategoria.has(slug)) {
        porCategoria.set(slug, {
          nombre: seccion.porSlug[slug]?.nombre || profesional.categoria || 'Otros servicios',
          icono: seccion.porSlug[slug]?.Icono,
          items: [],
        });
      }
      porCategoria.get(slug).items.push(profesional);
    });

    return [...porCategoria.entries()]
      .map(([slug, grupo]) => ({
        slug,
        nombre: grupo.nombre,
        icono: grupo.icono,
        tieneDestacado: grupo.items.some(esProfesionalDestacado),
        items: [...grupo.items].sort((a, b) => (
          Number(esProfesionalDestacado(b)) - Number(esProfesionalDestacado(a))
          || (b.promedio ?? 0) - (a.promedio ?? 0)
        )),
      }))
      .sort((a, b) => Number(b.tieneDestacado) - Number(a.tieneDestacado)
        || a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  }, [tabDatos, categoriaSel, filtrados, seccion]);

  const gruposServiciosVisibles = useMemo(() => {
    return gruposServicios.map((grupo, indice) => {
      const offset = gruposServicios.slice(0, indice)
        .reduce((cantidad, anterior) => cantidad + anterior.items.length, 0);
      const cantidadVisible = Math.max(0, Math.min(grupo.items.length, visibles - offset));
      const itemsVisibles = grupo.items.slice(0, cantidadVisible);
      return itemsVisibles.length ? { ...grupo, itemsVisibles } : null;
    }).filter(Boolean);
  }, [gruposServicios, visibles]);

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
  const agregarResena = async (id, { calificacion, texto }) => {
    try {
      const res = await api.agregarResena(id, { calificacion, texto });
      registrar(`Nueva reseña en ${profesionales.find((p) => p.id === id)?.nombre ?? 'un servicio'} (${calificacion}★)`);
      const textoLimpio = String(texto ?? '').trim();
      setProfesionales((lista) =>
        lista.map((p) => {
          if (p.id !== id) return p;
          const nueva = {
            id: res.id,
            nombre: res.nombre || usuario?.nombre || 'Vecino',
            calificacion,
            texto: textoLimpio,
            fecha: new Date().toISOString().slice(0, 10),
          };
          const previas = Array.isArray(p.comentarios)
            ? p.comentarios.filter((c) => c.id !== res.id)
            : [];
          return {
            ...p,
            promedio: res.promedio,
            totalVotos: res.totalVotos,
            comentarios: [nueva, ...previas],
          };
        })
      );
      setToast('Reseña publicada');
    } catch (err) {
      if (err.status === 401) setToast('Iniciá sesión para dejar una reseña.');
      else if (err.status === 403) setToast('No podés calificar tu propio servicio.');
      else if (err.status === 409) setToast('Ya dejaste una reseña en este servicio.');
      else setToast('No se pudo guardar la reseña.');
      throw err;
    }
  };

  /* ── Acciones del panel de administración ── */
  const alternarPremium = async (id) => {
    return ejecutar(`premium-${id}`, async () => {
      try {
        const res = await api.alternarPremium(id);
        const actualizarItem = (x) => (x.id === id
          ? {
              ...x,
              plan: res.plan,
              verificado: res.verificado,
              premiumHasta: res.premiumHasta ?? null,
              interesPremium: res.verificado ? false : x.interesPremium,
            }
          : x);
        setProfesionales((l) => l.map(actualizarItem));
        setServiciosPerfil((l) => l.map(actualizarItem));
        setToast(res.verificado ? 'Premium y verificado activados' : 'Premium quitado');
        cargarDatosAdmin();
      } catch {
        setToast('Error al actualizar el plan Premium');
      }
    });
  };

  const extenderBanner = async (id, payload) => {
    return ejecutar(`banner-${id}`, async () => {
      try {
        bloqueoSyncAdminHastaRef.current = Date.now() + 3000;
        const res = await api.extenderBanner(id, payload);
        setPatrocinios((prev) => {
          const actualizados = prev.map((b) =>
            String(b.id) === String(id) ? { ...b, ...(res || {}) } : b
          );
          guardarAdminCache({ usuarios, patrocinios: actualizados, registros });
          return actualizados;
        });
        const banner = patrocinios.find((b) => String(b.id) === String(id));
        const texto = `Suscripción de publicidad "${banner?.titulo || banner?.empresa || id}" actualizada`;
        registrar(texto);
        setToast(texto);
        return res;
      } catch (err) {
        setToast(err.message || 'No se pudo actualizar la publicidad');
        throw err;
      }
    });
  };

  const configurarPremium = async (id, payload) => {
    return ejecutar(`premium-${id}`, async () => {
      try {
        bloqueoSyncAdminHastaRef.current = Date.now() + 3000;
        const res = await api.configurarPremium(id, payload);
        const esCancelacion = payload?.accion === 'cancelar';
        const verificadoNuevo = res?.verificado !== undefined ? Boolean(res.verificado) : !esCancelacion;
        const planNuevo = res?.plan ?? (verificadoNuevo ? 'premium' : 'estandar');
        const hastaNuevo = res?.premiumHasta !== undefined ? res.premiumHasta : null;

        const actualizarItem = (x) =>
          String(x.id) === String(id)
            ? {
                ...x,
                ...(res || {}),
                plan: planNuevo,
                verificado: verificadoNuevo,
                premiumHasta: hastaNuevo,
                interesPremium: verificadoNuevo ? false : x.interesPremium,
              }
            : x;

        setProfesionales((l) => l.map(actualizarItem));
        setServiciosPerfil((l) => {
          const actualizados = l.map(actualizarItem);
          if (usuario?.id) {
            guardarPerfilCache(usuario.id, { servicios: actualizados, productos: productosPerfil });
          }
          return actualizados;
        });

        const prof =
          profesionales.find((p) => String(p.id) === String(id)) ||
          serviciosPerfil.find((p) => String(p.id) === String(id));
        const texto = `Suscripción de "${prof?.nombre || id}" actualizada (${verificadoNuevo ? 'Plan Profesional' : 'Estándar'})`;
        registrar(texto);
        setToast(texto);
        return res;
      } catch (err) {
        setToast(err.message || 'No se pudo actualizar el plan profesional');
        throw err;
      }
    });
  };

  const alternarSuspension = async (idUsuario) => {
    return ejecutar(`suspension-${idUsuario}`, async () => {
      try {
        const res = await api.alternarSuspension(idUsuario);
        setUsuarios((l) =>
          l.map((x) => (x.id === idUsuario ? { ...x, suspendido: res.suspendido } : x))
        );
        setToast(res.suspendido ? 'Cuenta suspendida: sus publicaciones se ocultaron' : 'Cuenta reactivada');
        cargarDatosAdmin();
        return true;
      } catch {
        setToast('Error al cambiar el estado de la cuenta');
        return false;
      }
    });
  };

  const eliminarResena = async (profId, comentarioId) => {
    return ejecutar(`resena-${profId}-${comentarioId}`, async () => {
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
    });
  };

  const alternarPatrocinio = async (id) => {
    return ejecutar(`banner-${id}`, async () => {
      try {
        const res = await api.alternarBanner(id);
        setPatrocinios((l) => l.map((x) => (x.id === id ? { ...x, activo: res.activo } : x)));
        setToast(res.activo ? 'Patrocinio activado' : 'Patrocinio pausado');
        cargarDatosAdmin();
      } catch {
        setToast('Error al cambiar el estado del patrocinio');
      }
    });
  };

  const guardarPatrocinio = async (v, id) => {
    try {
      const guardado = id != null ? await api.editarBanner(id, v) : await api.crearBanner(v);
      if (id != null) setPatrocinios((l) => l.map((x) => (x.id === id ? guardado : x)));
      else setPatrocinios((l) => [...l, guardado]);
      setToast(id != null ? 'Patrocinio actualizado' : 'Patrocinio agregado');
      cargarDatosAdmin();
      return true;
    } catch {
      setToast('Error al guardar el patrocinio');
      return false;
    }
  };

  const reordenarPatrocinios = (ids) => ejecutar('orden-patrocinios', async () => {
    try {
      const ordenados = await api.reordenarBannersAdmin(ids);
      setPatrocinios(ordenados);
      setToast('Orden de publicidades actualizado');
      void cargarDatosAdmin();
    } catch (error) {
      setToast(error?.message || 'No se pudo guardar el orden de las publicidades');
    }
  });

  const guardarPromocionProfesionalAdmin = (id, datos) => ejecutar(`promo-profesional-${id}`, async () => {
    try {
      const promocionActualizada = await api.actualizarPromocionProfesionalAdmin(id, datos);
      setProfesionales((lista) => lista.map((profesional) => (
        profesional.id === id ? { ...profesional, ...promocionActualizada } : profesional
      )));
      setServiciosPerfil((lista) => lista.map((profesional) => (
        profesional.id === id ? { ...profesional, ...promocionActualizada } : profesional
      )));
      setToast('Promoción actualizada');
      void cargarDatosAdmin();
      return true;
    } catch (error) {
      setToast(error?.message || 'No se pudo actualizar la promoción');
      return false;
    }
  });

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

  const actualizarCategorias = (categorias) => {
    const lista = Array.isArray(categorias) && categorias.length > 0 ? categorias : CATEGORIAS_BASE;
    revisionCategoriasRef.current += 1;
    guardarCategoriasCache(lista);
    setCategoriasAdmin((actuales) => categoriasIguales(actuales, lista) ? actuales : lista);
    setCategoriasPublicas((actuales) => categoriasIguales(actuales, lista) ? actuales : lista);
    const slugsServicios = new Set(lista
      .filter((categoria) => categoria.activa !== false
        && ['SERVICIO', 'AMBOS'].includes(categoria.contexto))
      .map((categoria) => categoria.slug));
    const slugsProductos = new Set(lista
      .filter((categoria) => categoria.activa !== false
        && ['PRODUCTO', 'AMBOS'].includes(categoria.contexto))
      .map((categoria) => categoria.slug));
    setFiltros((actuales) => ({
      servicios: {
        ...actuales.servicios,
        categoria: slugsServicios.has(actuales.servicios.categoria) ? actuales.servicios.categoria : null,
      },
      clasificados: {
        ...actuales.clasificados,
        categoria: slugsProductos.has(actuales.clasificados.categoria) ? actuales.clasificados.categoria : null,
      },
    }));
  };

  const guardarCategoria = async (datos, id) => {
    try {
      const categorias = id == null
        ? await api.crearCategoriaAdmin(datos)
        : await api.editarCategoriaAdmin(id, datos);
      actualizarCategorias(categorias);
      setToast(id == null ? 'Categoría creada' : 'Categoría actualizada');
      return true;
    } catch (error) {
      setToast(error.message || 'No se pudo guardar la categoría');
      return false;
    }
  };

  const reordenarCategorias = async (contexto, ids) => {
    try {
      const categorias = await api.reordenarCategoriasAdmin(contexto, ids);
      return categorias;
    } catch (error) {
      setToast(`Error al reordenar las categorías: ${error.message || 'No se pudo guardar el nuevo orden.'}`);
      throw error;
    }
  };
  const confirmarOrdenCategorias = (categorias) => {
    actualizarCategorias(categorias);
    setToast('Orden de categorías actualizado');
  };

  const eliminarCategoria = async (id, destinoId) => {
    try {
      const categorias = await api.eliminarCategoriaAdmin(id, destinoId);
      actualizarCategorias(categorias);
      setToast('Categoría eliminada');
      return true;
    } catch (error) {
      setToast(`Error al eliminar la categoría: ${error.message || 'No se pudo completar la operación.'}`);
      return false;
    }
  };

  const actualizarSubcategoriaAdmin = async (operacion, mensajeError) => {
    try {
      const categorias = await operacion();
      actualizarCategorias(categorias);
      setToast('Subcategoría actualizada');
      return true;
    } catch (error) {
      setToast(`Error: ${error.message || mensajeError}`);
      return false;
    }
  };
  const renombrarSubcategoria = (id, nombreActual, nombreNuevo) => actualizarSubcategoriaAdmin(
    () => api.renombrarSubcategoriaAdmin(id, nombreActual, nombreNuevo),
    'No se pudo renombrar la subcategoría.'
  );
  const convertirSubcategoria = (id, nombre, icono) => actualizarSubcategoriaAdmin(
    () => api.convertirSubcategoriaAdmin(id, nombre, icono),
    'No se pudo convertir la subcategoría.'
  );
  const quitarSubcategoria = (id, nombre) => actualizarSubcategoriaAdmin(
    () => api.quitarSubcategoriaAdmin(id, nombre),
    'No se pudo quitar la subcategoría.'
  );

  const actualizarContenidoCategoria = async (operacion, mensaje) => {
    try {
      const categorias = await operacion();
      actualizarCategorias(categorias);
      setToast(mensaje);
      return true;
    } catch (error) {
      setToast(`Error: ${error.message || mensaje}`);
      return false;
    }
  };
  const editarContenidoCategoria = (categoriaId, tipo, publicacionId, titulo, subcategoria) =>
    actualizarContenidoCategoria(
      () => api.editarContenidoCategoriaAdmin(categoriaId, tipo, publicacionId, titulo, subcategoria),
      'Publicación actualizada'
    );
  const moverContenidoCategoria = (categoriaId, tipo, publicacionId, destinoId, destinoNombre, icono) =>
    actualizarContenidoCategoria(
      () => api.moverContenidoCategoriaAdmin(categoriaId, tipo, publicacionId, destinoId, destinoNombre, icono),
      'Publicación movida a otra categoría'
    );
  const eliminarContenidoCategoria = (categoriaId, tipo, publicacionId) =>
    actualizarContenidoCategoria(
      () => api.eliminarContenidoCategoriaAdmin(categoriaId, tipo, publicacionId),
      'Publicación eliminada'
    );

  const guardarPlanes = async (datos) => {
    try {
      const guardados = await api.actualizarPlanesAdmin(datos);
      aplicarPlanes(guardados);
      setToast('Configuración comercial guardada');
      return true;
    } catch (error) {
      setToast(error.message || 'No se pudieron guardar los planes');
      return false;
    }
  };

  const accionesAdmin = {
    estaProcesando,
    alternarActivo, 
    alternarPremium, 
    configurarPremium,
    extenderBanner, eliminar: eliminarPublicacion,
    editar: (clase, id) => abrirDesdeAdmin(clase === 'servicio' ? 'form-servicio' : 'form-producto', id),
    nuevoServicio: () => abrirDesdeAdmin('form-servicio'),
    nuevoProducto: () => abrirDesdeAdmin('form-producto'),
    nuevoServicioPerfil: (usuarioId) => {
      setAdmin((actual) => ({ ...actual, usuarioId }));
      abrirDesdeAdmin('form-servicio');
    },
    nuevoProductoPerfil: (usuarioId) => {
      setAdmin((actual) => ({ ...actual, usuarioId }));
      abrirDesdeAdmin('form-producto');
    },
    crearCuenta: crearCuentaAdmin,
    editarUsuario: editarUsuarioAdmin,
    vincularGmail: vincularGmailAdmin,
    cambiarRolUsuario: cambiarRolUsuarioAdmin,
    asignarPublicacion: asignarPublicacionAdmin,
    suspender: alternarSuspension, eliminarResena,
    alternarPatrocinio, guardarPatrocinio, reordenarPatrocinios,
    guardarPromocionProfesional: guardarPromocionProfesionalAdmin,
    guardarFarmacia, guardarColectivos, guardarSos,
    guardarPlanes,
    guardarCategoria, reordenarCategorias, eliminarCategoria,
    renombrarSubcategoria, convertirSubcategoria, quitarSubcategoria,
    obtenerContenidoCategoria: (id) => api.obtenerContenidoCategoriaAdmin(id),
    editarContenidoCategoria, moverContenidoCategoria, eliminarContenidoCategoria,
    actualizarCategorias, confirmarOrdenCategorias,
  };
  const datosAdmin = {
    usuarios, profesionales, clasificados, patrocinios, registros, farmacia, colectivos, emergencias,
    planes,
    categorias: categoriasAdmin,
    hoy: hoyLocal(), nombreCategoria: (slug) => (
      seccionesCatalogo.servicios.porSlug[slug]?.nombre
      ?? profesionales.find((p) => p.categoriaSlug === slug)?.categoria
      ?? clasificados.find((c) => c.categoriaSlug === slug)?.categoria
      ?? ''
    ),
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
        <AvisoWebView whatsapp={planes?.whatsappVentas} className="mb-3 mt-3" />
        {tipo !== 'admin' && <NotificacionToast mensaje={toast} />}
        {tipo === 'categorias' && (
          <VistaCategorias grupos={seccion.grupos} conteos={conteos} seleccionada={categoriaSel}
                           unidad={seccion.unidad} onElegir={elegirDesdeTodas} onVolver={volver} />
        )}
        {tipo === 'admin' && (
          <PanelAdmin estado={admin} onEstado={cambiarEstadoAdmin} datos={datosAdmin} acciones={accionesAdmin}
                      aviso={toast} revisionSocket={revisionSocket} onVolver={() => setVistaActual(null)} />
        )}
        {tipo === 'form-servicio' && (
        <FormularioServicio
          grupos={seccionesCatalogo.servicios.grupos}
          planes={planes}
          inicial={inicial}
          usuario={usuario}
          onVerPlanes={() => setPlanesAbierto(true)}
          onCancelar={volver}
          onVolverTipo={!inicial && !usuario?.esAdmin
            ? () => { volver(); setPublicarAbierto(true); }
            : undefined}
          onGuardar={(v) => guardarServicio(v, id)}
        />
      )}
        {tipo === 'form-producto' && (
          <FormularioProducto grupos={seccionesCatalogo.clasificados.grupos} inicial={inicial}
                              onCancelar={volver}
                              onVolverTipo={!inicial && !usuario?.esAdmin
                                ? () => { volver(); setPublicarAbierto(true); }
                                : undefined}
                              onGuardar={(v) => guardarProducto(v, id)} />
        )}
        {['profesional', 'clasificado', 'publicidad'].includes(tipo) && (
          <DetalleVista
            tipo={tipo}
            datos={datosVista}
            bannerOrigen={tipo === 'profesional'
              ? (vistaActual.bannerOrigen?.modoApertura !== 'vitrina'
                ? vistaActual.bannerOrigen
                : null) ?? patrocinios.find((banner) => (
                  banner.modoApertura !== 'vitrina'
                  && Number(banner.profesionalId) === Number(id)
                )) ?? null
              : null}
            vitrinaAsociada={tipo === 'profesional'
              ? (vistaActual.bannerOrigen?.modoApertura === 'vitrina'
                ? vistaActual.bannerOrigen
                : null) ?? patrocinios.find((banner) => (
                  banner.modoApertura === 'vitrina'
                  && Number(banner.profesionalId) === Number(id)
                )) ?? null
              : null}
            onVolver={volver}
            onResena={agregarResena}
            usuario={usuario}
            onIniciarSesion={() => irAPerfil('Iniciá sesión para dejar una reseña.')}
            onVerPerfil={(banner) => {
              const profesionalId = Number(banner.profesionalId);
              if (Number.isFinite(profesionalId)) abrir('profesional', profesionalId, banner);
            }}
            onVerVitrina={(banner) => abrir('publicidad', banner.id)}
          />
        )}
        {planesAbierto && (
          <ModalPlanes planes={planes} onCerrar={() => setPlanesAbierto(false)} />
        )}
      </>
    );
  }

  /* ── Home ── */
  const hayBusqueda = busqueda.trim().length > 0;
  const esServicios = tabDatos === 'servicios';
  const renderServicio = (item) => {
    const profesional = conCategoria('servicios', item, seccionesCatalogo);
    return (
      <TarjetaProfesional profesional={profesional} onAbrir={(p) => abrir('profesional', p.id)} />
    );
  };

  const TABS_DESLIZABLES = ['servicios', 'clasificados', 'perfil'];

  const alIniciarToqueTab = (e) => {
    if (enOtraVista || publicarAbierto || panel || planesAbierto || e.touches.length !== 1) {
      toqueTabInicio.current = null;
      return;
    }
    if (e.target instanceof Element && e.target.closest('input, textarea, select, .overflow-x-auto, [data-sin-swipe]')) {
      toqueTabInicio.current = null;
      return;
    }
    toqueTabInicio.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const alTerminarToqueTab = (e) => {
    const inicio = toqueTabInicio.current;
    toqueTabInicio.current = null;
    if (!inicio || e.changedTouches.length !== 1) return;

    const dx = e.changedTouches[0].clientX - inicio.x;
    const dy = e.changedTouches[0].clientY - inicio.y;
    if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.6) return;

    const indiceActual = TABS_DESLIZABLES.indexOf(tabActivo);
    if (indiceActual < 0) return;
    const siguienteIndice = dx < 0 ? indiceActual + 1 : indiceActual - 1;
    if (siguienteIndice >= 0 && siguienteIndice < TABS_DESLIZABLES.length) {
      cambiarTab(TABS_DESLIZABLES[siguienteIndice]);
    }
  };

  return (
    <div
        onTouchStart={alIniciarToqueTab}
        onTouchEnd={alTerminarToqueTab}
        className={`fondo-principal min-h-screen text-slate-900 ${
          tabActivo === 'servicios' ? 'fondo-servicios' : tabActivo === 'clasificados' ? 'fondo-clasificados' : ''
        }`}
      >
      <header className="fixed top-0 z-50 w-full border-b border-slate-200/70 bg-white/85 backdrop-blur-md md:sticky">
        <div className="mx-auto flex h-16 max-w-md items-center justify-between gap-2 px-3 sm:px-4 md:max-w-6xl md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <img src="/icono.png?v=3" alt="" className="h-9 w-9 shrink-0 object-contain" />
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">Red Trejo</h1>
          </div>
          <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
            {[
              ['servicios', 'Servicios'],
              ['clasificados', 'Compra / Venta'],
              ['perfil', 'Perfil'],
            ].map(([tab, etiqueta]) => {
              const activa = tabActivo === tab;
              return (
                <button key={tab} type="button" onClick={() => cambiarTab(tab)} aria-current={activa ? 'page' : undefined}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                          activa ? 'bg-rose-50 text-rose-600' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                        }`}>
                  {etiqueta}
                </button>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={alPublicar}
                    className="hidden items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-rose-600/25 transition hover:bg-rose-700 md:inline-flex">
              <span aria-hidden className="text-lg leading-none">+</span> Publicar
            </button>
            {planes.mostrarColectivos !== false && (
              <button type="button" onClick={() => setPanel('colectivos')} aria-label="Horarios de colectivos"
                      className="hidden h-10 w-10 place-items-center rounded-xl border border-slate-200/80 bg-slate-100/90 text-slate-700 transition hover:bg-slate-200/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 md:grid">
                <Bus size={19} aria-hidden />
              </button>
            )}
            {planes.mostrarSos !== false && (
              <button type="button" onClick={() => setPanel('sos')} aria-label="Teléfonos de emergencia"
                      className="hidden h-10 w-10 place-items-center rounded-xl border border-rose-200/80 bg-rose-50/90 text-rose-600 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600 md:grid">
                <Siren size={19} aria-hidden />
              </button>
            )}
            <div className="flex shrink-0 items-center gap-2 md:hidden">
              {planes.mostrarColectivos !== false && (
                <button type="button" onClick={() => setPanel('colectivos')} aria-label="Horarios de colectivos"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200/80 bg-slate-100/90 text-slate-700 transition hover:bg-slate-200/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                  <Bus size={19} aria-hidden />
                </button>
              )}
              {planes.mostrarSos !== false && (
                <button type="button" onClick={() => setPanel('sos')} aria-label="Teléfonos de emergencia"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-rose-200/80 bg-rose-50/90 text-rose-600 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600">
                  <Siren size={19} aria-hidden />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-md pb-28 pt-16 md:max-w-6xl md:px-6 md:pb-12 md:pt-6">
        <AvisoWebView whatsapp={planes?.whatsappVentas} className="mb-3 mt-2" />
        {esPerfil ? (
          <VistaPerfil usuario={usuario} aviso={avisoPerfil} servicios={filasServicios} productos={filasProductos} planes={planes} instalacion={instalacionPwa}
                       estadoCarga={estadoCargaPerfil} errorCarga={errorPerfil}
                       onLogin={iniciarSesion} onLogout={cerrarSesion}
                       onEditar={editarPublicacion} onEliminar={eliminarPublicacion} onAlternar={alternarActivo}
                       onVerFicha={(clase, id) => abrir(clase === 'servicio' ? 'profesional' : 'clasificado', id)}
                       onPublicar={() => setPublicarAbierto(true)}
                       onReintentarCarga={() => {
                         setEstadoCargaPerfil('cargando');
                         setErrorPerfil('');
                         setRevisionCargaPerfil((revision) => revision + 1);
                       }}
                       estaProcesando={estaProcesando}
                       onMejorarPremium={() => setPlanesAbierto(true)}
                       onAbrirAdmin={usuario?.esAdmin ? abrirAdmin : undefined} />
        ) : cargando ? (
          <EsqueletoInicio
            esServicios={esServicios}
            mostrarAnuncio={cargandoBanners || patrociniosVisibles.length > 0}
          />
        ) : (
          <>
            <CarruselPatrocinios
              banners={patrociniosVisibles}
              onAbrir={(banner) => {
                const profesionalId = Number(banner.profesionalId);
                if (banner.modoApertura === 'vitrina') {
                  abrir('publicidad', banner.id);
                } else if (banner.profesionalId != null && Number.isFinite(profesionalId)) {
                  abrir('profesional', profesionalId, banner);
                } else {
                  abrir('publicidad', banner.id);
                }
              }}
            />
            <div className="flex justify-end px-4 pt-1.5">
              <button
                type="button"
                onClick={() => setPlanesAbierto(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"
              >
                Anunciá tu comercio · <span className="font-semibold text-slate-700 hover:text-rose-600">Ver planes</span>
              </button>
            </div>
            <Buscador valor={busqueda} onCambio={cambiarBusqueda} placeholder={seccion.placeholder} />
            {esServicios && (
              <nav aria-label="Filtros de promociones" className="px-4 pt-3">
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  <button
                    type="button"
                    aria-pressed={soloPromos}
                    onClick={() => {
                      setSoloPromos((actual) => !actual);
                      setVisibles(POR_PAGINA);
                    }}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600 ${
                      soloPromos
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:text-rose-700'
                    }`}
                  >
                    <Tag size={15} aria-hidden />
                    Promos
                    <span className={`rounded-full px-1.5 py-0.5 text-xs ${
                      soloPromos ? 'bg-white/80' : 'bg-slate-100'
                    }`}>
                      {cantidadPromos}
                    </span>
                  </button>
                </div>
              </nav>
            )}
            <GrillaPopulares populares={seccion.populares} seleccionada={categoriaSel}
                             onSeleccionar={seleccionar} onVerTodas={() => abrir('categorias')} />

            <main>
              <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-5">
                <h2 className="text-base font-semibold text-slate-900" aria-live="polite">
                  {categoriaSel
                    ? `Mostrando: ${seccion.porSlug[categoriaSel]?.nombre ?? ''}`
                    : esServicios && soloPromos ? 'Servicios con promoción' : seccion.tituloTodos}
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

              <>
                  {esServicios && !categoriaSel ? (
                    <ul className="space-y-6 px-4">
                      {gruposServiciosVisibles.map((grupo) => {
                        const Icono = iconoCategoria(grupo.icono, grupo.nombre);
                        return (
                          <li key={grupo.slug}>
                            <h3 className="sticky top-16 z-20 mb-3 flex min-w-0 items-center gap-2.5 border-b border-slate-200 bg-white/95 px-1 py-3 backdrop-blur-sm">
                              <Icono size={17} aria-hidden className="shrink-0 text-rose-600" />
                              <span className="min-w-0 max-w-[65%] truncate text-sm font-semibold text-slate-800">{grupo.nombre}</span>
                              <span aria-hidden className="h-px min-w-3 flex-1 bg-slate-200" />
                              <span aria-label={`${grupo.items.length} ${grupo.items.length === 1 ? 'publicación' : 'publicaciones'}`}
                                    className="shrink-0 text-xs font-medium tabular-nums text-slate-500">
                                {grupo.items.length} <span className="hidden sm:inline">{grupo.items.length === 1 ? 'publicación' : 'publicaciones'}</span>
                              </span>
                            </h3>
                            <ul className="space-y-3 md:grid md:grid-cols-2 md:gap-5 md:space-y-0 lg:grid-cols-3">
                              {grupo.itemsVisibles.map((item) => (
                                <li key={item.id}>{renderServicio(item)}</li>
                              ))}
                            </ul>
                          </li>
                        );
                      })}
                      {hayMas && <li ref={centinela} aria-hidden className="h-8" />}
                    </ul>
                  ) : (
                    <ul className={esServicios
                      ? 'space-y-3 px-4 md:grid md:grid-cols-2 md:gap-5 md:space-y-0 lg:grid-cols-3'
                      : 'grid grid-cols-2 gap-3 px-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3'}>
                      {filtrados.slice(0, visibles).map((item) => (
                        <li key={item.id}>
                          {esServicios
                            ? renderServicio(item)
                            : <TarjetaClasificado clasificado={conCategoria('clasificados', item, seccionesCatalogo)} onAbrir={(c) => abrir('clasificado', c.id)} />}
                        </li>
                      ))}
                      {hayMas && <li ref={centinela} aria-hidden className="col-span-2 h-8" />}
                    </ul>
                  )}

                  {filtrados.length === 0 && (
                    <p className="mx-4 rounded-xl border border-gray-200 bg-white p-5 text-center text-slate-700">
                      {hayBusqueda
                        ? 'No encontramos resultados con esa búsqueda. Probá con otra palabra o mirá "Ver todas".'
                        : seccion.vacioCategoria}
                    </p>
                  )}
              </>

              {esServicios && !hayBusqueda && !categoriaSel && !cargando && profesionales.length < 3 && (
                <section className="mx-4 mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h2 className="text-base font-bold text-slate-900">
                    ¿Ofrecés un servicio o tenés un comercio en Obispo Trejo?
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    Publicá tu oficio gratis para que los vecinos te encuentren rápido o conocé los planes para destacar tu perfil arriba de todo.
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPublicarAbierto(true)}
                      className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
                    >
                      Publicar gratis
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanesAbierto(true)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Ver planes
                    </button>
                  </div>
                </section>
              )}
            </main>
          </>
        )}
      </div>

      <NotificacionToast mensaje={toast} />

      <BarraInferior tabActivo={tabActivo} onTab={cambiarTab} onPublicar={alPublicar} />

      {publicarAbierto && <HojaPublicar onElegir={elegirTipo} onCerrar={() => setPublicarAbierto(false)} />}
      {panel === 'colectivos' && (
        <Hoja titulo="Horarios de colectivos" subtitulo="Servicios para llegar y salir del pueblo"
              Icono={Bus} tono="azul" onCerrar={() => setPanel(null)}>
          <ColectivosContenido colectivos={colectivos} />
        </Hoja>
      )}
      {panel === 'sos' && (
        <Hoja titulo="Emergencias" subtitulo="Teléfonos útiles para pedir ayuda"
              Icono={Siren} tono="rose" onCerrar={() => setPanel(null)}>
          <SosContenido emergencias={emergencias} />
        </Hoja>
      )}
      {planesAbierto && (
        <ModalPlanes planes={planes} onCerrar={() => setPlanesAbierto(false)} />
      )}
    </div>
  );
}