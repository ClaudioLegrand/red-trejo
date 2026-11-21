const API_URL = 'http://localhost:8080/api';

async function getJson(ruta) {
  const res = await fetch(`${API_URL}${ruta}`);
  if (!res.ok) {
    throw new Error(`Error ${res.status} al consultar ${ruta}`);
  }
  return res.json();
}

export const api = {
  obtenerPueblo: () => getJson('/pueblo'),
  obtenerBanners: () => getJson('/banners'),
  obtenerCategorias: () => getJson('/categorias'),
  obtenerProfesionales: () => getJson('/profesionales'),
  obtenerClasificados: () => getJson('/clasificados'),
};