import { Armchair, Bike, BookOpen, Cake, Camera, Car, CircleDot, Droplets, Dumbbell, Flame, Footprints, GraduationCap, Hammer, Hand, HeartPulse, Languages, Leaf, Package, PaintRoller, PawPrint, PlugZap, Puzzle, Refrigerator, Ruler, Scissors, Shirt, Smartphone, Sparkles, Truck, Tv, UtensilsCrossed, Watch, Wrench } from 'lucide-react';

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

export const POR_PAGINA = 10;

export const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const mensajeGuardado = (activo, edicion) => (edicion
  ? (activo ? 'Cambios guardados' : 'Cambios guardados · publicación pausada')
  : (activo ? 'Publicado con éxito' : 'Guardado como borrador pausado'));

export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const conCategoria = (tab, item) => ({
  ...item,
  categoria: SECCIONES[tab].porSlug[item.categoriaSlug]?.nombre ?? item.categoria ?? '',
});

export const textoBuscable = (tab, item) => {
  const cat = SECCIONES[tab].porSlug[item.categoriaSlug];
  const partes = tab === 'servicios'
    ? [item.nombre, item.descripcion]
    : [item.titulo, item.descripcion, item.barrio, item.estado];
  return normalizar([...partes, item.categoria, cat?.nombre, cat?.grupo, ...(cat?.claves ?? [])].join(' '));
};

/* ═════════ COMPONENTES DEL HOME ═════════ */
