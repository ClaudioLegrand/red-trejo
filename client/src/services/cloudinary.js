const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const MAX_PESO_BYTES = 5 * 1024 * 1024; // 5 MB
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];

export async function subirImagen(archivo) {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Faltan configurar las variables de Cloudinary en client/.env');
  }

  if (!archivo) {
    throw new Error('No se seleccionó ningún archivo');
  }

  if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
    throw new Error('Formato no permitido. Usá solo imágenes JPG, PNG o WebP.');
  }

  if (archivo.size > MAX_PESO_BYTES) {
    throw new Error('La imagen supera el límite de 5 MB. Probá con una más liviana.');
  }

  const formData = new FormData();
  formData.append('file', archivo);
  formData.append('upload_preset', UPLOAD_PRESET);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`No se pudo subir la imagen (Cloudinary respondió HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (!data.secure_url || !data.secure_url.startsWith('https://')) {
    throw new Error('Cloudinary devolvió una URL inválida');
  }

  return data.secure_url;
}

export async function subirFotosPendientes(fotos, pendientes) {
  const mapa = pendientes?.current instanceof Map ? pendientes.current : pendientes;
  if (!(mapa instanceof Map)) {
    throw new Error('No se pudo acceder a las fotos pendientes');
  }

  return Promise.all((Array.isArray(fotos) ? fotos : []).map(async (url) => {
    const entrada = mapa.get(url);
    if (!entrada?.pendienteSubida) {
      if (typeof url !== 'string' || !url.startsWith('https://')) {
        throw new Error('Una foto no tiene una URL definitiva. Volvé a seleccionarla antes de guardar.');
      }
      return url;
    }
    if (entrada.urlSubida) {
      if (!entrada.urlSubida.startsWith('https://')) {
        throw new Error('Cloudinary no devolvió una URL definitiva válida. Volvé a subir la foto.');
      }
      return entrada.urlSubida;
    }

    entrada.urlSubida = await subirImagen(entrada.archivo);
    return entrada.urlSubida;
  }));
}

export function limpiarFotosPendientes(pendientes) {
  const mapa = pendientes?.current instanceof Map ? pendientes.current : pendientes;
  if (!(mapa instanceof Map)) return;

  mapa.forEach((entrada) => {
    if (entrada?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(entrada.previewUrl);
    }
  });
  mapa.clear();
}

export function optimizarImagen(url) {
  if (typeof url !== 'string') return url;
  return url.replace(/\/image\/upload\/f_auto[^/]*\//, '/image/upload/');
}