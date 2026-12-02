import { normalizarCategorias } from '../utils/catalogo';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/+$/, '');

async function request(ruta, opciones = {}) {
  const token = localStorage.getItem('redtrejo_token');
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
    if (res.status === 401 && token && !ruta.startsWith('/auth/')) {
      localStorage.removeItem('redtrejo_token');
      localStorage.removeItem('redtrejo_usuario');
      window.dispatchEvent(new Event('redtrejo:sesion-vencida'));
    }

    let mensaje = `Error ${res.status} en ${ruta}`;
    try {
      const cuerpo = await res.json();
      const mensajeCuerpo = [cuerpo?.message, cuerpo?.detail]
        .find((valor) => typeof valor === 'string' && valor.trim());
      if (mensajeCuerpo) mensaje = mensajeCuerpo;
    } catch {
      // La respuesta de error puede no tener un cuerpo JSON.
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
  obtenerProfesional: (id) => request(`/profesionales/${id}`),
  obtenerClasificados: () => request('/clasificados'),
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
  alternarSuspension: (id) =>
    request(`/admin/usuarios/${id}/suspendido`, { method: 'PATCH' }),
  eliminarResena: (id) =>
    request(`/admin/resenas/${id}`, { method: 'DELETE' }),
  crearBanner: (datos) =>
    request('/admin/banners', { method: 'POST', body: JSON.stringify(datos) }),
  editarBanner: (id, datos) =>
    request(`/admin/banners/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),
  alternarBanner: (id) =>
    request(`/admin/banners/${id}/activo`, { method: 'PATCH' }),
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