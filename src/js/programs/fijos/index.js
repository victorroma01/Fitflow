/* ═══ programs/fijos ═══
   Solo en la versión de pruebas (pruebas/programas.js; README.md), pedido por el propietario el 14-12-2026 (la decisión 29
   del informe):
   - Un programa predefinido no se modifica: solo se cambia un ejercicio por otro («Cambiar» en Overview, el Swap del entreno y
     «Rotar ejercicios»), el orden de los ejercicios de un día (en Overview, al editar, arrastrándolos: programs/arrastrar,
     pedido el 16-12-2026) y el orden de los días de la semana en curso (orden.js), que la semana siguiente vuelve al del
     programa. Las acciones que lo cambiarían no hacen nada y lo dicen; en Overview, al editar, de cada ejercicio quedan
     «Cambiar» y sus tres rayas para moverlo.
   - En un programa propio, quitar el último ejercicio de un día lo deja de descanso: antes se pregunta.
   Lo que se ve distinto en módulos de la app publicada (Overview, la Librería, el menú y el reparto de los días de la semana)
   va en pruebas/parches/01-fijos.json, que build.py aplica a la copia de la versión de pruebas. Esos parches llaman a lo que este módulo
   deja en globalThis.ffPruebas: la app publicada no cambia.
   Define: LOCKED, lockedToast, wrapAction, lockA, pendingRemoval, removeOne, clearOrder, swapOnly, fixedNote, addButton, hooks  · acciones/registros: 1
*/
import { say } from '../../core/i18n.js';
import { X } from '../../core/util.js';
import { A, C } from '../../core/registry.js';
import { S, saveState, W, weekView } from '../../core/state.js';
import { toast } from '../../core/toast.js';
import { confirmDialog } from '../../core/ui.js';
import { R } from '../../core/render.js';
import { html } from '../../core/html.js';
import { fixedPlan, menuItems, weekSlot } from './orden.js';
import '../../i18n/en-programas-fijos.js';
const LOCKED = 'En los programas predefinidos solo se cambian unos ejercicios por otros, su orden y el de los días de esta semana';
const lockedToast = () => {
  toast(LOCKED);
  R();
};
/** Cambia la acción `name` del registro `reg` (A o C) por `f`, que recibe la de siempre y sus argumentos.
    @param {Record<string, any>} reg @param {string} name @param {(o: Function, ...a: any[]) => any} f */
const wrapAction = (reg, name, f) => {
  const o = reg[name];
  if (typeof o == 'function')
    reg[name] = (/** @type {any[]} */ ...a) => f(o, ...a);
};
/* lo que cambia el plan y no se hace en un predefinido: series, superseries, añadir ejercicios (Overview, editar la semana, la
   Librería, el buscador y «+ Convertir en día de entreno») */
const lockA = (/** @type {string[]} */ names) => names.forEach(n => wrapAction(A, n, (o, ...a) => fixedPlan() ? lockedToast() : o(...a)));
lockA(['planSetMinus', 'planSetPlus', 'linkToPrevious', 'overviewLink', 'openPicker', 'pickerAdd', 'newExerciseSave', 'libraryAddToDay']);
/* editar la semana: no se entra (sí se sale) */
wrapAction(A, 'toggleWeekView', (o, ...a) => fixedPlan() && !weekView ? lockedToast() : o(...a));
wrapAction(C, 'setDayName', (o, e, ...a) => {
  if (!fixedPlan())
    return o(e, ...a);
  e.value = S.plan[S.selectedDay].n;
  lockedToast();
});
wrapAction(C, 'setRepRange', (o, ...a) => fixedPlan() ? lockedToast() : o(...a));
/* el descanso: durante el entreno se sigue eligiendo, como el tempo; fuera de él, no */
wrapAction(C, 'setRest', (o, ...a) => fixedPlan() && !W ? lockedToast() : o(...a));
/** @type {{ i: number, n: string } | null} el ejercicio por quitar, mientras se pregunta */
let pendingRemoval = null;
const removeOne = A.removePlanExercise;
/* quitar un ejercicio: en un predefinido, no; en un programa propio, si es el último del día, antes se pregunta (el día pasa a
   ser de descanso). Quitado, se puede deshacer, como siempre */
wrapAction(A, 'removePlanExercise', (o, i) => {
  if (fixedPlan())
    return lockedToast();
  const d = S.plan[S.selectedDay];
  const e = d && d.ex[i];
  if (!e || d.ex.length > 1 || S.planBackup)
    return o(i);
  pendingRemoval = { i, n: e.n };
  confirmDialog('¿Pasar a día de descanso?', say `«${X(e.n)}» es el último ejercicio de este día. Si lo quitas, el día pasará a ser de descanso.`, 'fijosRemoveLast', 'Quitar');
});
/* al cambiar de programa o de nivel, el orden de la semana que se hubiera cambiado ya no vale */
const clearOrder = (/** @type {string} */ name) => wrapAction(A, name, (o, ...a) => {
  const pl = S.plan;
  const r = o(...a);
  if (S.plan !== pl && S.weekOrder) {
    delete S.weekOrder;
    saveState('core');
  }
  return r;
});
['programSelectConfirmed', 'ownProgramApply', 'levelChoose', 'levelConfirm'].forEach(clearOrder);
/* Overview, al editar un día de un predefinido (parche): de cada ejercicio, solo «Cambiar» (y sus tres rayas, que pone
   programs/arrastrar); y, arriba, qué se puede cambiar */
const swapOnly = (/** @type {number} */ i) => html`
  <div class="d-flex gap-6 wrap mt-6"><button data-a="openSwap" data-i="${i}">Cambiar</button></div>`;
const fixedNote = () => html`
  <p class="muted fs-13 m-12-0">
    Es un programa predefinido: puedes cambiar un ejercicio por otro con «Cambiar» y moverlo manteniéndolo pulsado y arrastrándolo. Para mover los días de esta semana, abre el menú y toca «Ordenar esta semana».
  </p>`;
/* la Librería (parche): «+ Al día» no sale con un predefinido */
const addButton = (/** @type {string} */ b) => fixedPlan() ? '' : b;
/* lo que llaman los parches (pruebas/parches/01-fijos.json) */
const hooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
hooks.weekSlot = weekSlot;
hooks.fixedPlan = fixedPlan;
hooks.swapOnly = swapOnly;
hooks.fixedNote = fixedNote;
hooks.addButton = addButton;
hooks.menuItems = menuItems;
/* — manejadores de esta función (registros A / C / U) — */
A.fijosRemoveLast = () => {
  const p = pendingRemoval;
  pendingRemoval = null;
  const d = S.plan[S.selectedDay];
  /* (si el día ha cambiado mientras se preguntaba, no se quita nada) */
  if (p && d && d.ex.length == 1 && d.ex[p.i] && d.ex[p.i].n == p.n)
    removeOne(p.i);
};
