/* ═══ nutrition/v5/index ═══
   Nutrición V5 (solo en la versión de pruebas: la importa pruebas/nutricion.js, y la app publicada no lleva nada de esto). El
   rediseño aprobado de Nutrición y la Librería de alimentos de Supabase: el botón + con su menú (fab), la hoja «Añadir alimento»
   con sus cuatro pestañas (sheet, library, dishes) y el escáner (scan), sobre lo de siempre; reuse, que no deja volver a
   anotar por otro camino (copias, el buscador de antes) un producto bloqueado en la Librería; y off, el buscador de Open Food
   Facts con sus resultados mirados en la Librería y sus textos limpios. En la pestaña cambian los botones de cada comida y
   las filas de lo anotado (rows, por los enganches de nutrition/home) y, desde el 11-12-2026, la plantilla, que es una sola
   (template); los datos, los objetivos, el agua, «Mis alimentos», los habituales y los platos son los de siempre, en la
   misma cuenta.
   Qué hace cada pieza, qué pide a Supabase y qué falta: src/js/nutrition/v5/README.md.
   Define: —
*/
import '../../i18n/en-nutricion5.js';
import { NUTRI_HOOKS } from '../home.js';
import { afterTotalsV5, itemRowV5, mealButtonsV5 } from './rows.js';
import './sheet.js';
import './fab.js';
import './reuse.js';
import './off.js';
NUTRI_HOOKS.itemRow = itemRowV5;
NUTRI_HOOKS.afterTotals = afterTotalsV5;
NUTRI_HOOKS.mealButtons = mealButtonsV5;
