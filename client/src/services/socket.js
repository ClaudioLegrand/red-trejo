const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const TIPOS_EVENTO = new Set(['PUEBLO', 'BANNERS', 'CATEGORIAS', 'PROFESIONALES', 'CLASIFICADOS', 'PLANES']);
const HEARTBEAT_MS = 25_000;

function obtenerUrlSocket() {
  const url = new URL(API_URL, window.location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = url.pathname.replace(/\/api\/?$/, '').replace(/\/+$/, '') + '/ws';
  url.search = '';
  url.hash = '';
  return url.toString();
}

export function conectarSocket(onEvento) {
  let socket = null;
  let heartbeatTimer = null;
  let retryTimer = null;
  let reintentos = 0;
  let detenido = false;

  const visible = () => document.visibilityState === 'visible';
  const conectado = () => navigator.onLine;

  const limpiarHeartbeat = () => {
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  };

  const limpiarReintento = () => {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const iniciarHeartbeat = (conexion) => {
    limpiarHeartbeat();
    heartbeatTimer = window.setInterval(() => {
      if (visible() && conexion.readyState === WebSocket.OPEN) {
        try {
          conexion.send('{"tipo":"PING"}');
        } catch (error) {
          console.error('Falló el heartbeat WebSocket:', error);
          conexion.close();
        }
      }
    }, HEARTBEAT_MS);
  };

  let conectar;
  const programarReintento = () => {
    if (detenido || !visible() || !conectado() || retryTimer !== null) return;
    const demora = Math.min(2_000 * (2 ** reintentos), 30_000);
    reintentos += 1;
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      conectar();
    }, demora);
  };

  conectar = () => {
    if (detenido || !visible() || !conectado()) return;
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;

    let conexion;
    try {
      conexion = new WebSocket(obtenerUrlSocket());
    } catch (error) {
      console.error('No se pudo crear la conexión WebSocket:', error);
      programarReintento();
      return;
    }

    socket = conexion;
    conexion.addEventListener('open', () => {
      if (detenido || !visible() || !conectado()) {
        conexion.close();
        return;
      }
      reintentos = 0;
      iniciarHeartbeat(conexion);
    });
    conexion.addEventListener('message', (message) => {
      let evento;
      try {
        evento = JSON.parse(message.data);
      } catch {
        return;
      }
      if (TIPOS_EVENTO.has(evento?.tipo)) {
        try {
          onEvento(evento);
        } catch (error) {
          console.error('No se pudo procesar el evento WebSocket:', error);
        }
      }
    });
    conexion.addEventListener('close', () => {
      if (socket !== conexion) return;
      socket = null;
      limpiarHeartbeat();
      programarReintento();
    });
    conexion.addEventListener('error', () => conexion.close());
  };

  const alCambiarVisibilidad = () => {
    if (visible()) {
      conectar();
    } else {
      limpiarHeartbeat();
      limpiarReintento();
      socket?.close();
    }
  };

  const alQuedarOffline = () => {
    limpiarHeartbeat();
    limpiarReintento();
    socket?.close();
  };

  const alVolverOnline = () => conectar();

  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  window.addEventListener('offline', alQuedarOffline);
  window.addEventListener('online', alVolverOnline);
  conectar();

  return () => {
    detenido = true;
    limpiarHeartbeat();
    limpiarReintento();
    document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    window.removeEventListener('offline', alQuedarOffline);
    window.removeEventListener('online', alVolverOnline);
    socket?.close();
    socket = null;
  };
}
