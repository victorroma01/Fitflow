/* ═══ nutrition/v5/categories ═══
   Nutrición V5 (solo en la versión de pruebas). Las 16 tarjetas de la Librería del diseño aprobado (categorias.json del paquete
   V5), en su orden y con sus identificadores, que no cambian, y su icono (src/img/nutrition/<id>.webp, en MEDIA.nutri).
   Hoy son grupos de la interfaz, no del catálogo: la Librería de Supabase (API v1) no tiene categorías (comprobado el
   29-11-2026), así que una tarjeta no filtra nada: abre búsquedas sugeridas, que buscan en todo el catálogo, y así lo dice.
   El propietario prepara las 16 categorías reales y search_foods_v2, que filtrará por ellas: entonces se rellena CATEGORY_API
   (la categoría real de cada tarjeta, según su contrato) y se activa el filtro en api.js (LIBRARY_API.category); la tarjeta,
   su vista y el buscador ya piden la búsqueda con su categoría (library.js), así que la interfaz no cambia.
   Define: CATEGORIES, CATEGORY_API, cardOf, apiCategory
*/
/** [id, nombre, búsquedas sugeridas]. Los nombres y las búsquedas van al inglés por el diccionario (i18n/en-nutricion5).
    @type {[string, string, string[]][]} */
export const CATEGORIES = [
  ['carne-aves', 'Carne y aves', ['Pollo', 'Pavo', 'Ternera', 'Cerdo', 'Jamón', 'Hamburguesa']],
  ['pescado-marisco', 'Pescado y marisco', ['Atún', 'Salmón', 'Merluza', 'Sardinas', 'Gambas', 'Bacalao']],
  ['huevos-lacteos', 'Huevos y lácteos', ['Huevos', 'Leche', 'Yogur', 'Queso', 'Kéfir', 'Requesón']],
  ['frutas', 'Frutas', ['Manzana', 'Plátano', 'Naranja', 'Fresas', 'Uvas', 'Piña']],
  ['verduras-hortalizas', 'Verduras y hortalizas', ['Tomate', 'Espinacas', 'Brócoli', 'Zanahoria', 'Pimiento', 'Lechuga']],
  ['cereales-derivados', 'Cereales y derivados', ['Arroz', 'Pasta', 'Avena', 'Cereales', 'Harina', 'Quinoa']],
  ['legumbres', 'Legumbres', ['Garbanzos', 'Lentejas', 'Alubias', 'Soja', 'Guisantes', 'Hummus']],
  ['frutos-secos-semillas', 'Frutos secos y semillas', ['Almendras', 'Nueces', 'Cacahuetes', 'Pistachos', 'Semillas de chía', 'Crema de cacahuete']],
  ['panaderia-reposteria', 'Panadería y repostería', ['Pan', 'Pan integral', 'Tostadas', 'Magdalenas', 'Croissant', 'Galletas']],
  ['aceites-grasas', 'Aceites y grasas', ['Aceite de oliva', 'Aceite de girasol', 'Mantequilla', 'Margarina']],
  ['bebidas', 'Bebidas', ['Agua', 'Zumo', 'Café', 'Té verde', 'Refresco', 'Bebida de avena']],
  ['platos-preparados', 'Platos preparados', ['Pizza', 'Lasaña', 'Tortilla', 'Croquetas', 'Ensalada', 'Sopa']],
  ['salsas-condimentos', 'Salsas y condimentos', ['Tomate frito', 'Mayonesa', 'Kétchup', 'Mostaza', 'Salsa de soja', 'Vinagre']],
  ['dulces-snacks', 'Dulces y snacks', ['Chocolate', 'Patatas fritas', 'Helado', 'Turrón', 'Gominolas', 'Bollería']],
  ['nutricion-deportiva', 'Nutrición deportiva', ['Proteína', 'Barrita proteica', 'Creatina', 'Bebida isotónica', 'Gel energético']],
  ['otros-alimentos', 'Otros alimentos', ['Edulcorante', 'Levadura', 'Caldo', 'Gelatina', 'Especias']]
];
/** La categoría real de la Librería de cada tarjeta (su id → el código que pida search_foods_v2). Vacía mientras la API no
    tenga categorías: ninguna tarjeta filtra. @type {Readonly<Record<string, string>>} */
const CATEGORY_API = Object.freeze({});
/** La tarjeta de ese id, o null. @param {string} id */
export const cardOf = id => CATEGORIES.find(c => c[0] == id) || null;
/** La categoría real de la tarjeta `id` para filtrar la búsqueda, o '' si no la tiene (hoy, ninguna). @param {string} id */
export const apiCategory = id => Object.prototype.hasOwnProperty.call(CATEGORY_API, id) ? CATEGORY_API[id] : '';
