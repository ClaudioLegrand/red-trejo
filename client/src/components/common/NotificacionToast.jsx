import { CircleAlert, CircleCheck, Info } from 'lucide-react';

function tipoDeAviso(mensaje = '') {
  const texto = mensaje.toLocaleLowerCase('es');
  if (/error|no se pudo|no se pudieron|no ten[eé]s|no pod[eé]s|venci[oó]|inici[aá] sesión|ya dejaste|no encontramos|no pudimos/.test(texto)) {
    return 'error';
  }
  if (/eliminad[oa]|pausad[oa]|quitad[oa]|suspendida|reactivada|disponibles pronto/.test(texto)) {
    return 'info';
  }
  return 'exito';
}

const estilos = {
  exito: {
    borde: 'border-emerald-200/90',
    icono: 'bg-emerald-50 text-emerald-600',
    Icono: CircleCheck,
  },
  error: {
    borde: 'border-rose-200/90',
    icono: 'bg-rose-50 text-rose-600',
    Icono: CircleAlert,
  },
  info: {
    borde: 'border-slate-200',
    icono: 'bg-slate-100 text-slate-700',
    Icono: Info,
  },
};

export default function NotificacionToast({ mensaje }) {
  const visible = Boolean(mensaje);
  const estilo = estilos[tipoDeAviso(mensaje)];
  const Icono = estilo.Icono;

  return (
    <div className={`pointer-events-none fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 transition-all duration-200 ${
      visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
    }`} aria-hidden={!mensaje}>
      <div role="status" aria-live="polite"
           className={`flex items-center gap-3 rounded-2xl border ${estilo.borde} bg-white/95 px-3.5 py-3 shadow-lg shadow-slate-900/10 backdrop-blur-md`}>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${estilo.icono}`}>
          <Icono size={17} aria-hidden />
        </span>
        <span className="text-sm font-medium text-slate-800">{mensaje}</span>
      </div>
    </div>
  );
}
