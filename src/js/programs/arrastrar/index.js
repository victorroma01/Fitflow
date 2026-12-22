/* ═══ programs/arrastrar ═══
   Solo en la versión de pruebas (pruebas/programas.js; README.md), pedido por el propietario el 16-12-2026: los días de un
   programa y los ejercicios de un día se mueven manteniendo pulsada su tarjeta y arrastrándola (arrastre.js), no con flechas.
   - Ordenar la semana de un programa predefinido: programs/fijos/orden.js (A.weekOrderMove).
   - Ordenar los días de un programa propio, al crearlo o con «Ordenar semana»: programs/create (A.createDayMove, con los
     parches).
   - Editar un día (Overview, «Editar»): cada bloque (serie A, B…) es una tarjeta, con las tres rayas en cada ejercicio, y se
     mueve entero (una superserie, con sus ejercicios). Vale también en un programa predefinido, cuyo día por lo demás solo
     cambia ejercicios por otros (programs/fijos). El final de un día del Híbrido ondulante (su EMOM o su AMRAP) no se mueve y
     va siempre el último (programs/ondulante/finales, finishOf).
   Lo que se pinta en módulos de la app publicada (Overview, programs/create) va en pruebas/parches/05-arrastrar.json y llama a lo que este
   módulo deja en globalThis.ffPruebas; ahí también, core/swipe deja de mirar un dedo que ha levantado una tarjeta.
   Define: dragHooks, isFinish, movable, dragBlock, exerciseHandle, editHint, daysHint, reblock  · acciones/registros: 1
*/
import { A } from '../../core/registry.js';
import { S, saveState } from '../../core/state.js';
import { R } from '../../core/render.js';
import { html, raw } from '../../core/html.js';
import { dayBlocks } from '../../workout/day.js';
import { dragHandle, validOrder } from './arrastre.js';
import { finishOf } from '../ondulante/finales.js';
import '../../i18n/en-arrastrar.js';
/* lo que llaman los parches (pruebas/parches/05-arrastrar.json) */
const dragHooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
/** ¿El bloque `k` del día `d` es el final de un día del Híbrido ondulante (EMOM o AMRAP), que va siempre el último?
    @param {PlanDay} d @param {{ x: number[] }} k */
const isFinish = (d, k) => !!finishOf(d, k.x[0]);
/** Los bloques del día `d` que se pueden mover (todos menos el final). @param {PlanDay} d */
const movable = d => dayBlocks(d).filter((/** @type {{ x: number[] }} */ k) => !isFinish(d, k));
/** Overview, al editar (parche): el bloque `n` del día, ya pintado (`inner`), como tarjeta que se arrastra; el final, fija.
    @param {PlanDay} d @param {{ x: number[] }} k @param {number} n @param {string} inner */
const dragBlock = (d, k, n, inner) => isFinish(d, k)
  ? html`<div class="drag-item" data-drag="overviewMove" data-i="${n}" data-drag-fixed>${raw(inner)}</div>`
  : html`<div class="drag-item" data-drag="overviewMove" data-i="${n}">${raw(inner)}</div>`;
/** Overview, al editar (parche): las tres rayas de un ejercicio, si su bloque se mueve y hay otro con el que cambiarse.
    @param {PlanDay} d @param {number} i */
const exerciseHandle = (d, i) => {
  const m = movable(d);
  return m.length > 1 && m.some(k => k.x.includes(i)) ? dragHandle(d.ex[i].n) : '';
};
/** Overview, al editar un día de un programa propio con más de un bloque que se mueve (parche): cómo se mueven. En uno
    predefinido ya lo dice su nota (programs/fijos, fixedNote). @param {PlanDay} d */
const editHint = d => movable(d).length < 2 || (dragHooks.fixedPlan && dragHooks.fixedPlan()) ? '' : html`<p class="muted fs-13 m-12-0">Mantén pulsado un ejercicio y arrástralo para cambiar el orden.</p>`;
/** programs/create (parches): cómo se mueven los días, en lugar de «con las flechas». `m`: 'mine', la propuesta hecha con mis
    workouts (tras lo que hace la propuesta); 'order', «Ordenar semana»; si no, la guiada. @param {string} m */
const daysHint = m => m == 'mine' ? html`
  <p class="muted fs-12 m-4-0-8">
    Alterno grupos musculares para que descanses cada zona. Mantén pulsado un día y arrástralo para cambiar el orden.
  </p>
` : m == 'order' ? html`<p class="muted m-n6-0-8">Mantén pulsado un día o un descanso y arrástralo para moverlo.</p>` : html`<p class="muted fs-12 m-4-0-8">Mantén pulsado un día o un descanso y arrástralo para moverlo.</p>`;
/** Los ejercicios de `blocks` en el orden `order`. Dos bloques que quedan seguidos con la misma marca de bloque (b) se juntarían
    en uno: el segundo pasa a tener una suya. @param {PlanExercise[]} ex @param {{ b?: any, x: number[] }[]} blocks
    @param {number[]} order */
const reblock = (ex, blocks, order) => {
  /** @type {any} */
  let prev = null;
  return order.flatMap((n, k) => {
    const items = blocks[n].x.map(i => ex[i]);
    const b = items[0].b;
    if (b != null && b == prev) {
      const nb = 'b' + Date.now().toString(36) + k;
      items.forEach(e => {
        e.b = nb;
      });
    }
    prev = items[0].b == null ? null : items[0].b;
    return items;
  });
};
dragHooks.dragHandle = dragHandle;
dragHooks.validOrder = validOrder;
dragHooks.dragBlock = dragBlock;
dragHooks.exerciseHandle = exerciseHandle;
dragHooks.editHint = editHint;
dragHooks.daysHint = daysHint;
/* — manejadores de esta función (registros A / C / U) — */
/* Overview, al editar: los bloques del día en el orden en que se han dejado (order[k] es el sitio que tenía el que queda en el
   k; el final, en el suyo). Se guarda como los demás cambios al editar: «Listo» pregunta si guardarlos o descartarlos */
A.overviewMove = (/** @type {number[]} */ order) => {
  const d = S.plan[S.selectedDay];
  if (!d)
    return;
  const blocks = dayBlocks(d);
  if (validOrder(order, blocks.length) && blocks.every((k, n) => !isFinish(d, k) || order[n] == n)) {
    d.ex = reblock(d.ex, blocks, order);
    saveState();
  }
  R();
};
