import { useEffect, useState } from 'react';
import { Copy, MessageCircle, X } from 'lucide-react';
import { registrarEventoMetrica } from '../../services/metricas';
import { linkWhatsApp } from '../../utils/formatos';
import {
  avisoWebViewDescartado,
  descartarAvisoWebView,
  detectarWebView,
  estaEnPwaInstalada,
} from '../../utils/webview';

async function copiarTexto(texto) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return;
    } catch {
      // Try the legacy copy method for embedded browsers that deny clipboard access.
    }
  }

  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.setAttribute('readonly', '');
  campo.style.position = 'fixed';
  campo.style.opacity = '0';
  document.body.appendChild(campo);
  let copiado = false;
  try {
    campo.select();
    copiado = document.execCommand('copy');
  } finally {
    campo.remove();
  }
  if (!copiado) throw new Error('El navegador no permitió copiar el enlace.');
}

export default function AvisoWebView({ whatsapp, className = '' }) {
  const [webView] = useState(() => detectarWebView());
  const [descartado, setDescartado] = useState(avisoWebViewDescartado);
  const [feedbackCopia, setFeedbackCopia] = useState('');
  const [standalone, setStandalone] = useState(estaEnPwaInstalada);

  useEffect(() => {
    const consulta = window.matchMedia?.('(display-mode: standalone)');
    if (!consulta) return undefined;
    const actualizar = () => setStandalone(consulta.matches || navigator.standalone === true);
    consulta.addEventListener?.('change', actualizar);
    return () => consulta.removeEventListener?.('change', actualizar);
  }, []);

  useEffect(() => {
    if (!feedbackCopia) return undefined;
    const temporizador = window.setTimeout(() => setFeedbackCopia(''), 3500);
    return () => window.clearTimeout(temporizador);
  }, [feedbackCopia]);

  if (!webView || descartado || standalone) return null;

  const nombreWebView = webView === 'instagram' ? 'Instagram' : 'Facebook';
  const enlaceWhatsapp = linkWhatsApp(
    whatsapp,
    'Hola, estoy intentando abrir Red Trejo desde Instagram o Facebook. ¿Me pueden ayudar?'
  );

  const copiarEnlace = async () => {
    try {
      await copiarTexto(window.location.href);
      setFeedbackCopia('Enlace copiado. Pegalo en Chrome o Safari.');
    } catch {
      setFeedbackCopia('No se pudo copiar. Mantené presionada la barra de direcciones para copiar el enlace.');
    }
  };

  const cerrarAviso = () => {
    descartarAvisoWebView();
    setDescartado(true);
  };

  return (
    <aside
      aria-label={`Aviso para navegador integrado de ${nombreWebView}`}
      className={`relative z-40 flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950 sm:px-4 ${className}`}
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Estás viendo Red Trejo dentro de {nombreWebView}.</p>
        <p className="text-xs text-amber-900">
          Para una mejor experiencia, abrí el menú ⋯ y elegí abrir en Chrome o Safari.
        </p>
        {feedbackCopia && <p role="status" className="mt-1 text-xs font-semibold">{feedbackCopia}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={copiarEnlace}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        >
          <Copy size={14} aria-hidden /> Copiar enlace
        </button>
        {enlaceWhatsapp && (
          <a
            href={enlaceWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => registrarEventoMetrica({
              tipo: 'whatsapp_click',
              destinoId: 'ayuda_webview',
              origen: 'aviso_webview_rescate',
            })}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <MessageCircle size={14} aria-hidden /> Ayuda por WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={cerrarAviso}
          aria-label="Descartar aviso durante esta sesión"
          className="grid min-h-9 min-w-9 place-items-center rounded-lg text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        >
          <X size={17} aria-hidden />
        </button>
      </div>
    </aside>
  );
}
