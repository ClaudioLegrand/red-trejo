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
    const err = new Error(`Error ${res.status} en ${ruta}`);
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
  obtenerBanners: () => request('/banners'),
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
  crearCuentaAdmin: (datos) =>
    request('/admin/usuarios', { method: 'POST', body: JSON.stringify(datos) }),
  editarUsuarioAdmin: (id, datos) =>
    request(`/admin/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify(datos) }),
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
  registrarClicBanner: (id) =>
  request(`/banners/${id}/clic`, { method: 'POST' }),
};