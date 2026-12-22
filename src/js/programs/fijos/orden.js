/* ═══ programs/fijos/orden ═══
   Solo en la versión de pruebas (pruebas/programas.js; README.md). En un programa predefinido, el orden de los días de la
   semana en curso, cambiado solo para esa semana (pedido por el propietario el 14-12-2026): S.weekOrder = { k: el programa y
   su nivel, w: la semana, o: los siete días }, donde o[j] es el día del programa (0-6, en su orden de siempre) que se hace el
   día j de esa semana. Lo aplica workout/week (planIndex) con el parche de pruebas/parches/01-fijos.json, que llama a weekSlot. La
   semana siguiente, otro nivel u otro programa vuelven al orden de siempre, y los días ya hechos no se mueven. Los días se
   mueven manteniéndolos pulsados y arrastrándolos (programs/arrastrar, pedido el 16-12-2026), no con flechas. La app
   publicada no conoce S.weekOrder: lo conserva sin usarlo.
   Define: SLOTS, presetProgram, fixedPlan, programKey, orderOf, weekSlot, orderDraft, presetDay, isDone, orderRow, kept, orderPage, menuItems  · acciones/registros: 4
*/
import { say } from '../../core/i18n.js';
import { A } from '../../core/registry.js';
import { S, saveState, W } from '../../core/state.js';
import { toast } from '../../core/toast.js';
import { fullPage, pgHead, sheet } from '../../core/ui.js';
import { R } from '../../core/render.js';
import { html, raw } from '../../core/html.js';
import { planIndex, syncSel } from '../../workout/week.js';
import { pendingResume } from '../../workout/resume.js';
import { dayMinutes } from '../../workout/targets.js';
import { dragHandle, validOrder } from '../arrastrar/arrastre.js';
const SLOTS = [0, 1, 2, 3, 4, 5, 6];
/** ¿El plan en uso es el de un programa predefinido (no uno propio, ni la cuenta sin programa)? */
const presetProgram = () => !S.noProgram && !(S.ownProgramIndex >= 0);
/** ¿El plan no se puede cambiar? El de un programa predefinido, salvo mientras dura un entreno de un día suelto (uno a la
    carta, uno rápido o un workout propio: S.planBackup), que al acabar devuelve el día del plan tal como estaba. */
export const fixedPlan = () => presetProgram() && !S.planBackup;
/* el programa y el nivel del orden guardado: con otro, el orden no vale */
const programKey = () => S.program + ':' + S.level;
/** El orden guardado para la semana `wk`, si es la de este programa y está bien hecho; si no, null. @param {number} wk */
const orderOf = wk => {
  const x = S.weekOrder;
  return x && presetProgram() && x.k == programKey() && x.w == wk && Array.isArray(x.o) && x.o.length == 7 && SLOTS.every(j => x.o.includes(j)) ? x.o : null;
};
/** El día de la semana, en el orden del programa, cuyo entreno toca el día `j` de la semana `wk` en `pl` (lo usa planIndex,
    con el parche): el mismo `j`, o el que diga el orden de esa semana. Solo en el plan en uso: la vista previa de otro
    programa, o el de una lista, van en su orden. @param {number} j @param {number} wk @param {PlanDay[]} pl */
export const weekSlot = (j, wk, pl) => {
  if (pl !== S.plan)
    return j;
  const o = orderOf(wk);
  return o ? o[j] : j;
};
/** @type {{ w: number, o: number[] } | null} el orden que se está montando en la hoja (se guarda con «Guardar orden») */
let orderDraft = null;
/* el día del plan del día `x` de la semana `wk` en el orden del programa: planIndex no aplica el de la semana a una copia del
   plan (weekSlot) */
const presetDay = (x, wk) => S.plan[planIndex(x, wk, S.plan.slice())];
const isDone = (/** @type {number} */ j) => !!S.doneDays[S.week + '-' + j];
/* un día de la semana: su número, su entreno o descanso y sus tres rayas; se mantiene pulsado y se arrastra a otro sitio
   (programs/arrastrar). Si ya está hecho, «Hecho» y no se mueve */
