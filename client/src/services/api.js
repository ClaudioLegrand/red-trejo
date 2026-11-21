const API_URL = 'http://localhost:8080/api';

async function request(ruta, opciones = {}) {
  const res = await fetch(`${API_URL}${ruta}`, {
    headers: { 'Content-Type': 'application/json', ...opciones.headers },
    ...opciones,
  });
  if (!res.ok) {
    throw new Error(`Error ${res.status} en ${ruta}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Lectura pública
  obtenerPueblo: () => request('/pueblo'),
  obtenerBanners: () => request('/banners'),
  obtenerProfesionales: () => request('/profesionales'),
  obtenerProfesional: (id) => request(`/profesionales/${id}`),
  obtenerClasificados: () => request('/clasificados'),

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
};