/* ═══ nutrition/v5/rows ═══
   Nutrición V5 (solo en la versión de pruebas): lo que cambia en la pestaña Nutrición, por sus enganches (nutrition/home,
   NUTRI_HOOKS). El resto de la pestaña (fecha, resumen, agua, tarjetas de comida) se pinta como siempre.
   · mealButtonsV5: cada comida se queda sin botones: «Añadir», «Guardar plato» y «Scan» pasan al menú + (fab.js), y «Buscar»
     (la búsqueda en internet de siempre) se quita, como pidió el propietario el 29-11-2026; esa búsqueda sigue en la Librería
     («¿No está?») y en Alimentos, cuando lo buscado no está en la lista.
   · itemRowV5: un alimento anotado, como siempre (la misma fila), y además con «ml» si se midió en ml y con «—» en lo que no
     tiene dato (los de la Librería: sin dato no es cero). En los totales cuenta como 0 (core/calc), y por eso afterTotalsV5 lo avisa.
   · afterTotalsV5: si a algún alimento del día le faltan kcal, hidratos, proteínas o grasas, lo dice bajo el resumen; debajo,
     lo copiado a ese día sin poder comprobarlo en la Librería (reuse.js: pendingView); y, desde el 11-12-2026, la tarjeta
     «Plantilla» (template.js: una sola plantilla), que sustituye a la de siempre.
   Define: unknownAt, itemRowV5, afterTotalsV5, mealButtonsV5
*/
import { html } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { round1, roundInt } from '../../core/util.js';
import { itemMacros, mealItems } from '../../core/calc.js';
import { pendingView } from './reuse.js';
import { templateCardV5 } from './template.js';
/** ¿Le falta al alimento `it` el valor `k` (0 kcal, 1 hidratos, 2 proteínas, 3 grasas)? @param {any} it @param {number} k */
const unknownAt = (it, k) => Array.isArray(it.b) && it.b[k] == null;
/** La fila de un alimento anotado (la de siempre, con su unidad y sus «sin dato»). @param {any} it @param {number} i @param {number} j */
export const itemRowV5 = (it, i, j) => {
  const v = itemMacros(it);
  /** @param {number} k @param {number} x */
  const val = (k, x) => unknownAt(it, k) ? '—' : x;
  const qty = it.u == 'ml' ? html`
    <span class="n5-qty">
      <input type="number" inputmode="decimal" min="0" max="5000" value="${it.g}" data-c="setItemGrams" data-i="${i}" data-j="${j}"
          aria-label="${say `Mililitros de ${it.n}`}">
      <small aria-hidden="true">ml</small>
    </span>
  ` : html`
    <input type="number" inputmode="decimal" min="0" max="5000" value="${it.g}" data-c="setItemGrams" data-i="${i}" data-j="${j}"
        aria-label="${say `Gramos de ${it.n}`}">`;
  return html`
    <div class="item">
      <div>
        ${it.n}<br>
        <small>${val(0, roundInt(v[0]))} kcal · C ${val(1, round1(v[1]))} P ${val(2, round1(v[2]))} G ${val(3, round1(v[3]))}</small>
      </div>
      ${qty}
      <button data-a="removeMealItem" data-i="${i}" data-j="${j}" aria-label="${say `Quitar ${it.n}`}" class="p-2-6 touch-target">✕</button>
    </div>`;
};
/** Bajo el resumen del día `m`: cuántos alimentos anotados no tienen todos sus valores (o nada), lo copiado sin comprobar y la
    tarjeta «Plantilla». @param {any} m */
export const afterTotalsV5 = m => {
  const n = Object.keys(m || {}).flatMap(i => mealItems(m, i)).filter(it => [0, 1, 2, 3].some(k => unknownAt(it, k))).length;
  return html`
    ${n ? html`
      <p class="n5-partial" role="note">
        ${n == 1 ? 'Totales incompletos: a un alimento anotado le faltan datos, que no se cuentan.' : say `Totales incompletos: a ${n} alimentos anotados les faltan datos, que no se cuentan.`}
      </p>` : ''}
    ${pendingView()}
    ${templateCardV5()}`;
};
/** Los botones de una comida: ninguno (lo que hacían está en el menú + y en la hoja «Añadir alimento»). */
export const mealButtonsV5 = () => '';