const orderRow = (/** @type {number} */ j) => {
  const wk = /** @type {{ w: number, o: number[] }} */ (orderDraft).w;
  const d = presetDay(/** @type {{ w: number, o: number[] }} */ (orderDraft).o[j], wk);
  const r = !d.ex.length;
  const body = r ? html`<div class="muted fs-13">Descanso</div>` : html`
    <div class="muted fs-12 mt-2">
      ${d.ex.length}
      ${d.ex.length == 1 ? ' ejercicio' : ' ejercicios'} · ${raw(d.ex.reduce((s, e) => s + e.s, 0))} series · ~${dayMinutes(d)} min
    </div>`;
  return isDone(j) ? html`
    <div class="card create-day${r ? ' rest-day' : ''}" data-drag="weekOrderMove" data-i="${j}" data-drag-fixed>
      <div class="row"><b>Día ${raw(j + 1)} · ${d.n}</b><small class="muted">Hecho ✓</small></div>
      ${body}
    </div>
  ` : html`
    <div class="card create-day${r ? ' rest-day' : ''}" data-drag="weekOrderMove" data-i="${j}">
      <div class="row"><b>Día ${raw(j + 1)} · ${d.n}</b>${dragHandle(say `Día ${j + 1} · ${d.n}`)}</div>
      ${body}
    </div>`;
};
/* el orden del programa sin mover los días hechos: los demás, en su orden de siempre, en los huecos que quedan */
const kept = (/** @type {number[]} */ o) => {
  const left = SLOTS.filter(x => !SLOTS.some(j => isDone(j) && o[j] == x));
  return SLOTS.map(j => isDone(j) ? o[j] : /** @type {number} */ (left.shift()));
};
const orderPage = () => {
  const x = /** @type {{ w: number, o: number[] }} */ (orderDraft);
  const back = kept(x.o).some((v, j) => v != x.o[j]);
  return html`
    ${pgHead('Ordenar esta semana')}
    <p class="muted m-n6-0-8">${say `Semana ${x.w}. El cambio vale solo para esta semana: la siguiente vuelve al orden del programa.`}</p>
    <p class="muted fs-13">Mantén pulsado un día o un descanso y arrástralo para moverlo.</p>
    ${SLOTS.some(isDone) ? html`<p class="muted fs-13">Los días ya hechos no se mueven.</p>` : ''}
    ${SLOTS.map(orderRow)}
    ${back ? html`<button class="w-full mt-8" data-a="weekOrderReset">Volver al orden del programa</button>` : ''}
    <div class="h-96"></div>
    <button class="sticky-btn primary p-16 fs-16 r-16" data-a="weekOrderSave">Guardar orden</button>`;
};
/** La entrada del menú de Workout (core/ui, con el parche): solo con un programa predefinido. */
export const menuItems = () => presetProgram() ? [['weekOrderOpen', 'ctl', 'Ordenar esta semana']] : [];
/* — manejadores de esta función (registros A / C / U) — */
A.weekOrderOpen = () => {
  if (!presetProgram())
    return;
  /* con un entreno en curso, o uno a medias por reanudar, el día que se entrena no se cambia de sitio */
  if (W || pendingResume) {
    toast('Termina o descarta el entreno en curso');
    return;
  }
  orderDraft = { w: S.week, o: (orderOf(S.week) || SLOTS).slice() };
  fullPage(orderPage());
};
/* los días, en el orden en que se han dejado al arrastrarlos: order[j] es el sitio que tenía el que queda en el j. Los hechos no
   se mueven: si alguno cambiara de sitio (la lista y lo hecho no casan), no se cambia nada */
A.weekOrderMove = (/** @type {number[]} */ order) => {
  const x = orderDraft;
  if (x && validOrder(order, 7) && SLOTS.every(j => !isDone(j) || order[j] == j))
    x.o = order.map(k => x.o[k]);
  if (x)
    fullPage(orderPage());
};
A.weekOrderReset = () => {
  if (!orderDraft)
    return;
  orderDraft.o = kept(orderDraft.o);
  fullPage(orderPage());
};
A.weekOrderSave = () => {
  const x = orderDraft;
  orderDraft = null;
  sheet();
  /* (si entretanto ha cambiado la semana o ha empezado un entreno, por ejemplo desde otro móvil, no se guarda) */
  if (!x || x.w != S.week || W || pendingResume || !presetProgram())
    return;
  const before = S.weekOrder;
  const now = orderOf(S.week) || SLOTS;
  if (x.o.every((v, j) => v == now[j]))
    return;
  if (x.o.every((v, j) => v == j))
    delete S.weekOrder;
  else
    S.weekOrder = { k: programKey(), w: x.w, o: x.o.slice() };
  syncSel();
  saveState('core');
  R();
  toast('Orden de esta semana guardado', () => {
    if (before)
      S.weekOrder = before;
    else
      delete S.weekOrder;
    syncSel();
    saveState('core');
    R();
  });
};
