import { useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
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
  const [cerrando, setCerrando] = useState(false);
  const temporizadorCierre = useRef(null);

  useEffect(() => () => {
    if (temporizadorCierre.current) window.clearTimeout(temporizadorCierre.current);
  }, []);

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

  const finalizarCierre = () => {
    if (temporizadorCierre.current) window.clearTimeout(temporizadorCierre.current);
    descartarAvisoWebView();
    setDescartado(true);
  };

  const cerrarAviso = () => {
    if (cerrando) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true) {
      finalizarCierre();
      return;
    }
    setCerrando(true);
    temporizadorCierre.current = window.setTimeout(finalizarCierre, 260);
  };

  const alTerminarCierre = (event) => {
    if (event.target === event.currentTarget && event.propertyName === 'grid-template-rows') {
      finalizarCierre();
    }
  };

  return (
    <aside
      aria-label={`Aviso para navegador integrado de ${nombreWebView}`}
      onTransitionEnd={alTerminarCierre}
      className={`mx-auto grid w-full max-w-6xl grid-rows-[1fr] overflow-hidden px-3 opacity-100 transition-[grid-template-rows,opacity,transform] duration-200 ease-out motion-reduce:transition-none sm:px-4 md:px-0 ${className} ${cerrando ? 'pointer-events-none grid-rows-[0fr] -translate-y-1 opacity-0' : 'translate-y-0'}`}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-sm sm:gap-4 sm:p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
            <ExternalLink size={19} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Navegador integrado · {nombreWebView}
                </p>
                <h2 className="text-sm font-bold leading-5 text-slate-900">Continuá en tu navegador</h2>
              </div>
              <button
                type="button"
                onClick={cerrarAviso}
                aria-label="Descartar aviso durante esta sesión"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <X size={17} aria-hidden />
              </button>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Para instalarla, abrí el menú de {nombreWebView} (⋮ / …) y elegí abrir este enlace en Chrome (Android) o Safari (iPhone).
            </p>
            {feedbackCopia && (
              <p role="status" className="mt-2 text-xs font-semibold text-rose-700">{feedbackCopia}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copiarEnlace}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <Copy size={15} aria-hidden /> Copiar enlace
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
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  <MessageCircle size={14} aria-hidden /> Ayuda por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
