// src/pages/Home.jsx
import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bus, Siren } from 'lucide-react';
import { api } from '../services/api';
import { BarraInferior, Buscador, GrillaPopulares, HojaPublicar } from '../components/common/ControlesHome';
import NotificacionToast from '../components/common/NotificacionToast';
import TarjetaProfesional from '../components/servicios/TarjetaProfesional';
import TarjetaClasificado from '../components/clasificados/TarjetaClasificado';
import DetalleVista from '../components/common/DetalleVista';
import VistaCategorias from '../components/common/VistaCategorias';
import CarruselPatrocinios from '../components/banners/CarruselPatrocinios';
import { Hoja, ColectivosContenido, SosContenido } from '../components/pueblo/ModalesPueblo';
import { formatearPrecio } from '../utils/formatos';
import {
  POR_PAGINA, SECCIONES, conCategoria, hoyLocal,
  mensajeGuardado, normalizar, textoBuscable,
} from '../utils/catalogo';
import { separarRubroDelTitulo } from '../utils/textoPublicacion';
import { useEstadoCarga } from '../hooks/useEstadoCarga';
import useDatosRedTrejo from '../hooks/useDatosRedTrejo';
import useHistorialNavegacion from '../hooks/useHistorialNavegacion';
import VistaPerfil from '../components/perfil/VistaPerfil';
import PanelAdmin from '../components/admin/PanelAdmin';
import { FormularioServicio, FormularioProducto } from '../components/servicios/FormulariosPublicacion';

const esProfesionalDestacado = (profesional) => (
  profesional?.verificado === true || profesional?.plan === 'premium'
);

