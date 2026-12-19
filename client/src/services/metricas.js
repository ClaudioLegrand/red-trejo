import { API_URL } from './api';

const URL_EVENTO = `${API_URL}/metricas/evento`;

export function registrarEventoMetrica({ tipo, destinoId, origen, metadatos } = {}) {
  try {
    const cuerpo = JSON.stringify({
      tipo,
      destinoId: destinoId == null ? '' : String(destinoId),
      origen,
      ...(metadatos ? { metadatos } : {}),
    });

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const enviado = navigator.sendBeacon(
          URL_EVENTO,
          new Blob([cuerpo], { type: 'text/plain;charset=UTF-8' })
        );
        if (enviado) return;
      } catch {
        if (import.meta.env.DEV) console.warn('No se pudo encolar el evento de métrica; se usará fetch.');
      }
    }

    void fetch(URL_EVENTO, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: cuerpo,
      keepalive: true,
    }).then((respuesta) => {
      if (!respuesta.ok && import.meta.env.DEV) {
        console.warn(`El servidor rechazó el evento de métrica (${respuesta.status}).`);
      }
    }).catch((error) => {
      if (import.meta.env.DEV) console.warn('No se pudo enviar el evento de métrica.', error);
    });
  } catch {
    if (import.meta.env.DEV) console.warn('No se pudo preparar el evento de métrica.');
  }
}
