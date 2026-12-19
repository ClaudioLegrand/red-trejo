import { useEffect, useState } from 'react';

const CLAVE_GUIA_DESCARTADA = 'redtrejo_guia_instalacion_pwa_descartada';

function leerGuiaDescartada() {
  try {
    return window.sessionStorage.getItem(CLAVE_GUIA_DESCARTADA) === 'true';
  } catch {
    return false;
  }
}

export default function useInstalarPwa() {
  const [instalacionPrompt, setInstalacionPrompt] = useState(null);
  const [instalada, setInstalada] = useState(() => (
    typeof window !== 'undefined'
    && typeof navigator !== 'undefined'
    && (window.matchMedia?.('(display-mode: standalone)')?.matches === true || navigator.standalone === true)
  ));
  const [guiaDescartada, setGuiaDescartada] = useState(() => (
    typeof window !== 'undefined' && leerGuiaDescartada()
  ));
  const [ios] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const agente = navigator.userAgent;
    return /iPhone|iPad|iPod/i.test(agente)
      || (/Macintosh/i.test(agente) && navigator.maxTouchPoints > 1);
  });
  const [android] = useState(() => (
    typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  ));

  useEffect(() => {
    const modoStandalone = window.matchMedia?.('(display-mode: standalone)');
    const actualizarEstado = () => setInstalada(modoStandalone?.matches === true || navigator.standalone === true);

    const alInstalar = (event) => {
      event.preventDefault();
      setInstalacionPrompt(event);
    };
    const instalacionCompletada = () => {
      setInstalada(true);
      setInstalacionPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', alInstalar);
    window.addEventListener('appinstalled', instalacionCompletada);
    modoStandalone?.addEventListener?.('change', actualizarEstado);
    return () => {
      window.removeEventListener('beforeinstallprompt', alInstalar);
      window.removeEventListener('appinstalled', instalacionCompletada);
      modoStandalone?.removeEventListener?.('change', actualizarEstado);
    };
  }, []);

  const instalar = async () => {
    if (!instalacionPrompt) return null;
    const evento = instalacionPrompt;
    setInstalacionPrompt(null);
    try {
      await evento.prompt();
      const resultado = await evento.userChoice;
      if (resultado.outcome === 'accepted') setInstalada(true);
      return resultado;
    } catch (error) {
      throw new Error('No se pudo iniciar la instalación de Red Trejo.', { cause: error });
    }
  };

  const descartarGuia = () => {
    try {
      window.sessionStorage.setItem(CLAVE_GUIA_DESCARTADA, 'true');
    } catch (error) {
      console.warn('No se pudo recordar el cierre de la guía de instalación:', error);
    }
    setGuiaDescartada(true);
  };

  return {
    instalada,
    ios,
    android,
    puedeInstalar: !instalada && Boolean(instalacionPrompt),
    mostrarGuia: !instalada && !guiaDescartada,
    instalar,
    descartarGuia,
  };
}
