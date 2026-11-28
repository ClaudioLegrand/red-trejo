import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Crop, Minus, Plus, RotateCcw, X } from 'lucide-react';

const PROPORCIONES = [
  { id: '4:3', etiqueta: '4:3 Portada', valor: 4 / 3, clase: 'aspect-[4/3]' },
  { id: '1:1', etiqueta: '1:1 Cuadrada', valor: 1, clase: 'aspect-square' },
  { id: '16:9', etiqueta: '16:9 Panorámica', valor: 16 / 9, clase: 'aspect-video' },
];

export default function ModalRecorteImagen({
  archivo,
  aspectoInicial = '4:3',
  permitirCambiarAspecto = true,
  onConfirmar,
  onCancelar,
}) {
  const [urlImagen, setUrlImagen] = useState('');
  const [dimensiones, setDimensiones] = useState({ ancho: 0, alto: 0 });
  const [marcoSize, setMarcoSize] = useState({ ancho: 0, alto: 0 });
  const [aspectoId, setAspectoId] = useState(aspectoInicial);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [arrastrando, setArrastrando] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const marcoRef = useRef(null);
  const imgRef = useRef(null);
  const inicioArrastre = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });

  const proporcionActual = PROPORCIONES.find((p) => p.id === aspectoId) ?? PROPORCIONES[0];

  useEffect(() => {
    if (!archivo) return undefined;
    let cancelado = false;
    const lector = new FileReader();
    lector.onload = () => {
      if (!cancelado && typeof lector.result === 'string') {
        setUrlImagen(lector.result);
      }
    };
    lector.readAsDataURL(archivo);
    return () => {
      cancelado = true;
      lector.abort();
    };
  }, [archivo]);

  const actualizarMedidaMarco = useCallback(() => {
    const el = marcoRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMarcoSize({ ancho: rect.width, alto: rect.height });
  }, []);

  useEffect(() => {
    actualizarMedidaMarco();
    const el = marcoRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(actualizarMedidaMarco);
    observer.observe(el);
    return () => observer.disconnect();
  }, [actualizarMedidaMarco, aspectoId, urlImagen]);

  const escalaBase = marcoSize.ancho && marcoSize.alto && dimensiones.ancho && dimensiones.alto
    ? Math.max(marcoSize.ancho / dimensiones.ancho, marcoSize.alto / dimensiones.alto)
    : 1;

  const limitarOffset = useCallback((x, y, z = zoom) => {
    if (!marcoSize.ancho || !marcoSize.alto || !dimensiones.ancho || !dimensiones.alto) {
      return { x: 0, y: 0 };
    }
    const esc = escalaBase * z;
    const maxX = Math.max(0, (dimensiones.ancho * esc - marcoSize.ancho) / 2);
    const maxY = Math.max(0, (dimensiones.alto * esc - marcoSize.alto) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  }, [marcoSize, dimensiones, escalaBase, zoom]);

  const cambiarZoom = (nuevoZoom) => {
    const z = Math.min(3, Math.max(1, Number(nuevoZoom.toFixed(2))));
    setZoom(z);
    setOffset((actual) => limitarOffset(actual.x, actual.y, z));
  };

  const cambiarAspecto = (nuevoId) => {
    setAspectoId(nuevoId);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const iniciarGesto = (e) => {
    if (procesando) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setArrastrando(true);
    inicioArrastre.current = {
      x: e.clientX,
      y: e.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
  };

  const moverGesto = (e) => {
    if (!arrastrando) return;
    const dx = e.clientX - inicioArrastre.current.x;
    const dy = e.clientY - inicioArrastre.current.y;
    setOffset(limitarOffset(inicioArrastre.current.offsetX + dx, inicioArrastre.current.offsetY + dy));
  };

  const terminarGesto = (e) => {
    if (!arrastrando) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setArrastrando(false);
  };

  const confirmar = async () => {
    if (procesando || !imgRef.current || !dimensiones.ancho || !marcoSize.ancho) return;
    setProcesando(true);
    try {
      const esc = escalaBase * zoom;
      const anchoRender = dimensiones.ancho * esc;
      const altoRender = dimensiones.alto * esc;

      const xCrop = anchoRender / 2 - marcoSize.ancho / 2 - offset.x;
      const yCrop = altoRender / 2 - marcoSize.alto / 2 - offset.y;

      const sx = Math.max(0, xCrop / esc);
      const sy = Math.max(0, yCrop / esc);
      const sw = Math.min(dimensiones.ancho - sx, marcoSize.ancho / esc);
      const sh = Math.min(dimensiones.alto - sy, marcoSize.alto / esc);

      const maxLado = 1400;
      const factorSalida = Math.min(1, maxLado / Math.max(sw, sh));
      const outW = Math.max(1, Math.round(sw * factorSalida));
      const outH = Math.max(1, Math.round(sh * factorSalida));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No se pudo inicializar el editor de imagen');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgRef.current, sx, sy, sw, sh, 0, 0, outW, outH);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (resultado) => (resultado ? resolve(resultado) : reject(new Error('No se pudo generar la imagen'))),
          'image/jpeg',
          0.9
        );
      });

      const baseNombre = String(archivo.name ?? 'foto').replace(/\.[^.]+$/, '');
      const archivoFinal = new File([blob], `${baseNombre}.jpg`, { type: 'image/jpeg' });
      await onConfirmar(archivoFinal);
    } finally {
      setProcesando(false);
    }
  };

  if (!archivo) return null;

  const escala = escalaBase * zoom;
  const anchoRender = dimensiones.ancho * escala;
  const altoRender = dimensiones.alto * escala;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reencuadrar foto"
      className="fixed inset-0 z-[110] flex flex-col bg-slate-950/90 backdrop-blur-xs sm:items-center sm:justify-center sm:p-4"
    >
      <div className="flex h-full w-full flex-col bg-white sm:h-auto sm:max-h-[92vh] sm:max-w-lg sm:overflow-hidden sm:rounded-3xl sm:shadow-2xl">
        <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
          <button
            type="button"
            disabled={procesando}
            onClick={onCancelar}
            className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={17} aria-hidden /> Cancelar
          </button>
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Crop size={16} aria-hidden className="text-rose-600" /> Reencuadrar foto
          </p>
          <button
            type="button"
            disabled={procesando || !dimensiones.ancho}
            onClick={confirmar}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-rose-600 px-4 text-sm font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
          >
            <Check size={16} aria-hidden /> {procesando ? 'Listo...' : 'Usar foto'}
          </button>
        </header>

        <div className="flex flex-1 flex-col justify-center bg-slate-950 p-4">
          <div
            ref={marcoRef}
            onPointerDown={iniciarGesto}
            onPointerMove={moverGesto}
            onPointerUp={terminarGesto}
            onPointerCancel={terminarGesto}
            className={`relative mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-white/25 bg-slate-900 select-none touch-none ${proporcionActual.clase} ${
              arrastrando ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {urlImagen && (
              <img
                ref={imgRef}
                src={urlImagen}
                alt="Vista previa para reencuadrar"
                draggable={false}
                onLoad={(e) => {
                  setDimensiones({
                    ancho: e.currentTarget.naturalWidth,
                    alto: e.currentTarget.naturalHeight,
                  });
                  actualizarMedidaMarco();
                }}
                style={
                  anchoRender && altoRender
                    ? {
                        width: `${anchoRender}px`,
                        height: `${altoRender}px`,
                        maxWidth: 'none',
                        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                      }
                    : undefined
                }
                className="pointer-events-none absolute left-1/2 top-1/2 select-none"
              />
            )}

            {/* Cuadrícula guía de encuadre */}
            <div aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/15" />
              ))}
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-slate-300">
            Arrastrá la imagen para centrarla y ajustá el acercamiento
          </p>
        </div>

        <div className="space-y-3 border-t border-slate-200 bg-white p-4">
          {permitirCambiarAspecto && (
            <div className="flex items-center justify-center gap-2" role="group" aria-label="Formato de encuadre">
              {PROPORCIONES.map((prop) => {
                const activo = prop.id === aspectoId;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => cambiarAspecto(prop.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      activo
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {prop.etiqueta}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Alejar"
              disabled={zoom <= 1}
              onClick={() => cambiarZoom(zoom - 0.15)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Minus size={16} aria-hidden />
            </button>
            <input
              type="range"
              aria-label="Nivel de acercamiento"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => cambiarZoom(Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-rose-600"
            />
            <button
              type="button"
              aria-label="Acercar"
              disabled={zoom >= 3}
              onClick={() => cambiarZoom(zoom + 0.15)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Plus size={16} aria-hidden />
            </button>
            {(zoom > 1 || offset.x !== 0 || offset.y !== 0) && (
              <button
                type="button"
                aria-label="Restablecer encuadre"
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw size={15} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}