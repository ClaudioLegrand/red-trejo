import { useEffect, useState } from 'react';
import { api } from './services/api';
import { Search, Phone, Star, ShieldCheck, Clock, MapPin, Bus, Pill, AlertTriangle } from 'lucide-react';

export default function App() {
  const [pueblo, setPueblo] = useState(null);
  const [banners, setBanners] = useState([]);
  const [profesionales, setProfesionales] = useState([]);
  const [clasificados, setClasificados] = useState([]);
  const [tab, setTab] = useState('servicios'); // 'servicios' | 'clasificados'
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [dataPueblo, dataBanners, dataProf, dataClas] = await Promise.all([
          api.obtenerPueblo(),
          api.obtenerBanners(),
          api.obtenerProfesionales(),
          api.obtenerClasificados(),
        ]);
        setPueblo(dataPueblo);
        setBanners(dataBanners);
        setProfesionales(dataProf);
        setClasificados(dataClas);
      } catch (err) {
        console.error(err);
        setError('No se pudo conectar con el servidor Java (¿está corriendo en el puerto 8080?).');
      } finally {
        setCargando(false);
      }
    }
    cargarDatos();
  }, []);

  const profFiltrados = profesionales.filter((p) =>
    `${p.nombre} ${p.categoria} ${p.descripcion || ''}`.toLowerCase().includes(busqueda.toLowerCase())
  );

  const clasFiltrados = clasificados.filter((c) =>
    `${c.titulo} ${c.categoria} ${c.descripcion || ''}`.toLowerCase().includes(busqueda.toLowerCase())
  );

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 font-medium">
        Cargando Red Trejo desde el servidor...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md bg-white border border-red-200 rounded-2xl p-6 text-center shadow-sm">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800 mb-2">Error de conexión</h2>
          <p className="text-sm text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Header */}
      <header className="bg-emerald-700 text-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Red Trejo</h1>
            <p className="text-emerald-100 text-sm">Guía de servicios, clasificados e info del pueblo</p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar plomero, auto, muebles..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-6 space-y-8">
        {/* Módulos Fijos del Pueblo */}
        {pueblo && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm mb-1">
                <Pill className="w-4 h-4" /> Farmacia de turno
              </div>
              {pueblo.farmacia ? (
                <>
                  <p className="font-bold text-slate-800">{pueblo.farmacia.nombre}</p>
                  <p className="text-xs text-slate-500">{pueblo.farmacia.direccion}</p>
                </>
              ) : (
                <p className="text-xs text-slate-500">Sin turno cargado</p>
              )}
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm mb-1">
                <Bus className="w-4 h-4" /> Próximos colectivos
              </div>
              <p className="text-xs text-slate-600">
                <strong>Salidas:</strong>{' '}
                {pueblo.colectivos.salida.slice(0, 3).map((c) => `${c.hora} (${c.destino})`).join(' · ')}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                <strong>Entradas:</strong>{' '}
                {pueblo.colectivos.entrada.slice(0, 3).map((c) => `${c.hora} (${c.origen})`).join(' · ')}
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 text-rose-600 font-semibold text-sm mb-1">
                <AlertTriangle className="w-4 h-4" /> Emergencias S.O.S
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {pueblo.emergencias.map((em) => (
                  <a
                    key={em.id}
                    href={`tel:${em.telefono}`}
                    className="text-xs bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-lg font-medium hover:bg-rose-100"
                  >
                    {em.nombre}: {em.telefono}
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Banners Patrocinados */}
        {banners.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    {b.anunciante}
                  </span>
                  <h3 className="font-bold text-slate-900">{b.titulo}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{b.detalle}</p>
                </div>
                {b.etiqueta && (
                  <div className="bg-amber-500 text-white px-3 py-2 rounded-xl text-center shrink-0">
                    <div className="text-lg font-extrabold leading-none">{b.etiqueta}</div>
                    {b.sub && <div className="text-[10px] uppercase font-bold mt-0.5">{b.sub}</div>}
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Selector de Pestañas */}
        <div className="flex gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setTab('servicios')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              tab === 'servicios'
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Servicios ({profFiltrados.length})
          </button>
          <button
            onClick={() => setTab('clasificados')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              tab === 'clasificados'
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Compra / Venta ({clasFiltrados.length})
          </button>
        </div>

        {/* Listado de Servicios */}
        {tab === 'servicios' && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profFiltrados.map((p) => (
              <article
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">
                      {p.categoria}
                    </span>
                    {p.plan === 'premium' && (
                      <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        DESTACADO
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-lg text-slate-900 flex items-center gap-1.5">
                    {p.nombre}
                    {p.verificado && <ShieldCheck className="w-4 h-4 text-sky-500" />}
                  </h3>

                  <div className="flex items-center gap-1 text-sm text-amber-500 font-semibold mt-1">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span>{p.promedio.toFixed(1)}</span>
                    <span className="text-xs text-slate-400 font-normal">({p.totalVotos} reseñas)</span>
                  </div>

                  <p className="text-sm text-slate-600 mt-3 line-clamp-3">{p.descripcion}</p>

                  {p.horarios && (
                    <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> {p.horarios}
                    </p>
                  )}
                </div>

                {p.telefono && (
                  <a
                    href={`tel:${p.telefono}`}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold py-2 rounded-xl transition"
                  >
                    <Phone className="w-4 h-4" /> Llamar ({p.telefono})
                  </a>
                )}
              </article>
            ))}
          </section>
        )}

        {/* Listado de Clasificados */}
        {tab === 'clasificados' && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clasFiltrados.map((c) => (
              <article
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                      {c.categoria}
                    </span>
                    <span className="text-xs uppercase font-bold text-slate-500">{c.estado}</span>
                  </div>

                  <h3 className="font-bold text-lg text-slate-900">{c.titulo}</h3>

                  {c.precio && (
                    <p className="text-xl font-extrabold text-emerald-700 mt-1">
                      ${c.precio.toLocaleString('es-AR')}
                    </p>
                  )}

                  <p className="text-sm text-slate-600 mt-2">{c.descripcion}</p>

                  {c.barrio && (
                    <p className="text-xs text-slate-500 mt-3 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {c.barrio} · {c.vendedor}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}