export default function Home() {
  const { estaProcesando, ejecutar } = useEstadoCarga();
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
  const [serviciosPerfil, setServiciosPerfil] = useState([]);
  const [productosPerfil, setProductosPerfil] = useState([]);
  const {
    cargando, profesionales, setProfesionales, clasificados, setClasificados,
    patrocinios, setPatrocinios, farmacia, setFarmacia, colectivos,
    setColectivos, emergencias, setEmergencias,
  } = useDatosRedTrejo({ onError: () => setToast('No se pudo conectar con el servidor Java') });
  const [filtros, setFiltros] = useState({
    servicios: { categoria: null, busqueda: '' },
    clasificados: { categoria: null, busqueda: '' },
  });
  const [visibles, setVisibles] = useState(POR_PAGINA);
  // Estado de la plataforma
  const [volverA, setVolverA] = useState(null);
  const [admin, setAdmin] = useState({ tab: 'usuarios', usuarioId: null, busqueda: '' });
  const [usuarios, setUsuarios] = useState([]);
  const [registros, setRegistros] = useState([]);
  const centinela = useRef(null);
  const scrollGuardado = useRef(0);
  const scrollAdmin = useRef(0);
  const enlaceDirectoProcesado = useRef(false);

  useEffect(() => {
    let vigente = true;
    const token = localStorage.getItem('redtrejo_token');
    if (!usuario?.id || !token) return undefined;

    api.obtenerPerfil()
      .then((perfil) => {
        if (!vigente) return;
        if (!Array.isArray(perfil.servicios) || !Array.isArray(perfil.productos)) return;
        setServiciosPerfil(perfil.servicios.map((p) => ({
          ...p,
          disponibilidad: typeof p.disponibilidad === 'string' ? JSON.parse(p.disponibilidad) : p.disponibilidad,
        })));
        setProductosPerfil(perfil.productos);
      })
      .catch((err) => {
        console.error('Error cargando publicaciones del perfil:', err);
        if (vigente) setToast('No se pudieron cargar tus publicaciones');
      });

    return () => { vigente = false; };
  }, [usuario]);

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

    const producto = productoId
      ? clasificados.find((item) => String(item.id) === productoId)
      : null;
    const servicio = !producto && servicioId
      ? profesionales.find((item) => String(item.id) === servicioId)
      : null;

    enlaceDirectoProcesado.current = true;
    if (producto) {
      startTransition(() => abrirEnlaceDirecto('clasificado', producto));
    } else if (servicio) {
      startTransition(() => abrirEnlaceDirecto('profesional', servicio));
    } else {
      parametros.delete('producto');
      parametros.delete('servicio');
      const busqueda = parametros.toString();
      const url = `${window.location.pathname}${busqueda ? `?${busqueda}` : ''}${window.location.hash}`;
      window.history.replaceState(window.history.state, '', url);
    }
  }, [cargando, clasificados, profesionales]);

  useLayoutEffect(() => {
    if (!enlaceDirectoProcesado.current) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('producto');
    url.searchParams.delete('servicio');
    if (vistaActual?.tipo === 'clasificado') {
      url.searchParams.set('producto', String(vistaActual.id));
    } else if (vistaActual?.tipo === 'profesional') {
      url.searchParams.set('servicio', String(vistaActual.id));
    }
    const busqueda = url.searchParams.toString();
    const siguienteUrl = `${url.pathname}${busqueda ? `?${busqueda}` : ''}${url.hash}`;
    const actualUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (siguienteUrl !== actualUrl) {
      window.history.replaceState(window.history.state, '', siguienteUrl);
    }
  }, [vistaActual]);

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
    if (tipo === 'form-servicio') {
      return id == null ? {} : (profesionales.find((x) => x.id === id) ?? serviciosPerfil.find((x) => x.id === id) ?? null);
    }
    if (tipo === 'form-producto') {
      return id == null ? {} : (clasificados.find((x) => x.id === id) ?? productosPerfil.find((x) => x.id === id) ?? null);
    }
    if (tipo === 'publicidad') return patrocinios.find((x) => x.id === id) ?? null;
    if (tipo === 'clasificado') {
      const c = clasificados.find((x) => x.id === id);
      return c ? conCategoria('clasificados', c) : null;
    }
    const p = profesionales.find((x) => x.id === id);
    return p ? conCategoria('servicios', p) : null;
  }, [vistaActual, profesionales, clasificados, patrocinios, serviciosPerfil, productosPerfil]);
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
      fotos: v.foto ? [v.foto] : [],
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
        fotos: v.foto ? [v.foto] : guardado.fotos ?? [],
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
      const cat = SECCIONES.servicios.porSlug[p.categoriaSlug];
      const titulo = separarRubroDelTitulo(p.nombre);
      return { id: p.id, titulo: titulo.titulo || 'Sin nombre', detalle: titulo.rubro || cat?.nombre || p.categoria || '',
               imagen: Array.isArray(p.fotos) ? p.fotos[0] : undefined, Icono: cat?.Icono, esGratis: p.plan !== 'premium',
               activo: p.activo === true };
    })),
  [usuario, serviciosPerfil]);

  const filasProductos = useMemo(() => (!usuario ? [] : productosPerfil
    .map((c) => {
      const titulo = separarRubroDelTitulo(c.titulo);
      return { id: c.id, titulo: titulo.titulo || 'Sin título',
                   detalle: `${titulo.rubro ? `${titulo.rubro} · ` : ''}${formatearPrecio(c.precio)}${c.estado ? ` · ${c.estado === 'nuevo' ? 'Nuevo' : 'Usado'}` : ''}`,
                   imagen: c.imagen ?? (Array.isArray(c.fotos) ? c.fotos[0] : undefined),
                   Icono: SECCIONES.clasificados.porSlug[c.categoriaSlug]?.Icono, activo: c.activo === true };
    })),
  [usuario, productosPerfil]);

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
      setToast('Cuenta lista para iniciar sesión con Google');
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
      ? (a, b) => Number(esProfesionalDestacado(b)) - Number(esProfesionalDestacado(a))
        || (b.promedio ?? 0) - (a.promedio ?? 0)
      : (a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
  }, [itemsTab, tabDatos, categoriaSel, busqueda]);

  const gruposServicios = useMemo(() => {
    if (tabDatos !== 'servicios' || categoriaSel) return [];

    const porCategoria = new Map();
    filtrados.forEach((profesional) => {
      const slug = profesional.categoriaSlug || 'sin-categoria';
      if (!porCategoria.has(slug)) {
        porCategoria.set(slug, {
          nombre: seccion.porSlug[slug]?.nombre || profesional.categoria || 'Otros servicios',
          items: [],
        });
      }
      porCategoria.get(slug).items.push(profesional);
    });

    return [...porCategoria.entries()]
      .map(([slug, grupo]) => ({
        slug,
        nombre: grupo.nombre,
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
      setProfesionales((lista) =>
        lista.map((p) => {
          if (p.id !== id) return p;
          const nueva = {
            id: res.id,
            nombre: res.nombre || usuario?.nombre || 'Vecino',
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
        setProfesionales((l) =>
          l.map((x) => (x.id === id ? { ...x, plan: res.plan, verificado: res.verificado } : x))
        );
        setToast(res.verificado ? 'Premium y verificado activados' : 'Premium quitado');
        cargarDatosAdmin();
      } catch {
        setToast('Error al actualizar el plan Premium');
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
    estaProcesando,
    alternarActivo, alternarPremium, eliminar: eliminarPublicacion,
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
    cambiarRolUsuario: cambiarRolUsuarioAdmin,
    asignarPublicacion: asignarPublicacionAdmin,
    suspender: alternarSuspension, eliminarResena,
    alternarPatrocinio, guardarPatrocinio,
    guardarFarmacia, guardarColectivos, guardarSos,
  };
  const datosAdmin = {
    usuarios, profesionales, clasificados, patrocinios, registros, farmacia, colectivos, emergencias,
    hoy: hoyLocal(), nombreCategoria: (slug) => (
      SECCIONES.servicios.porSlug[slug]?.nombre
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
        {tipo !== 'admin' && <NotificacionToast mensaje={toast} />}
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
  const renderServicio = (item) => (
    <TarjetaProfesional profesional={conCategoria('servicios', item)} onAbrir={(p) => abrir('profesional', p.id)} />
  );

  return (
    <div className={`fondo-principal min-h-screen text-slate-900 ${
      tabActivo === 'servicios' ? 'fondo-servicios'
        : tabActivo === 'clasificados' ? 'fondo-clasificados' : ''
    }`}>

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
            <button type="button" onClick={() => setPanel('colectivos')} aria-label="Horarios de colectivos"
                    className="hidden h-10 w-10 place-items-center rounded-xl border border-slate-200/80 bg-slate-100/90 text-slate-700 transition hover:bg-slate-200/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 md:grid">
              <Bus size={19} aria-hidden />
            </button>
            <button type="button" onClick={() => setPanel('sos')} aria-label="Teléfonos de emergencia"
                    className="hidden h-10 w-10 place-items-center rounded-xl border border-rose-200/80 bg-rose-50/90 text-rose-600 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600 md:grid">
              <Siren size={19} aria-hidden />
            </button>
            <div className="flex shrink-0 items-center gap-2 md:hidden">
              <button type="button" onClick={() => setPanel('colectivos')} aria-label="Horarios de colectivos"
                      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200/80 bg-slate-100/90 text-slate-700 transition hover:bg-slate-200/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                <Bus size={19} aria-hidden />
              </button>
              <button type="button" onClick={() => setPanel('sos')} aria-label="Teléfonos de emergencia"
                      className="grid h-10 w-10 place-items-center rounded-xl border border-rose-200/80 bg-rose-50/90 text-rose-600 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600">
                <Siren size={19} aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-md pb-28 pt-16 md:max-w-6xl md:px-6 md:pb-12 md:pt-6">
        {esPerfil ? (
          <VistaPerfil usuario={usuario} aviso={avisoPerfil} servicios={filasServicios} productos={filasProductos}
                       onLogin={iniciarSesion} onLogout={cerrarSesion}
                       onEditar={editarPublicacion} onEliminar={eliminarPublicacion} onAlternar={alternarActivo}
                       estaProcesando={estaProcesando}
                       onMejorarPremium={() => setToast('Los planes Premium estarán disponibles pronto')}
                       onAbrirAdmin={usuario?.esAdmin ? abrirAdmin : undefined} />
        ) : (
          <>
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

              {cargando && filtrados.length === 0 ? (
                <ul aria-label="Cargando publicaciones" className={esServicios
                  ? 'space-y-2 px-4 md:grid md:grid-cols-2 md:gap-5 md:space-y-0 lg:grid-cols-3'
                  : 'grid grid-cols-2 gap-3 px-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3'}>
                  {[1, 2, 3, 4].map((n) => (
                    <li key={n} className={`animate-pulse rounded-2xl border border-gray-200 bg-white p-4 ${esServicios ? 'h-14' : 'h-56'}`}>
                      <div className="h-4 w-2/3 rounded bg-gray-200" />
                      {!esServicios && <div className="mt-3 h-3 w-1/2 rounded bg-gray-200" />}
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  {esServicios && !categoriaSel ? (
                    <ul className="space-y-6 px-4">
                      {gruposServiciosVisibles.map((grupo) => (
                        <li key={grupo.slug}>
                          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
                            {grupo.nombre}
                            <span className="font-medium text-slate-400">· {grupo.items.length}</span>
                          </h3>
                          <ul className="space-y-3 md:grid md:grid-cols-2 md:gap-5 md:space-y-0 lg:grid-cols-3">
                            {grupo.itemsVisibles.map((item) => (
                              <li key={item.id}>{renderServicio(item)}</li>
                            ))}
                          </ul>
                        </li>
                      ))}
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
                            : <TarjetaClasificado clasificado={conCategoria('clasificados', item)} onAbrir={(c) => abrir('clasificado', c.id)} />}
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
    </div>
  );
}