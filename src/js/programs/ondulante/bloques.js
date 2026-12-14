/* ═══ programs/ondulante/bloques ═══
   Versión de pruebas: en la vista de un programa (programs/create, programDaysHtml), un bloque de tres ejercicios o más ya no
   sale como superserie («SS»): lleva el código de lo que es, TS (triserie), SG (serie gigante) o CIR (circuito), también en
   la leyenda de técnicas, como lo llama el entreno (workout/day, blockKind). Los finales del Híbrido ondulante son series
   gigantes; también vale para un programa hecho con workouts personalizados con triseries. Lo usan los parches de
   programs/create (pruebas/parches.json).
   Define: BLOCK_CODES, blockSize, blockCode, blockHooks
*/
import { techLabel } from '../../workout/technique.js';
/* el código y el nombre de un bloque por su número de ejercicios (más de cuatro, circuito) */
const BLOCK_CODES = { 3: ['TS', 'Triserie'], 4: ['SG', 'Serie gigante'] };
/** Cuántos ejercicios tiene el bloque del ejercicio `e` del día `d`. @param {PlanDay} d @param {PlanExercise} e */
const blockSize = (d, e) => d.ex.filter(x => x.b == e.b).length;
/** @param {number} n @returns {string[]} */
const blockCode = n => BLOCK_CODES[n] || ['CIR', 'Circuito'];
const blockHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* ¿es `e` de un bloque de tres o más, sin técnica? (no cuenta como superserie en la leyenda) */
blockHooks.bigBlock = (/** @type {PlanDay} */ d, /** @type {PlanExercise} */ e) => !e.tk && e.b != null && blockSize(d, e) > 2;
/* la etiqueta del ejercicio en la vista del programa */
blockHooks.techCode = (/** @type {PlanDay} */ d, /** @type {PlanExercise} */ e) => blockHooks.bigBlock(d, e) ? blockCode(blockSize(d, e))[0] : techLabel(e);
/* lo que añade a la leyenda: cada clase de bloque grande que lleva el plan, una vez */
blockHooks.blockLegend = (/** @type {PlanDay[]} */ pl) => {
  const seen = new Map();
  pl.forEach(d => d.ex.forEach(e => {
    if (blockHooks.bigBlock(d, e)) {
      const [k, n] = blockCode(blockSize(d, e));
      seen.set(k, n);
    }
  }));
  return [...seen];
};
