/* ═══ library/picker ═══
   Selector para añadir ejercicios al día.
   Define: addToDay, pickState, pickBody, pickSheet  · acciones/registros: 6
*/
import { say, tr } from '../core/i18n.js';
import { $, typedName } from '../core/util.js';
import { toast } from '../core/toast.js';
import { exerciseNamed } from './custom.js';
import { A, U } from '../core/registry.js';
import { EXERCISES } from '../data/library.js';
import { S, saveState, setAddState, W } from '../core/state.js';
import { sheet } from '../core/ui.js';
import { R } from '../core/render.js';
import { categoryOf, exAll, exCellHtml, exCompare, exSearchText } from './model.js';
import { equipDropdown, equipIn, equipMatch, filterOpen, filterRow, groupChips, groupDropdown, groupMatch } from './filters.js';
import { saveSession } from '../workout/resume.js';
import { newPlanEx } from '../workout/targets.js';
import { prefillSets } from '../workout/progression.js';
import { html, raw } from '../core/html.js';
/** Añade un ejercicio al día seleccionado. Si hay un entreno en curso, añade también sus series (si no, la sesión no podría pintarlo). */
const addToDay = n => {
  const d = S.plan[S.selectedDay];
  const ex = newPlanEx(n);
  d.ex.push(ex);
  if (d.n == 'Descanso')
    d.n = 'Entreno';
  if (W) {
    const sets = Array.from({ length: ex.s }, () => ({ r: 10, w: S.lastWeights[n] || '', ok: 0 }));
    prefillSets(ex, sets);
    W.sets.push(sets);
    saveSession();
  }
  saveState();
};
A.libraryAddToDay = (i, b) => {
  addToDay(EXERCISES.concat(S.customExercises)[i].n);
  R();
  b.textContent = tr('✓ Añadido');
};
export let pickState = { g: '', gs: [], q: '', eq: [] };
export const pickBody = () => {
  const al = exAll().map((e, i) => ({ e, i }));
  const q = pickState.q.toLowerCase().trim();
  const bq = al.filter(o => !q || exSearchText(o.e).includes(q));
  const base = bq.filter(o => groupMatch(pickState.gs, o.e));
  const l = base.filter(o => equipMatch(pickState.eq, o.e)).sort((a, b) => exCompare(a.e, b.e));
  const lim = 120;
  return filterRow(groupDropdown('pkg', pickState.gs, bq.map(o => o.e)), equipDropdown('pk', pickState.eq, equipIn(base.map(o => o.e)), base.map(o => o.e), 1)) + l.slice(0, lim).map((o, row) => html`
    <div class="item item-split cur-pointer" data-a="pickerAdd" data-i="${o.i}" role="button" tabindex="0">
      <span class="exercise-cell">${exCellHtml(o.e, row)}</span>
      <small class="muted">Añadir +</small>
    </div>
  `).join('') + (l.length > lim ? html`<p class="muted ta-c">Mostrando ${lim} de ${l.length}. Usa la búsqueda o un grupo.</p>` : '') || html`<p class="muted">Sin resultados.</p>`;
};
function pickSheet() {
  return html`
    <h3>Añadir ejercicio</h3>
    <input placeholder="Buscar por nombre, músculo o equipo" aria-label="Buscar ejercicio" data-u="pickerSearch" value="${pickState.q}">
    <div id="pkr">${raw(pickBody())}</div>
    <label>Crear ejercicio nuevo</label>
    <div class="grid-2 cols-1fr-auto">
      <input id="xn" maxlength="80" placeholder="Nombre" aria-label="Nombre del ejercicio nuevo">
      <button class="primary" data-a="newExerciseSave">Crear</button>
    </div>`;
}
A.openPicker = () => {
  pickState = { g: '', gs: [], q: '', eq: [] };
  filterOpen.pk = 0;
  filterOpen.pkg = 0;
  setAddState({ cat: 'Culturismo' });
  sheet(pickSheet());
};
A.pickerGroup = (i, b) => {
  pickState.g = b.dataset.v;
  pickState.eq = [];
  $('#pkgc').innerHTML = groupChips(pickState.g, 'pickerGroup');
  $('#pkr').innerHTML = pickBody();
};
U.pickerSearch = v => {
  pickState.q = v;
  $('#pkr').innerHTML = pickBody();
};
/* — manejadores de esta función (registros A / C / U) — */
A.pickerAdd = i => {
  addToDay(EXERCISES.concat(S.customExercises)[i].n);
  sheet();
  R();
};
A.newExerciseSave = () => {
  const n = typedName($('#xn').value, '', 80);
  if (!n)
    return;
  /* con el nombre de uno que ya existe (sin mirar mayúsculas ni tildes) no se crea otro igual: se añade ese al día */
  const had = exerciseNamed(n);
  if (had)
    toast(say `«${had.n}» ya existe: se ha añadido al día`);
  else
    S.customExercises.push({ n, c: categoryOf(pickState.g), g: 'Propio', t: 'Personalizado', p: [], s: [], q: 'Otro' });
  addToDay(had ? had.n : n);
  sheet();
  R();
};
