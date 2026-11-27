import {
  Armchair, Bike, BookOpen, BriefcaseBusiness, Building2, Broom, Cake, Calculator, Camera, Car,
  Coffee, CircleDot, Droplets, Dumbbell, Flame, Footprints, GraduationCap, Hammer, Hand, HardHat,
  HeartPulse, House, Languages, Laptop, Leaf, Music, Package, PaintRoller, PawPrint, PlugZap,
  Puzzle, Refrigerator, Ruler, Scale, Scissors, Shirt, Smartphone, Sparkles, Stethoscope, Tag,
  Tractor, Truck, Tv, UtensilsCrossed, Watch, Wrench,
} from 'lucide-react';

export const ICONOS_CATEGORIA = [
  { clave: 'house', nombre: 'Hogar', grupo: 'Hogar y oficios', Icono: House },
  { clave: 'hardhat', nombre: 'Construcción', grupo: 'Hogar y oficios', Icono: HardHat },
  { clave: 'hammer', nombre: 'Herramientas', grupo: 'Hogar y oficios', Icono: Hammer },
  { clave: 'wrench', nombre: 'Plomería', grupo: 'Hogar y oficios', Icono: Wrench },
  { clave: 'zap', nombre: 'Electricidad', grupo: 'Hogar y oficios', Icono: PlugZap },
  { clave: 'paint', nombre: 'Pintura', grupo: 'Hogar y oficios', Icono: PaintRoller },
  { clave: 'tree', nombre: 'Jardinería', grupo: 'Hogar y oficios', Icono: Leaf },
  { clave: 'broom', nombre: 'Limpieza', grupo: 'Hogar y oficios', Icono: Broom },
  { clave: 'car', nombre: 'Auto / Mecánica', grupo: 'Transporte y campo', Icono: Car },
  { clave: 'bike', nombre: 'Moto / Bicicleta', grupo: 'Transporte y campo', Icono: Bike },
  { clave: 'truck', nombre: 'Fletes', grupo: 'Transporte y campo', Icono: Truck },
  { clave: 'tractor', nombre: 'Campo / Agro', grupo: 'Transporte y campo', Icono: Tractor },
  { clave: 'heart', nombre: 'Salud', grupo: 'Personas y educación', Icono: HeartPulse },
  { clave: 'stethoscope', nombre: 'Médico', grupo: 'Personas y educación', Icono: Stethoscope },
  { clave: 'peluqueria', nombre: 'Peluquería / Barbería', grupo: 'Personas y educación', Icono: Scissors },
  { clave: 'scissors', nombre: 'Peluquería / Estética', grupo: 'Personas y educación', Icono: Scissors },
  { clave: 'manicuria', nombre: 'Manicuría / Uñas', grupo: 'Personas y educación', Icono: Hand },
  { clave: 'dumbbell', nombre: 'Deportes', grupo: 'Personas y educación', Icono: Dumbbell },
  { clave: 'book', nombre: 'Educación', grupo: 'Personas y educación', Icono: BookOpen },
  { clave: 'graduation', nombre: 'Clases', grupo: 'Personas y educación', Icono: GraduationCap },
  { clave: 'laptop', nombre: 'Computación', grupo: 'Tecnología y gastronomía', Icono: Laptop },
  { clave: 'smartphone', nombre: 'Celulares', grupo: 'Tecnología y gastronomía', Icono: Smartphone },
  { clave: 'utensils', nombre: 'Comida', grupo: 'Tecnología y gastronomía', Icono: UtensilsCrossed },
  { clave: 'cake', nombre: 'Panadería', grupo: 'Tecnología y gastronomía', Icono: Cake },
  { clave: 'coffee', nombre: 'Café', grupo: 'Tecnología y gastronomía', Icono: Coffee },
  { clave: 'shirt', nombre: 'Indumentaria', grupo: 'Hogar, comercio y cultura', Icono: Shirt },
  { clave: 'footprints', nombre: 'Calzado', grupo: 'Hogar, comercio y cultura', Icono: Footprints },
  { clave: 'sofa', nombre: 'Muebles', grupo: 'Hogar, comercio y cultura', Icono: Armchair },
  { clave: 'refrigerator', nombre: 'Electrodomésticos', grupo: 'Hogar, comercio y cultura', Icono: Refrigerator },
  { clave: 'paw', nombre: 'Mascotas', grupo: 'Hogar, comercio y cultura', Icono: PawPrint },
  { clave: 'building', nombre: 'Inmuebles', grupo: 'Hogar, comercio y cultura', Icono: Building2 },
  { clave: 'music', nombre: 'Eventos / Música', grupo: 'Hogar, comercio y cultura', Icono: Music },
  { clave: 'camera', nombre: 'Fotografía', grupo: 'Oficios profesionales', Icono: Camera },
  { clave: 'scale', nombre: 'Legal', grupo: 'Oficios profesionales', Icono: Scale },
  { clave: 'calculator', nombre: 'Contable', grupo: 'Oficios profesionales', Icono: Calculator },
  { clave: 'flame', nombre: 'Gas', grupo: 'Oficios profesionales', Icono: Flame },
  { clave: 'briefcase', nombre: 'Servicios', grupo: 'Oficios profesionales', Icono: BriefcaseBusiness },
  { clave: 'tag', nombre: 'Varios / General', grupo: 'Oficios profesionales', Icono: Tag },
];

