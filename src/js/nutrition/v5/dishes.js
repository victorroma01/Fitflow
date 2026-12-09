/* ═══ nutrition/v5/dishes ═══
   Nutrición V5 (solo en la versión de pruebas). La pestaña «Platos guardados» y «Guardar plato» (el botón del centro del menú +),
   con lo de siempre: S.savedDishes, guardar con nutrition/templates (A.saveDish: una copia de los alimentos de la comida, con sus
   cantidades y valores, que sustituye a un plato del mismo nombre) y añadir con nutrition/add (A.addLibraryDish: una copia del
   plato entero en la comida de destino, que cierra la hoja; así un segundo toque no lo añade otra vez). Borrar un plato pregunta
   antes y aun así se puede deshacer.
   Define: dishes, validDish, dishItems, qtyText, missingData, itemLines, dishCard, dishesTab, saveDefault, prepareSave, saveView, dishDel  · acciones/registros: 7
*/
import { S, addState, saveState } from '../../core/state.js';
import { $, X, roundInt } from '../../core/util.js';
import { A, C, U } from '../../core/registry.js';
import { confirmDialog } from '../../core/ui.js';
import { toast } from '../../core/toast.js';
import { say, tr } from '../../core/i18n.js';
import { html, raw } from '../../core/html.js';
import { itemMacros, sumMacros } from '../../core/calc.js';
import { dayMeal, defaultMeal, fmtNum, fmtVal, ico, isOpen, mealCount, mealLabel, mealOptions, noteAdd, st, ui } from './state.js';
import { guardCopy } from './reuse.js';
/** Los platos guardados (S.savedDishes). */
const dishes = () => Array.isArray(S.savedDishes) ? S.savedDishes : [];
/** ¿Tiene forma de plato? (los de una copia dañada no se enseñan ni rompen la lista) @param {any} p */
const validDish = p => !!p && typeof p.n == 'string' && Array.isArray(p.it);
/** Sus alimentos (los que tienen nombre). @param {any} p */
const dishItems = p => p.it.filter((/** @type {any} */ x) => x && typeof x.n == 'string');
/** «150 g» o «200 ml». @param {any} it */
const qtyText = it => fmtNum(+it.g || 0) + ' ' + (it.u == 'ml' ? 'ml' : 'g');
/** ¿A alguno le faltan kcal, hidratos, proteínas o grasas? (de la Librería: sin dato no es cero) @param {any[]} items */
const missingData = items => items.some(it => Array.isArray(it.b) && [0, 1, 2, 3].some(k => it.b[k] == null));
/** Los alimentos y sus cantidades, uno por línea. @param {any[]} items */
const itemLines = items => html`<p class="n5-plate-items">${items.map((x, j) => html`${j ? html`<br>` : ''}${x.n} · ${qtyText(x)}`)}</p>`;
/** La tarjeta de un plato: nombre, kcal y cuántos alimentos, cuáles, sus macros y «Añadir». @param {any} p @param {number} i */
const dishCard = (p, i) => {
  const items = dishItems(p);
  const t = sumMacros(items.map(itemMacros));
  return html`
    <div class="n5-plate">
      <div class="n5-plate-head">
        <b>${p.n}</b>
        <button class="n5-close" data-a="n5DishDeleteAsk" data-i="${i}" aria-label="${say `Borrar el plato ${p.n}`}">
          ${ico('close', 18, 2)}
        </button>
      </div>
      <small class="n5-note">
        ${items.length == 1 ? say `${roundInt(t[0])} kcal · 1 alimento` : say `${roundInt(t[0])} kcal · ${items.length} alimentos`}
      </small>
      ${itemLines(items)}
      <div class="n5-three">
        <span class="c-ctx">${fmtVal(t[1], 'g')} C</span>
        <span class="c-ptx">${fmtVal(t[2], 'g')} P</span>
        <span class="c-gtx">${fmtVal(t[3], 'g')} G</span>
      </div>
      ${missingData(items) ? html`<p class="n5-note">A algún alimento le faltan datos: los totales pueden ser mayores.</p>` : ''}
      <button class="primary w-full" data-a="n5DishAdd" data-i="${i}">${say `Añadir plato a ${mealLabel(st.meal)}`}</button>
    </div>`;
};
/** La pestaña: los platos o, si no hay, cómo se guarda uno. */
export const dishesTab = () => {
  const l = dishes().map((p, i) => /** @type {[any, number]} */ ([p, i])).filter(x => validDish(x[0]));
  return html`
    <h2 class="n5-title">Platos guardados</h2>
    <p class="n5-note">Tus combinaciones, listas para reutilizar.</p>
    ${l.length ? l.map(x => dishCard(x[0], x[1])) : html`
      <div class="n5-empty">
        ${ico('bookmark', 30)}
        <p><b>Todavía no tienes platos guardados</b></p>
        <p class="n5-note">Registra una comida y guárdala para reutilizarla.</p>
      </div>`}
    <button class="w-full n5-secondary" data-a="n5SaveOpen">Guardar un plato</button>`;
};
/** La comida que se propone guardar: la que propone «Añadir a» si tiene alimentos; si no, la última del día que los tenga. */
const saveDefault = () => {
  const m = defaultMeal();
  if (dayMeal(m).length)
    return m;
  for (let i = mealCount() - 1; i >= 0; i--)
    if (dayMeal(i).length)
      return i;
  return m;
};
/** Prepara «Guardar plato» para la comida `m` (sin ella, saveDefault): el nombre que se propone es el de la comida, como al
    guardarla desde su tarjeta. @param {number | null} [m] */
