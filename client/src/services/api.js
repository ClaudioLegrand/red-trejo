import { normalizarCategorias } from '../utils/catalogo';

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/+$/, '');
const CLAVE_TOKEN = 'redtrejo_token';
const CLAVE_USUARIO = 'redtrejo_usuario';
const CLAVE_PERFIL_CACHE = 'redtrejo_perfil_cache';
const CLAVE_ADMIN_CACHE = 'redtrejo_admin_cache';
const MARGEN_EXPIRACION_MS = 60_000;

export function limpiarSesionLocal() {
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_USUARIO);
  localStorage.removeItem(CLAVE_PERFIL_CACHE);
  localStorage.removeItem(CLAVE_ADMIN_CACHE);
}

function expiracionJwtMs(token) {
  try {
    const partes = String(token ?? '').split('.');
    if (partes.length !== 3) return null;
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const relleno = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(relleno));
    return typeof payload?.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function obtenerTokenValido() {
  const token = localStorage.getItem(CLAVE_TOKEN);
  if (!token) return null;
  const expiraEn = expiracionJwtMs(token);
  if (!expiraEn || Date.now() >= expiraEn - MARGEN_EXPIRACION_MS) {
    limpiarSesionLocal();
    return null;
  }
  return token;
}

function requiereSesion(ruta, metodo) {
  if (ruta.startsWith('/auth/')) return false;
  if (ruta.startsWith('/perfil') || ruta.startsWith('/admin')) return true;
  if (metodo === 'POST' && /^\/banners\/\d+\/clic$/.test(ruta)) return false;
  return metodo !== 'GET' && metodo !== 'HEAD' && metodo !== 'OPTIONS';
}

function notificarSesionVencida(mensaje) {
  window.dispatchEvent(new CustomEvent('redtrejo:sesion-vencida', {
    detail: { mensaje },
  }));
}

async function request(ruta, opciones = {}) {
  const metodo = String(opciones.method || 'GET').toUpperCase();
  const habiaUsuario = Boolean(localStorage.getItem(CLAVE_USUARIO));
  const token = obtenerTokenValido();

  if (!token && habiaUsuario && !ruta.startsWith('/auth/')) {
    limpiarSesionLocal();
    notificarSesionVencida('Tu sesión venció. Iniciá sesión con Google para continuar.');
  }

  if (!token && requiereSesion(ruta, metodo)) {
    const err = new Error('Tu sesión venció. Iniciá sesión con Google para continuar.');
    err.status = 401;
    throw err;
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opciones.headers,
  };

  const res = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers,
  });

  if (!res.ok) {
    let mensaje = `Error ${res.status} en ${ruta}`;
    try {
      const cuerpo = await res.json();
      const mensajeCuerpo = [cuerpo?.message, cuerpo?.detail]
        .find((valor) => typeof valor === 'string' && valor.trim());
      if (mensajeCuerpo) mensaje = mensajeCuerpo;
    } catch {
      // La respuesta de error puede no tener un cuerpo JSON.
    }

    if (res.status === 401 && token && !ruta.startsWith('/auth/')) {
      limpiarSesionLocal();
      notificarSesionVencida('Tu sesión venció. Volvé a iniciar sesión con Google.');
    } else if (res.status === 403 && token && /suspendid|inexistente/i.test(mensaje)) {
      limpiarSesionLocal();
      notificarSesionVencida(mensaje);
    }

    const err = new Error(mensaje);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Autenticación
  loginGoogle: (credential) =>
    request('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),

  // Lectura pública
  obtenerPueblo: () => request('/pueblo'),
  obtenerPlanes: () => request('/planes'),
  obtenerBanners: () => request('/banners'),
  obtenerCategorias: () => request('/categorias').then(normalizarCategorias),
  obtenerProfesionales: () => request('/profesionales'),
  obtenerProfesional: (identificador) => request(`/profesionales/${encodeURIComponent(identificador)}`),
  obtenerClasificados: () => request('/clasificados'),
  obtenerClasificado: (identificador) => request(`/clasificados/${encodeURIComponent(identificador)}`),
  obtenerPerfil: () => request('/perfil'),

  // Servicios / Profesionales
  crearProfesional: (datos) =>
    request('/profesionales', { method: 'POST', body: JSON.stringify(datos) }),
  editarProfesional: (id, datos) =>
    request(`/profesionales/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),
  cambiarActivoProfesional: (id, activo) =>
    request(`/profesionales/${id}/activo`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  eliminarProfesional: (id) =>
    request(`/profesionales/${id}`, { method: 'DELETE' }),
  agregarResena: (id, resena) =>
    request(`/profesionales/${id}/resenas`, { method: 'POST', body: JSON.stringify(resena) }),

  // Clasificados (Compra / Venta)
  crearClasificado: (datos) =>
    request('/clasificados', { method: 'POST', body: JSON.stringify(datos) }),
  editarClasificado: (id, datos) =>
    request(`/clasificados/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),
  cambiarActivoClasificado: (id, activo) =>
    request(`/clasificados/${id}/activo`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  eliminarClasificado: (id) =>
    request(`/clasificados/${id}`, { method: 'DELETE' }),

  // Panel de Administrador
  obtenerDatosAdmin: () => request('/admin/datos'),
  obtenerResumenMetricasAdmin: () => request('/admin/metricas/resumen'),
  obtenerCategoriasAdmin: () => request('/admin/categorias').then(normalizarCategorias),
  crearCategoriaAdmin: (datos) =>
    request('/admin/categorias', { method: 'POST', body: JSON.stringify(datos) }).then(normalizarCategorias),
  editarCategoriaAdmin: (id, datos) =>
    request(`/admin/categorias/${id}`, { method: 'PUT', body: JSON.stringify(datos) }).then(normalizarCategorias),
  reordenarCategoriasAdmin: (contexto, ids) =>
    request('/admin/categorias/reordenar', {
      method: 'PATCH',
      body: JSON.stringify({ contexto, ids }),
    }).then(normalizarCategorias),
  eliminarCategoriaAdmin: (id, destinoId) =>
    request(`/admin/categorias/${id}${destinoId == null ? '' : `?destinoId=${encodeURIComponent(destinoId)}`}`, {
      method: 'DELETE',
    }).then(normalizarCategorias),
  obtenerContenidoCategoriaAdmin: (id) => request(`/admin/categorias/${id}/contenido`),
  editarContenidoCategoriaAdmin: (categoriaId, tipo, publicacionId, titulo, subcategoria) =>
    request(`/admin/categorias/${categoriaId}/contenido/${tipo}/${publicacionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ titulo, subcategoria }),
    }).then(normalizarCategorias),
  moverContenidoCategoriaAdmin: (categoriaId, tipo, publicacionId, destinoId, destinoNombre, icono) =>
    request(`/admin/categorias/${categoriaId}/contenido/${tipo}/${publicacionId}/mover`, {
      method: 'PATCH',
      body: JSON.stringify({ destinoId, destinoNombre, icono }),
    }).then(normalizarCategorias),
  eliminarContenidoCategoriaAdmin: (categoriaId, tipo, publicacionId) =>
    request(`/admin/categorias/${categoriaId}/contenido/${tipo}/${publicacionId}`, {
      method: 'DELETE',
    }).then(normalizarCategorias),
  renombrarSubcategoriaAdmin: (id, nombreActual, nombreNuevo) =>
    request(`/admin/categorias/${id}/subcategorias/renombrar`, {
      method: 'PATCH',
      body: JSON.stringify({ nombreActual, nombreNuevo }),
    }).then(normalizarCategorias),
  convertirSubcategoriaAdmin: (id, nombre, icono) =>
    request(`/admin/categorias/${id}/subcategorias/convertir`, {
      method: 'POST',
      body: JSON.stringify({ nombre, icono }),
    }).then(normalizarCategorias),
  quitarSubcategoriaAdmin: (id, nombre) =>
    request(`/admin/categorias/${id}/subcategorias?nombre=${encodeURIComponent(nombre)}`, {
      method: 'DELETE',
    }).then(normalizarCategorias),
  crearCuentaAdmin: (datos) =>
    request('/admin/usuarios', { method: 'POST', body: JSON.stringify(datos) }),
  editarUsuarioAdmin: (id, datos) =>
    request(`/admin/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify(datos) }),
  vincularEmailAdmin: (id, email) =>
    request(`/admin/usuarios/${id}/email`, { method: 'PUT', body: JSON.stringify({ email }) }),
  cambiarRolAdmin: (id, esAdmin) =>
    request(`/admin/usuarios/${id}/admin`, { method: 'PATCH', body: JSON.stringify({ esAdmin }) }),
  asignarServicioAdmin: (id, datos) =>
    request(`/admin/servicios/${id}/asignar`, { method: 'PATCH', body: JSON.stringify(datos) }),
  asignarProductoAdmin: (id, datos) =>
    request(`/admin/productos/${id}/asignar`, { method: 'PATCH', body: JSON.stringify(datos) }),
  alternarPremium: (id) =>
    request(`/admin/profesionales/${id}/premium`, { method: 'PATCH' }),
  configurarPremium: (id, datos) =>
    request(`/admin/profesionales/${id}/plan`, { method: 'PATCH', body: JSON.stringify(datos) }),
  actualizarPromocionProfesionalAdmin: (id, datos) =>
    request(`/admin/profesionales/${id}/promocion`, { method: 'PATCH', body: JSON.stringify(datos) }),
  alternarSuspension: (id) =>
    request(`/admin/usuarios/${id}/suspendido`, { method: 'PATCH' }),
  eliminarResena: (id) =>
    request(`/admin/resenas/${id}`, { method: 'DELETE' }),
  crearBanner: (datos) =>
    request('/admin/banners', { method: 'POST', body: JSON.stringify(datos) }),
  editarBanner: (id, datos) =>
    request(`/admin/banners/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),
  reordenarBannersAdmin: (ids) =>
    request('/admin/banners/reordenar', { method: 'PATCH', body: JSON.stringify(ids) }),
  alternarBanner: (id) =>
    request(`/admin/banners/${id}/activo`, { method: 'PATCH' }),
  extenderBanner: (id, datos) =>
    request(`/admin/banners/${id}/extender`, { method: 'PATCH', body: JSON.stringify(datos) }),
  guardarFarmacia: (datos) =>
    request('/admin/pueblo/farmacia', { method: 'PUT', body: JSON.stringify(datos) }),
  guardarColectivos: (datos) =>
    request('/admin/pueblo/colectivos', { method: 'PUT', body: JSON.stringify(datos) }),
  guardarEmergencias: (datos) =>
    request('/admin/pueblo/emergencias', { method: 'PUT', body: JSON.stringify(datos) }),
  actualizarPlanesAdmin: (datos) =>
    request('/admin/planes', { method: 'PUT', body: JSON.stringify(datos) }),
  registrarClicBanner: (id) =>
    request(`/banners/${id}/clic`, { method: 'POST' }),
};