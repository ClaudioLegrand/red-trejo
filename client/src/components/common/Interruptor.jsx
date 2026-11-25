import Spinner from './Spinner';

export default function Interruptor({ activo, onCambio, etiqueta, procesando = false }) {
  return (
    <button type="button" role="switch" aria-checked={Boolean(activo)} aria-label={etiqueta}
            disabled={procesando} onClick={() => onCambio?.(!activo)}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:cursor-wait disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              activo ? 'bg-blue-600' : 'bg-gray-300'}`}>
      {procesando
        ? <Spinner className="absolute left-1/2 h-4 w-4 -translate-x-1/2 text-white" />
        : <span aria-hidden
            className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${activo ? 'translate-x-7' : 'translate-x-1'}`} />
      }
    </button>
  );
}
