const CLAVE_AVISO_DESCARTADO = 'redtrejo_aviso_webview_descartado';

export function detectarWebView(userAgent = globalThis.navigator?.userAgent ?? '') {
  if (/Instagram/i.test(userAgent)) return 'instagram';
  if (/(FBAN|FBAV|FB_IAB)/i.test(userAgent)) return 'facebook';
  return null;
}

export function estaEnPwaInstalada() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)')?.matches === true
    || navigator.standalone === true;
}

export function avisoWebViewDescartado() {
  try {
    return window.sessionStorage.getItem(CLAVE_AVISO_DESCARTADO) === 'true';
  } catch {
    return false;
  }
}

export function descartarAvisoWebView() {
  try {
    window.sessionStorage.setItem(CLAVE_AVISO_DESCARTADO, 'true');
  } catch {
    // The notice can still be dismissed for this render if storage is unavailable.
  }
}
