import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Error inesperado al mostrar Red Trejo:', error, info);
  }

  limpiarCacheYRecargar = () => {
    try {
      window.localStorage.removeItem('redtrejo_cache_v1');
    } catch (error) {
      console.error('No se pudo limpiar la caché local de Red Trejo:', error);
    } finally {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
        <section role="alert" className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <img src="/icono.png?v=3" alt="Red Trejo" className="mx-auto h-20 w-20 object-contain" />
          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Ups, algo salió mal al mostrar la pantalla
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            No te preocupes, podés recargar Red Trejo para volver a intentar.
          </p>
          <button type="button" onClick={() => window.location.reload()}
                  className="mt-6 w-full rounded-xl bg-[#1d4ed8] px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
            Recargar Red Trejo
          </button>
          <button type="button" onClick={this.limpiarCacheYRecargar}
                  className="mt-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500">
            Limpiar caché local y recargar
          </button>
        </section>
      </main>
    );
  }
}
