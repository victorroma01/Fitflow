/* ═══ nutrition/v5/categories ═══
   Nutrición V5 (solo en la versión de pruebas). Las 16 tarjetas de la Librería del diseño aprobado (categorias.json del paquete
   V5), en su orden y con sus identificadores, que no cambian, y su icono (src/img/nutrition/<id>.webp, en MEDIA.nutri). Cada una
   es una categoría real de la Librería de Supabase (anexo 9A, §4: de 1 a 16), con la que se navega (browse_category_v1) y se
   busca dentro (search_foods_v2). Lo que no está clasificado no es de ninguna (tampoco de «Otros alimentos»): sale en la
   búsqueda general. No se enseñan cuántos productos tiene cada una (es una foto de la importación, no un recuento).
   Define: CATEGORIES, cardOf, apiCategory, categoryName
*/
import { trAs } from '../../core/i18n.js';
/** [id de la tarjeta, categoría de la Librería (1–16)], en el orden del diseño (que es el de sus números).
    @type {[string, number][]} */
export const CATEGORIES = [['carne-aves', 1], ['pescado-marisco', 2], ['huevos-lacteos', 3], ['frutas', 4], ['verduras-hortalizas', 5], ['cereales-derivados', 6], ['legumbres', 7], ['frutos-secos-semillas', 8], ['panaderia-reposteria', 9], ['aceites-grasas', 10], ['bebidas', 11], ['platos-preparados', 12], ['salsas-condimentos', 13], ['dulces-snacks', 14], ['nutricion-deportiva', 15], ['otros-alimentos', 16]];
/** La tarjeta de ese id, o null. @param {string} id */
export const cardOf = id => CATEGORIES.find(c => c[0] == id) || null;
/** La categoría de la Librería de la tarjeta `id` (1–16), o 0 si no es una tarjeta. @param {string} id */
export const apiCategory = id => (c => c ? c[1] : 0)(cardOf(id));
/** El nombre de la categoría `n` (1–16) en el idioma de la app, el de la tabla del anexo 9A (§4). En inglés no siempre es el de
    los grupos de Alimentos («Platos preparados» es «Prepared dishes» allí y «Ready meals» aquí): por eso va con trAs, que busca
    «categoría:…» en el diccionario. '' si no es una categoría. @param {number} n */
export const categoryName = n => {
  switch (n) {
    case 1:
      return trAs('categoría', 'Carne y aves');
    case 2:
      return trAs('categoría', 'Pescado y marisco');
    case 3:
      return trAs('categoría', 'Huevos y lácteos');
    case 4:
      return trAs('categoría', 'Frutas');
    case 5:
      return trAs('categoría', 'Verduras y hortalizas');
    case 6:
      return trAs('categoría', 'Cereales y derivados');
    case 7:
      return trAs('categoría', 'Legumbres');
    case 8:
      return trAs('categoría', 'Frutos secos y semillas');
    case 9:
      return trAs('categoría', 'Panadería y repostería');
    case 10:
      return trAs('categoría', 'Aceites y grasas');
    case 11:
      return trAs('categoría', 'Bebidas');
    case 12:
      return trAs('categoría', 'Platos preparados');
    case 13:
      return trAs('categoría', 'Salsas y condimentos');
    case 14:
      return trAs('categoría', 'Dulces y snacks');
    case 15:
      return trAs('categoría', 'Nutrición deportiva');
    case 16:
      return trAs('categoría', 'Otros alimentos');
  }
  return '';
};
