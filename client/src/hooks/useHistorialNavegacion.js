import { useLayoutEffect, useRef } from 'react';

const CLAVE_ESTADO = '__redTrejoNavigation';
const IDENTIFICADOR_APP = 'red-trejo';

function leerMarcador(state) {
  const marker = state?.[CLAVE_ESTADO];
  return marker?.app === IDENTIFICADOR_APP ? marker : null;
}

function escribirMarcador(snapshot, previousSnapshot) {
  const actual = window.history.state;
  const state = actual && typeof actual === 'object' ? actual : {};
  window.history.replaceState({
    ...state,
    [CLAVE_ESTADO]: { app: IDENTIFICADOR_APP, snapshot, previousSnapshot },
  }, '', `${window.location.pathname}${window.location.search}`);
}

export default function useHistorialNavegacion(snapshot, onRestaurar) {
  const callbackRef = useRef(onRestaurar);
  const inicializado = useRef(false);
  const volverEnCurso = useRef(false);
  const reemplazarSiguiente = useRef(false);
  const serializado = JSON.stringify(snapshot);

  useLayoutEffect(() => {
    callbackRef.current = onRestaurar;
  }, [onRestaurar]);

  useLayoutEffect(() => {
    if (!inicializado.current) {
      escribirMarcador(serializado, null);
      inicializado.current = true;
      return;
    }

    const marker = leerMarcador(window.history.state);
    if (marker?.snapshot === serializado) return;

    if (marker?.previousSnapshot === serializado && !volverEnCurso.current) {
      volverEnCurso.current = true;
      window.history.back();
      return;
    }

    if (reemplazarSiguiente.current) {
      reemplazarSiguiente.current = false;
      escribirMarcador(serializado, marker?.previousSnapshot ?? null);
      return;
    }

    const nuevoState = window.history.state && typeof window.history.state === 'object'
      ? window.history.state
      : {};
    window.history.pushState({
      ...nuevoState,
      [CLAVE_ESTADO]: { app: IDENTIFICADOR_APP, snapshot: serializado, previousSnapshot: marker?.snapshot ?? null },
    }, '', `${window.location.pathname}${window.location.search}`);
  }, [serializado]);

  useLayoutEffect(() => {
    const alVolver = (event) => {
      volverEnCurso.current = false;
      const marker = leerMarcador(event.state);
      if (!marker) return;
      try {
        callbackRef.current?.(JSON.parse(marker.snapshot));
      } catch (error) {
        console.error('No se pudo restaurar el estado de navegación:', error);
      }
    };

    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, []);

  return {
    reemplazarSiguiente: () => {
      reemplazarSiguiente.current = true;
    },
  };
}
