import { useEffect } from 'react';
import { Check, MessageCircle, Megaphone, Sparkles, X } from 'lucide-react';
import { registrarEventoMetrica } from '../../services/metricas';

const PLANES_DEFECTO = {
  whatsappVentas: '',
  precioPremium: '15000',
  mostrarPrecioPremium: true,
  notaPremium: '',
  precioPublicidad: '22000',
  mostrarPrecioPublicidad: true,
  notaPublicidad: '',
};

function formatearMonto(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto) return '';
  if (/^\d+$/.test(texto)) {
    return `$${Number(texto).toLocaleString('es-AR')} / mes`;
  }
  return texto;
}

export default function ModalPlanes({ planes, onCerrar }) {
  const cfg = { ...PLANES_DEFECTO, ...(planes ?? {}) };
  const telefonoLimpio = String(cfg.whatsappVentas ?? '').replace(/\D/g, '');
  const tieneWhatsapp = telefonoLimpio.length >= 8;

  const urlPremium = tieneWhatsapp
    ? `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(
        'Hola! Me interesa activar el Plan Profesional (Premium) en Red Trejo para mi servicio.'
      )}`
    : null;

  const urlPublicidad = tieneWhatsapp
    ? `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(
        'Hola! Me interesa consultar por un espacio de publicidad en Red Trejo para mi comercio.'
      )}`
    : null;

  useEffect(() => {
    const alPresionarTecla = (e) => {
      if (e.key === 'Escape') onCerrar?.();
    };
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [onCerrar]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-planes"
      className="fixed inset-0 z-[95] flex items-end justify-center bg-slate-900/50 pt-6 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onCerrar}
    >
      <div
        className="max-h-[84dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-rose-600">
              Obispo Trejo · Visibilidad
            </p>
            <h2 id="titulo-modal-planes" className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              Planes para servicios y comercios
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Activación directa por WhatsApp, sin contratos ni trámites.
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar planes"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
                  <Sparkles size={18} aria-hidden />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Plan Profesional</h3>
                  <p className="text-xs text-slate-500">Oficios y prestadores independientes</p>
                </div>
              </div>

              <div className="mt-4 border-y border-slate-100 py-3">
                <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {cfg.mostrarPrecioPremium
                    ? formatearMonto(cfg.precioPremium) || '$15.000 / mes'
                    : 'Consultar valor'}
                </p>
                {cfg.notaPremium && (
                  <p className="mt-1 text-xs font-medium text-slate-600">{cfg.notaPremium}</p>
                )}
              </div>

              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                {[
                  'Posicionamiento prioritario primero en tu categoría',
                  'Insignia de Perfil Verificado',
                  'Galería de fotos de tus trabajos y horarios',
                  'Botón directo a tu WhatsApp para recibir consultas',
                ].map((beneficio) => (
                  <li key={beneficio} className="flex items-start gap-2.5">
                    <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-rose-600" />
                    <span>{beneficio}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              {tieneWhatsapp ? (
                <a
                  href={urlPremium}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => registrarEventoMetrica({
                    tipo: 'whatsapp_click',
                    destinoId: 'plan_premium',
                    origen: 'modal_planes_premium',
                  })}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <MessageCircle size={17} aria-hidden /> Consultar por WhatsApp
                </a>
              ) : (
                <p className="rounded-xl bg-slate-100 px-3 py-2.5 text-center text-xs font-medium text-slate-500">
                  Contacto comercial en configuración
                </p>
              )}
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs ring-1 ring-rose-600/15">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                    <Megaphone size={18} aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Publicidad en Inicio</h3>
                    <p className="text-xs text-slate-500">Comercios, tiendas y locales</p>
                  </div>
                </div>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
                  Destacado
                </span>
              </div>

              <div className="mt-4 border-y border-slate-100 py-3">
                <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {cfg.mostrarPrecioPublicidad
                    ? formatearMonto(cfg.precioPublicidad) || '$22.000 / mes'
                    : 'Consultar disponibilidad'}
                </p>
                {cfg.notaPublicidad && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{cfg.notaPublicidad}</p>
                )}
              </div>

              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                {[
                  'Banner visual exclusivo arriba de todo en el inicio',
                  'Ficha deslizable con tus ofertas, horarios y contacto',
                  'Visibilidad diaria ante vecinos que buscan servicios',
                  'Gestión asistida de imágenes y promociones',
                ].map((beneficio) => (
                  <li key={beneficio} className="flex items-start gap-2.5">
                    <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-rose-600" />
                    <span>{beneficio}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              {tieneWhatsapp ? (
                <a
                  href={urlPublicidad}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => registrarEventoMetrica({
                    tipo: 'whatsapp_click',
                    destinoId: 'plan_publicidad',
                    origen: 'modal_planes_publicidad',
                  })}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
                >
                  <MessageCircle size={17} aria-hidden /> Consultar espacio publicitario
                </a>
              ) : (
                <p className="rounded-xl bg-slate-100 px-3 py-2.5 text-center text-xs font-medium text-slate-500">
                  Contacto comercial en configuración
                </p>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}