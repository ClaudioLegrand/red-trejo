import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { conectarSocket } from '../services/socket';

const CLAVE_CACHE = 'redtrejo_cache_v1';

function unicosPor(lista, clave) {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set();
  return lista.filter((item) => {
    const id = clave(item);
    if (vistos.has(id)) return false;
    vistos.add(id);
    return true;
  });
}

function normalizarColectivos(datos) {
  const colectivos = datos && typeof datos === 'object' ? datos : {};
  return {
    ...colectivos,
    entrada: unicosPor(colectivos.entrada, (fila) => JSON.stringify([fila?.hora, fila?.origen])),
    salida: unicosPor(colectivos.salida, (fila) => JSON.stringify([fila?.hora, fila?.destino])),
  };
}

function normalizarEmergencias(lista) {
  return unicosPor(lista, (emergencia) => JSON.stringify([emergencia?.nombre, emergencia?.telefono]));
}

function leerCache() {
  try {
    const raw = localStorage.getItem(CLAVE_CACHE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function guardarCache(datos) {
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(datos));
  } catch {
    // Storage can be unavailable or full without blocking the application.
  }
}

function actualizarCache(cambios) {
  const cacheActual = leerCache();
  guardarCache({
    ...(cacheActual && typeof cacheActual === 'object' ? cacheActual : {}),
    ...cambios,
  });
}

export default function useDatosRedTrejo({ onError, onCategoriasActualizadas, onPublicacionesActualizadas, onPlanesActualizados, bloqueoSyncHastaRef, }) {
  const [cacheInicial] = useState(() => leerCache());
  const [cargando, setCargando] = useState(() => !cacheInicial);
  const [cargandoBanners, setCargandoBanners] = useState(
    () => !Array.isArray(cacheInicial?.patrocinios),
  );
  const [profesionales, setProfesionales] = useState(() => cacheInicial?.profesionales ?? []);
  const [clasificados, setClasificados] = useState(() => cacheInicial?.clasificados ?? []);
  const [patrocinios, setPatrocinios] = useState(() => cacheInicial?.patrocinios ?? []);
  const [farmacia, setFarmacia] = useState(() => cacheInicial?.farmacia ?? null);
  const [colectivos, actualizarColectivos] = useState(() => normalizarColectivos(cacheInicial?.colectivos));
  const [emergencias, actualizarEmergencias] = useState(() => normalizarEmergencias(cacheInicial?.emergencias));
  const onErrorRef = useRef(onError);
  const onCategoriasActualizadasRef = useRef(onCategoriasActualizadas);
  const onPublicacionesActualizadasRef = useRef(onPublicacionesActualizadas);
  const onPlanesActualizadasRef = useRef(onPlanesActualizados);
  const setColectivos = useCallback((valor) => {
    actualizarColectivos((actuales) => normalizarColectivos(
      typeof valor === 'function' ? valor(actuales) : valor
    ));
  }, []);
  const setEmergencias = useCallback((valor) => {
    actualizarEmergencias((actuales) => normalizarEmergencias(
      typeof valor === 'function' ? valor(actuales) : valor
    ));
  }, []);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    onCategoriasActualizadasRef.current = onCategoriasActualizadas;
    onPublicacionesActualizadasRef.current = onPublicacionesActualizadas;
    onPlanesActualizadasRef.current = onPlanesActualizados;
  }, [onCategoriasActualizadas, onPublicacionesActualizadas, onPlanesActualizados]);

  useEffect(() => {
    async function cargarTodo() {
      try {
        const [pueblo, banners, profs, clas] = await Promise.all([
          api.obtenerPueblo(),
          api.obtenerBanners()
            .then((lista) => {
              setPatrocinios(lista);
              return lista;
            })
            .finally(() => setCargandoBanners(false)),
          api.obtenerProfesionales(),
          api.obtenerClasificados(),
        ]);
        const profsAdaptados = profs.map((p) => ({
          ...p,
          disponibilidad: typeof p.disponibilidad === 'string' ? JSON.parse(p.disponibilidad) : p.disponibilidad,
        }));
        const clasAdaptados = clas.map((c) => ({ ...c, propietario: c.vendedor }));

        if (pueblo?.farmacia) setFarmacia(pueblo.farmacia);
        if (pueblo?.colectivos) setColectivos(pueblo.colectivos);
        if (pueblo?.emergencias) setEmergencias(pueblo.emergencias);
        setProfesionales(profsAdaptados);
        setClasificados(clasAdaptados);

        guardarCache({
          farmacia: pueblo?.farmacia ?? null,
          colectivos: normalizarColectivos(pueblo?.colectivos),
          emergencias: normalizarEmergencias(pueblo?.emergencias),
          patrocinios: banners,
          profesionales: profsAdaptados,
          clasificados: clasAdaptados,
        });
      } catch (err) {
        console.error('Error cargando datos desde Spring Boot:', err);
        onErrorRef.current?.();
      } finally {
        setCargando(false);
      }
    }

    cargarTodo();
  }, [setColectivos, setEmergencias]);

  useEffect(() => {
    const temporizadores = new Map();
    const refrescar = async (tipo) => {
      try {
        if (
            (tipo === 'PROFESIONALES' || tipo === 'BANNERS') &&
            bloqueoSyncHastaRef?.current &&
            Date.now() < bloqueoSyncHastaRef.current
          ) {
            return;
          }
        if (tipo === 'CATEGORIAS') {
          const categorias = await api.obtenerCategorias();
          onCategoriasActualizadasRef.current?.(categorias);
        } else if (tipo === 'PUEBLO') {
          const datos = await api.obtenerPueblo();
          const nuevosColectivos = normalizarColectivos(datos?.colectivos);
          const nuevasEmergencias = normalizarEmergencias(datos?.emergencias);
          const nuevaFarmacia = datos?.farmacia ?? null;
          setFarmacia(nuevaFarmacia);
          setColectivos(nuevosColectivos);
          setEmergencias(nuevasEmergencias);
          actualizarCache({
            farmacia: nuevaFarmacia,
            colectivos: nuevosColectivos,
            emergencias: nuevasEmergencias,
          });
        } else if (tipo === 'BANNERS') {
          const banners = await api.obtenerBanners();
          setPatrocinios(banners);
          actualizarCache({ patrocinios: banners });
        } else if (tipo === 'PROFESIONALES') {
          const lista = (await api.obtenerProfesionales()).map((profesional) => ({
            ...profesional,
            disponibilidad: typeof profesional.disponibilidad === 'string'
              ? JSON.parse(profesional.disponibilidad)
              : profesional.disponibilidad,
          }));
          setProfesionales((actuales) => {
            const anterioresPorId = new Map(actuales.map((item) => [item.id, item]));
            const fusionada = lista.map((profesional) => ({
              ...profesional,
              comentarios: profesional.comentarios ?? anterioresPorId.get(profesional.id)?.comentarios ?? null,
            }));
            actualizarCache({ profesionales: fusionada });
            return fusionada;
          });
          onPublicacionesActualizadasRef.current?.(tipo);
        } else if (tipo === 'CLASIFICADOS') {
          const lista = (await api.obtenerClasificados())
            .map((clasificado) => ({ ...clasificado, propietario: clasificado.vendedor }));
          setClasificados(lista);
          actualizarCache({ clasificados: lista });
          onPublicacionesActualizadasRef.current?.(tipo);
        } else if (tipo === 'PLANES') {
          const planesActualizados = await api.obtenerPlanes();
            onPlanesActualizadasRef.current?.(planesActualizados);
          }
        } catch (error) {
          console.error(`Error actualizando ${tipo} desde WebSocket:`, error);
        }
      };

      const desconectar = conectarSocket(({ tipo }) => {
        const programar = (tipoARefrescar) => {
          const temporizadorActual = temporizadores.get(tipoARefrescar);
        if (temporizadorActual !== undefined) window.clearTimeout(temporizadorActual);
        temporizadores.set(tipoARefrescar, window.setTimeout(() => {
          temporizadores.delete(tipoARefrescar);
          refrescar(tipoARefrescar);
        }, 300));
      };
      programar(tipo);
      if (tipo === 'PROFESIONALES' || tipo === 'CLASIFICADOS') {
        programar('CATEGORIAS');
      }
    });

    return () => {
      desconectar();
      temporizadores.forEach((temporizador) => window.clearTimeout(temporizador));
      temporizadores.clear();
    };
  }, [
    setColectivos, setEmergencias, setPatrocinios, setProfesionales, setClasificados, setFarmacia,
    bloqueoSyncHastaRef,
  ]);

  useEffect(() => {
    if (cargando) return;
    actualizarCache({ profesionales, patrocinios });
  }, [cargando, profesionales, patrocinios]);

  return {
    cargando,
    cargandoBanners,
    profesionales,
    setProfesionales,
    clasificados,
    setClasificados,
    patrocinios,
    setPatrocinios,
    farmacia,
    setFarmacia,
    colectivos,
    setColectivos,
    emergencias,
    setEmergencias,
  };
}