const ICONO_POR_CLAVE = new Map(ICONOS_CATEGORIA.map(({ clave, Icono }) => [clave, Icono]));
const ICONOS_VALIDOS = new Set([
  ...ICONO_POR_CLAVE.values(), CircleDot, Droplets, Hand, Languages, Package, Puzzle, Ruler, Sparkles, Tv, Watch,
]);

const normalizarNombreIcono = (nombre) => String(nombre ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function sugerirIconoPorNombre(nombre) {
  const texto = normalizarNombreIcono(nombre);
  if (/electrodom|heladera|lavarrop|microondas|refrigerador/.test(texto)) return 'refrigerator';
  if (/plomer|gasfit|fontaner|caner|llave/.test(texto)) return 'wrench';
  if (/electric|electr|electricidad|cable|energia/.test(texto)) return 'zap';
  if (/flet|mudan|camion|transporte/.test(texto)) return 'truck';
  if (/mecan|automov|auto|vehicul|coche/.test(texto)) return 'car';
  if (/moto|biciclet|bici/.test(texto)) return 'bike';
  if (/manicur|\bunas?\b/.test(texto)) return 'manicuria';
  if (/peluq|estet|belleza|barber/.test(texto)) return 'peluqueria';
  if (/ropa|indum|vestir|moda|textil/.test(texto)) return 'shirt';
  if (/celu|smartphone|telefon/.test(texto)) return 'smartphone';
  if (/comput|laptop|notebook|informat|tecnolog/.test(texto)) return 'laptop';
  if (/comida|gastronom|cocin|restaur|vianda/.test(texto)) return 'utensils';
  if (/panad|pastel|torta|pan\b/.test(texto)) return 'cake';
  if (/caf[eé]|barista/.test(texto)) return 'coffee';
  if (/mascota|perro|gato|veterin/.test(texto)) return 'paw';
  if (/hogar|casa|domest|manten/.test(texto)) return 'house';
  if (/jardin|poda|paisaj|planta/.test(texto)) return 'tree';
  if (/limpieza|limpiar|lavado/.test(texto)) return 'broom';
  if (/constru|albanil|obra|arquitect/.test(texto)) return 'hardhat';
  if (/pintur|pintor/.test(texto)) return 'paint';
  if (/herramient|ferreter|repuest/.test(texto)) return 'hammer';
  if (/campo|agro|rural|tractor/.test(texto)) return 'tractor';
  if (/salud|medic|clin|enferm|doctor/.test(texto)) return 'stethoscope';
  if (/gimn|deport|fitness/.test(texto)) return 'dumbbell';
  if (/educ|clase|profesor|escuela|libro/.test(texto)) return 'book';
  if (/calzad|zapato|zapatill/.test(texto)) return 'footprints';
  if (/mueble|sofa|sillon/.test(texto)) return 'sofa';
  if (/inmuebl|edificio|propiedad|terreno/.test(texto)) return 'building';
  if (/evento|musica|sonido|dj\b/.test(texto)) return 'music';
  if (/fotograf|foto\b/.test(texto)) return 'camera';
  if (/legal|abogad|justicia/.test(texto)) return 'scale';
  if (/contab|contador|impuest/.test(texto)) return 'calculator';
  if (/gasista|gas\b|calef/.test(texto)) return 'flame';
  if (/servicio|profesion|consultor/.test(texto)) return 'briefcase';
  return 'tag';
}

export function obtenerIconoCategoria(clave, nombre) {
  const sugerido = sugerirIconoPorNombre(nombre);
  if (ICONOS_VALIDOS.has(clave)) {
    return clave === Tag && sugerido !== 'tag' ? ICONO_POR_CLAVE.get(sugerido) : clave;
  }
  const claveNormalizada = typeof clave === 'string' ? clave.trim().toLowerCase() : '';
  if (!claveNormalizada || claveNormalizada === 'general' || claveNormalizada === 'tag') {
    return ICONO_POR_CLAVE.get(sugerido) ?? Tag;
  }
  return ICONO_POR_CLAVE.get(claveNormalizada) ?? ICONO_POR_CLAVE.get(sugerido) ?? Tag;
};
export const iconoCategoria = obtenerIconoCategoria;

export const GRUPOS_ICONOS_CATEGORIA = [...new Set(ICONOS_CATEGORIA.map(({ grupo }) => grupo))]
  .map((nombre) => ({ nombre, iconos: ICONOS_CATEGORIA.filter((icono) => icono.grupo === nombre) }));

export const GRUPOS_SERVICIOS = [
  { nombre: 'Hogar', categorias: [
    { slug: 'plomeros', nombre: 'Plomeros', Icono: Wrench, claves: ['plomero', 'plomeria', 'agua', 'caneria', 'destapacion'] },
    { slug: 'electricistas', nombre: 'Electricistas', Icono: PlugZap, claves: ['electricista', 'luz', 'electricidad', 'tablero'] },
    { slug: 'albaniles', nombre: 'Albañiles', Icono: Hammer, claves: ['albanil', 'construccion', 'obra', 'revoque'] },
    { slug: 'pintores', nombre: 'Pintores', Icono: PaintRoller, claves: ['pintor', 'pintura'] },
    { slug: 'carpinteria', nombre: 'Carpintería', Icono: Ruler, claves: ['carpintero', 'madera', 'muebles'] },
    { slug: 'jardineria', nombre: 'Jardinería', Icono: Leaf, claves: ['jardinero', 'jardin', 'poda', 'cesped'] },
    { slug: 'gasistas', nombre: 'Gasistas', Icono: Flame, claves: ['gasista', 'gas', 'estufa', 'calefon'] },
    { slug: 'limpieza', nombre: 'Limpieza', Icono: Sparkles, claves: ['limpiar', 'domestica', 'casa'] },
  ] },
  { nombre: 'Vehículos', categorias: [
    { slug: 'mecanicos', nombre: 'Mecánicos', Icono: Car, claves: ['mecanico', 'auto', 'coche', 'moto', 'taller'] },
    { slug: 'fletes', nombre: 'Fletes', Icono: Truck, claves: ['flete', 'mudanza', 'camion', 'transporte'] },
    { slug: 'gomeria', nombre: 'Gomería', Icono: CircleDot, claves: ['gomero', 'cubierta', 'neumatico', 'auto'] },
    { slug: 'lavadero', nombre: 'Lavadero', Icono: Droplets, claves: ['lavado', 'auto'] },
  ] },
  { nombre: 'Educación', categorias: [
    { slug: 'profesores', nombre: 'Profesores', Icono: GraduationCap, claves: ['profe', 'profesor', 'clases', 'particular'] },
    { slug: 'apoyo-escolar', nombre: 'Apoyo escolar', Icono: BookOpen, claves: ['escuela', 'tarea', 'primaria'] },
    { slug: 'idiomas', nombre: 'Idiomas', Icono: Languages, claves: ['ingles', 'idioma', 'frances'] },
  ] },
  { nombre: 'Belleza y salud', categorias: [
    { slug: 'peluquerias', nombre: 'Peluquerías', Icono: Scissors, claves: ['peluquero', 'peluquera', 'corte', 'pelo'] },
    { slug: 'manicuria', nombre: 'Manicuría', Icono: Hand, claves: ['unas', 'manicura', 'belleza'] },
    { slug: 'kinesiologia', nombre: 'Kinesiología', Icono: HeartPulse, claves: ['kinesiologo', 'masajes', 'rehabilitacion'] },
  ] },
  { nombre: 'Comida y compras', categorias: [
    { slug: 'delivery', nombre: 'Delivery', Icono: Bike, claves: ['reparto', 'cadete', 'pedidos'] },
    { slug: 'viandas', nombre: 'Viandas', Icono: UtensilsCrossed, claves: ['comida', 'almuerzo', 'menu'] },
    { slug: 'panaderia', nombre: 'Panadería y tortas', Icono: Cake, claves: ['pan', 'tortas', 'facturas', 'pastelero'] },
  ] },
  { nombre: 'Otros servicios', categorias: [
    { slug: 'costura', nombre: 'Costura', Icono: Shirt, claves: ['costurera', 'arreglos', 'ropa'] },
    { slug: 'fotografia', nombre: 'Fotografía', Icono: Camera, claves: ['fotografo', 'fotos', 'eventos'] },
    { slug: 'mascotas', nombre: 'Mascotas', Icono: PawPrint, claves: ['veterinario', 'perro', 'gato', 'paseador'] },
  ] },
];

export const GRUPOS_CLASIFICADOS = [
  { nombre: 'Vehículos', categorias: [
    { slug: 'vehiculos', nombre: 'Vehículos', Icono: Car, claves: ['auto', 'autos', 'camioneta', 'moto', 'motos', 'bici', 'bicicleta', 'rodado'] },
    { slug: 'repuestos', nombre: 'Repuestos', Icono: Wrench, claves: ['repuesto', 'cubierta', 'bateria', 'accesorio'] },
  ] },
  { nombre: 'Hogar', categorias: [
    { slug: 'muebles', nombre: 'Muebles', Icono: Armchair, claves: ['mesa', 'silla', 'sillon', 'cama', 'ropero', 'placard'] },
    { slug: 'electrodomesticos', nombre: 'Electrodomésticos', Icono: Refrigerator, claves: ['heladera', 'lavarropas', 'cocina', 'microondas'] },
    { slug: 'herramientas', nombre: 'Herramientas', Icono: Hammer, claves: ['taladro', 'amoladora', 'bosch', 'herramienta'] },
    { slug: 'jardin', nombre: 'Jardín', Icono: Leaf, claves: ['planta', 'maceta', 'cortadora'] },
  ] },
  { nombre: 'Moda', categorias: [
    { slug: 'ropa', nombre: 'Ropa', Icono: Shirt, claves: ['campera', 'remera', 'pantalon', 'vestido', 'abrigo'] },
    { slug: 'calzado', nombre: 'Calzado', Icono: Footprints, claves: ['zapatillas', 'botas', 'zapatos'] },
    { slug: 'accesorios', nombre: 'Accesorios', Icono: Watch, claves: ['reloj', 'cartera', 'mochila', 'lentes'] },
  ] },
  { nombre: 'Tecnología', categorias: [
    { slug: 'electronica', nombre: 'Electrónica', Icono: Tv, claves: ['tele', 'televisor', 'smart', 'consola', 'notebook', 'compu'] },
    { slug: 'celulares', nombre: 'Celulares', Icono: Smartphone, claves: ['celular', 'telefono', 'iphone', 'samsung'] },
  ] },
  { nombre: 'Otros', categorias: [
    { slug: 'deportes', nombre: 'Deportes', Icono: Dumbbell, claves: ['pesas', 'pelota', 'gimnasio'] },
    { slug: 'juguetes', nombre: 'Juguetes', Icono: Puzzle, claves: ['juego', 'nene', 'bebe'] },
    { slug: 'varios', nombre: 'Varios', Icono: Package, claves: ['otros', 'usado'] },
  ] },
];

const armarCatalogo = (grupos, slugsPopulares) => {
  const categorias = grupos.flatMap((g) => g.categorias.map((c) => ({ ...c, grupo: g.nombre })));
  const porSlug = Object.fromEntries(categorias.map((c) => [c.slug, c]));
  return { grupos, porSlug, populares: slugsPopulares.map((s) => porSlug[s]).filter(Boolean) };
};

export const SECCIONES = {
  servicios: {
    ...armarCatalogo(GRUPOS_SERVICIOS, ['plomeros', 'electricistas', 'albaniles', 'mecanicos', 'profesores', 'peluquerias', 'delivery']),
    placeholder: '¿Qué servicio buscás? (ej. plomero, auto...)',
    tituloTodos: 'Todos los servicios',
    unidad: { singular: 'servicio', plural: 'servicios' },
    vacioCategoria: 'Todavía no hay nadie en esta categoría. ¿Trabajás de esto? Tocá Publicar para sumarte gratis.',
  },
  clasificados: {
    ...armarCatalogo(GRUPOS_CLASIFICADOS, ['vehiculos', 'ropa', 'electronica', 'muebles', 'deportes', 'herramientas', 'varios']),
    placeholder: '¿Qué estás buscando comprar?',
    tituloTodos: 'Todos los artículos',
    unidad: { singular: 'artículo', plural: 'artículos' },
    vacioCategoria: 'Todavía no hay artículos en esta categoría. ¿Tenés algo para vender? Tocá Publicar.',
  },
};

function contextoCategoria(valor) {
  const clave = normalizar(valor);
  if (clave.includes('ambos')) return 'AMBOS';
  if (clave.includes('serv')) return 'SERVICIO';
  if (clave.includes('clasif') || clave.includes('product') || clave.includes('compra')) return 'PRODUCTO';
  return 'AMBOS';
}

function slugCategoria(nombre) {
  return normalizar(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function normalizarCategorias(valor) {
  const lista = Array.isArray(valor) ? valor
    : Array.isArray(valor?.categorias) ? valor.categorias
      : Array.isArray(valor?.data) ? valor.data : [];
  return lista.flatMap((categoria, indice) => {
    if (!categoria || typeof categoria !== 'object' || Array.isArray(categoria)) return [];
    const nombre = typeof categoria.nombre === 'string' ? categoria.nombre.trim()
      : typeof categoria.name === 'string' ? categoria.name.trim() : '';
    if (!nombre) return [];
    const contexto = contextoCategoria(categoria.contexto ?? categoria.tipo);
    const icono = typeof categoria.icono === 'string' && categoria.icono.trim()
      ? categoria.icono.trim().toLowerCase()
      : 'tag';
    const posicionSolicitada = Number(categoria.posicion ?? categoria.orden);
    const claves = Array.isArray(categoria.claves)
      ? categoria.claves.filter((clave) => typeof clave === 'string')
      : typeof categoria.claves === 'string'
        ? categoria.claves.split(',').map((clave) => clave.trim()).filter(Boolean)
        : [];
    return [{
      ...categoria,
      nombre,
      slug: typeof categoria.slug === 'string' && categoria.slug.trim()
        ? categoria.slug.trim() : slugCategoria(nombre),
      contexto,
      icono,
      Icono: iconoCategoria(icono, nombre),
      posicion: Number.isFinite(posicionSolicitada) ? posicionSolicitada : indice + 1,
      grupo: typeof categoria.grupo === 'string' && categoria.grupo.trim()
        ? categoria.grupo.trim()
        : contexto === 'PRODUCTO' ? 'Compra / Venta' : 'Servicios',
      claves,
      cantidadServicios: Number(categoria.cantidadServicios) || 0,
      cantidadProductos: Number(categoria.cantidadProductos) || 0,
      activa: categoria.activa !== false && categoria.activo !== false,
    }];
  });
}

export const CATEGORIAS_BASE = normalizarCategorias([
  ...GRUPOS_SERVICIOS.flatMap((grupo) => grupo.categorias.map((categoria) => ({
    id: `base-servicio-${categoria.slug}`,
    nombre: categoria.nombre,
    slug: categoria.slug,
    contexto: 'SERVICIO',
    grupo: grupo.nombre,
    icono: ICONOS_CATEGORIA.find(({ Icono }) => Icono === categoria.Icono)?.clave ?? 'tag',
  }))).map((categoria, indice) => ({ ...categoria, posicion: indice + 1 })),
  ...GRUPOS_CLASIFICADOS.flatMap((grupo) => grupo.categorias.map((categoria) => ({
    id: `base-producto-${categoria.slug}`,
    nombre: categoria.nombre,
    slug: categoria.slug,
    contexto: 'PRODUCTO',
    grupo: grupo.nombre,
    icono: ICONOS_CATEGORIA.find(({ Icono }) => Icono === categoria.Icono)?.clave ?? 'tag',
  }))).map((categoria, indice) => ({ ...categoria, posicion: indice + 1 })),
]);

export const CATEGORIAS_CACHE_KEY = 'redtrejo_categorias_cache';

export function leerCategoriasCache() {
  try {
    const guardadas = localStorage.getItem(CATEGORIAS_CACHE_KEY);
    if (!guardadas) return CATEGORIAS_BASE;
    const normalizadas = normalizarCategorias(JSON.parse(guardadas));
    if (normalizadas.length === 0) {
      try { localStorage.removeItem(CATEGORIAS_CACHE_KEY); } catch { /* Caché opcional. */ }
      return CATEGORIAS_BASE;
    }
    return normalizadas;
  } catch {
    try { localStorage.removeItem(CATEGORIAS_CACHE_KEY); } catch { /* Caché opcional. */ }
    return CATEGORIAS_BASE;
  }
}

export function guardarCategoriasCache(categorias) {
  const normalizadas = normalizarCategorias(categorias);
  try {
    const serializables = normalizadas.map((categoria) => {
      const serializable = { ...categoria };
      delete serializable.Icono;
      return serializable;
    });
    localStorage.setItem(CATEGORIAS_CACHE_KEY, JSON.stringify(serializables));
  } catch {
    // La vista sigue funcionando aunque el navegador no permita persistir localStorage.
  }
}

export function categoriasIguales(primera, segunda) {
  return JSON.stringify(primera) === JSON.stringify(segunda);
}

const esCategoriaGeneral = (categoria) => /\b(varios|otros)\b/.test(
  normalizar(`${categoria?.slug ?? ''} ${categoria?.nombre ?? ''}`)
) || normalizar(`${categoria?.slug ?? ''} ${categoria?.nombre ?? ''}`).includes('otros servicios');

const conGeneralAlFinal = (categorias) => [
  ...categorias.filter((categoria) => !esCategoriaGeneral(categoria)),
  ...categorias.filter((categoria) => esCategoriaGeneral(categoria)
    && !normalizar(`${categoria.slug} ${categoria.nombre}`).includes('varios')),
  ...categorias.filter((categoria) => esCategoriaGeneral(categoria)
    && normalizar(`${categoria.slug} ${categoria.nombre}`).includes('varios')),
];

export function seccionesConCategorias(categoriasApi) {
  if (!Array.isArray(categoriasApi) || categoriasApi.length === 0) return SECCIONES;
  const armarSeccion = (tab) => {
    const contexto = tab === 'servicios' ? 'SERVICIO' : 'PRODUCTO';
    const lista = conGeneralAlFinal(categoriasApi
      .filter((categoria) => categoria && categoria.activa !== false
        && (categoria.contexto === contexto || categoria.contexto === 'AMBOS'))
      .slice()
      .sort((a, b) => Number(a.posicion ?? 0) - Number(b.posicion ?? 0))
      .map((categoria) => ({
        ...categoria,
        nombre: typeof categoria.nombre === 'string' ? categoria.nombre : '',
        slug: typeof categoria.slug === 'string' ? categoria.slug : '',
        Icono: iconoCategoria(categoria.icono, categoria.nombre),
        claves: Array.isArray(categoria.claves) ? categoria.claves : [],
      }))
      .filter((categoria) => categoria.nombre && categoria.slug));
    if (lista.length === 0) return { ...SECCIONES[tab], grupos: [], porSlug: {}, populares: [] };

    const gruposPorNombre = new Map();
    lista.forEach((categoria) => {
      const nombreGrupo = esCategoriaGeneral(categoria) ? '__general__' : categoria.grupo;
      if (!gruposPorNombre.has(nombreGrupo)) gruposPorNombre.set(nombreGrupo, []);
      gruposPorNombre.get(nombreGrupo).push(categoria);
    });
    const grupos = [...gruposPorNombre.entries()].map(([nombre, items]) => ({
      nombre: nombre === '__general__' ? 'Varios' : nombre, categorias: items,
    }));
    const porSlug = Object.fromEntries(lista.map((categoria) => [categoria.slug, categoria]));
    const generales = lista.filter(esCategoriaGeneral);
    const generalVisible = generales.find((categoria) => normalizar(`${categoria.slug} ${categoria.nombre}`).includes('varios'))
      ?? generales.at(-1);
    const populares = [
      ...lista.filter((categoria) => !esCategoriaGeneral(categoria)).slice(0, generales.length ? 6 : 7),
      ...(generalVisible ? [generalVisible] : []),
    ];
    return { ...SECCIONES[tab], grupos, porSlug, populares };
  };
  return { servicios: armarSeccion('servicios'), clasificados: armarSeccion('clasificados') };
}

export const POR_PAGINA = 10;

export const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const mensajeGuardado = (activo, edicion) => (edicion
  ? (activo ? 'Cambios guardados' : 'Cambios guardados · publicación pausada')
  : (activo ? 'Publicado con éxito' : 'Guardado como borrador pausado'));

export const conCategoria = (tab, item, secciones = SECCIONES) => ({
  ...item,
  categoria: secciones[tab].porSlug[item?.categoriaSlug]?.nombre
    ?? (typeof item?.categoria === 'string' ? item.categoria : ''),
  categoriaIcono: secciones[tab].porSlug[item?.categoriaSlug]?.Icono ?? item?.categoriaIcono,
});

export const textoBuscable = (tab, item, seccion = SECCIONES[tab]) => {
  const cat = seccion.porSlug[item.categoriaSlug];
  const partes = tab === 'servicios'
    ? [item.nombre, item.descripcion]
    : [item.titulo, item.descripcion, item.barrio, item.estado];
  return normalizar([...partes, item.categoria, cat?.nombre, cat?.grupo, ...(cat?.claves ?? [])].join(' '));
};

/* ═════════ COMPONENTES DEL HOME ═════════ */
