import { useEffect, useState } from 'react';

export default function useInstalarPwa() {
  const [instalacionPrompt, setInstalacionPrompt] = useState(null);
  const [instalada, setInstalada] = useState(() => (
    typeof window !== 'undefined'
    && typeof navigator !== 'undefined'
    && (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
  ));
  const [ios] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const agente = navigator.userAgent;
    return /iPhone|iPad|iPod/i.test(agente)
      || (/Macintosh/i.test(agente) && navigator.maxTouchPoints > 1);
  });
  useEffect(() => {
    const modoStandalone = window.matchMedia('(display-mode: standalone)');
    const actualizarEstado = () => setInstalada(modoStandalone.matches || navigator.standalone === true);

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
    modoStandalone.addEventListener?.('change', actualizarEstado);
    return () => {
      window.removeEventListener('beforeinstallprompt', alInstalar);
      window.removeEventListener('appinstalled', instalacionCompletada);
      modoStandalone.removeEventListener?.('change', actualizarEstado);
    };
  }, []);

  const instalar = async () => {
    if (!instalacionPrompt) return;
    await instalacionPrompt.prompt();
    const resultado = await instalacionPrompt.userChoice;
    setInstalacionPrompt(null);
    if (resultado.outcome === 'accepted') setInstalada(true);
  };

  return {
    instalada,
    ios,
    puedeInstalar: !instalada && Boolean(instalacionPrompt),
    mostrarGuia: !instalada,
    instalar,
  };
}
