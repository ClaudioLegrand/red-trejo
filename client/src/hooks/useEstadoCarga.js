import { useCallback, useRef, useState } from 'react';

export function useEstadoCarga() {
  const [procesando, setProcesando] = useState(() => new Set());
  const enCurso = useRef(new Set());

  const estaProcesando = useCallback((clave) => procesando.has(clave), [procesando]);
  const ejecutar = useCallback(async (clave, accion) => {
    if (enCurso.current.has(clave)) return;
    enCurso.current.add(clave);
    setProcesando((actual) => new Set(actual).add(clave));
    try {
      return await accion();
    } finally {
      enCurso.current.delete(clave);
      setProcesando((actual) => {
        const siguiente = new Set(actual);
        siguiente.delete(clave);
        return siguiente;
      });
    }
  }, []);

  return { estaProcesando, ejecutar };
}