export const prepareSave = m => {
  st.saveMeal = m == null ? saveDefault() : Math.max(0, Math.min(mealCount() - 1, +m || 0));
  st.saveName = mealLabel(st.saveMeal);
  st.saveTyped = false;
};
/** «Guardar plato»: la comida, lo que lleva, el nombre y «Guardar». */
export const saveView = () => {
  const items = dayMeal(st.saveMeal);
  const t = sumMacros(items.map(itemMacros));
  const name = String(st.saveName || '');
  const taken = dishes().some(p => validDish(p) && p.n == name.trim());
  return html`
    <p class="n5-note">Elige una comida de este día que ya tenga alimentos: se guarda una copia, con sus cantidades y valores.</p>
    <label class="n5-field" for="n5savemeal">Comida</label>
    <select id="n5savemeal" data-c="n5SaveMeal">${raw(mealOptions(st.saveMeal, true))}</select>
    ${items.length ? html`
      <div class="n5-card">
        <b>${fmtVal(t[0], 'kcal')}</b>
        ${itemLines(items)}
        ${missingData(items) ? html`<small class="n5-note">A algún alimento le faltan datos: el total puede ser mayor.</small>` : ''}
      </div>
    ` : html`<p class="n5-msg n5-warn">Esta comida no tiene alimentos: no hay nada que guardar.</p>`}
    <label class="n5-field" for="pn">Nombre del plato</label>
    <input id="pn" maxlength="80" autocomplete="off" placeholder="Por ejemplo: arroz con pollo" value="${name}" data-u="n5SaveName"
        data-enter="n5Save">
    <p id="n5taken" class="n5-note"${taken ? '' : ' hidden'}>Ya tienes un plato con este nombre: se sustituirá por este.</p>
    <button class="primary w-full" data-a="n5Save"${items.length ? '' : ' disabled'}>Guardar plato</button>
    <button class="w-full n5-secondary" data-a="n5Tab" data-v="dishes">Ver platos guardados</button>`;
};
/* — manejadores (registros A / C / U) — */
A.n5SaveOpen = () => {
  prepareSave(null);
  st.view = 'save';
  ui.paint();
};
C.n5SaveMeal = e => {
  st.saveMeal = Math.max(0, Math.min(mealCount() - 1, +e.value || 0));
  if (!st.saveTyped)
    st.saveName = mealLabel(st.saveMeal);
  ui.paint();
};
U.n5SaveName = v => {
  st.saveName = String(v).slice(0, 80);
  st.saveTyped = true;
  const w = $('#n5taken');
  if (w)
    w.hidden = !dishes().some(p => validDish(p) && p.n == st.saveName.trim());
};
/* guardar: con lo de siempre (A.saveDish, que cierra la hoja) y, al momento, la hoja otra vez en «Platos guardados» */
A.n5Save = () => {
  if (st.busy || !dayMeal(st.saveMeal).length)
    return;
  st.busy = true;
  const n = String(($('#pn') || {}).value || '').trim().slice(0, 80) || tr('Plato');
  const meal = st.meal;
  addState.m = st.saveMeal;
  A.saveDish();
  st.busy = false;
  ui.reopen('dishes', meal);
  toast(say `Plato «${n}» guardado`);
};
/* añadir el plato entero: con lo de siempre (A.addLibraryDish, que lo añade a addState.m y cierra la hoja) y decir a qué comida;
   antes, lo que lleva de la Librería se comprueba (reuse.js): si algo está bloqueado, no se añade */
A.n5DishAdd = i => {
  const p = dishes()[i];
  if (!validDish(p))
    return Promise.resolve();
  const m = st.meal;
  return guardCopy(p.it, () => {
    if (dishes()[i] !== p)
      return;
    A.addLibraryDish(i);
    if (!isOpen()) {
      noteAdd(m);
      toast(say `Plato «${p.n}» añadido a ${mealLabel(m)}`);
    }
  }, true);
};
/* borrar un plato: pregunta antes (y se puede deshacer) */
let dishDel = -1;
A.n5DishDeleteAsk = i => {
  const p = dishes()[i];
  if (!validDish(p))
    return;
  dishDel = i;
  confirmDialog('¿Borrar este plato?', say `«${X(p.n)}» deja de estar en tus platos guardados. Lo que ya anotaste en tus comidas no cambia.`, 'n5DishDelete', 'Borrar');
};
A.n5DishDelete = () => {
  const i = dishDel;
  dishDel = -1;
  const p = dishes()[i];
  if (!validDish(p))
    return;
  S.savedDishes.splice(i, 1);
  saveState();
  /* la lista de platos se queda donde estaba (no vuelve arriba al borrar uno de más abajo, ni al deshacerlo) */
  if (st.view == '' && st.tab == 'dishes')
    ui.paint(true);
  toast(say `Plato «${p.n}» borrado`, () => {
    S.savedDishes.splice(Math.min(i, S.savedDishes.length), 0, p);
    saveState();
    if (st.view == '' && st.tab == 'dishes')
      ui.paint(true);
  });
};
