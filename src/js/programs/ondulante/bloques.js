/* ═══ programs/ondulante/bloques ═══
   Versión de pruebas: en la vista de un programa (programs/create, programDaysHtml), un bloque de tres ejercicios o más ya no
   sale como superserie («SS»): lleva el código de lo que es, TS (triserie), SG (serie gigante) o CIR (circuito), también en
   la leyenda de técnicas, como lo llama el entreno (workout/day, blockKind). Los finales del Híbrido ondulante, que son un
   EMOM o un AMRAP (programs/ondulante/finales), llevan el suyo: EMOM o AMRAP. Vale también para un programa hecho con
   workouts personalizados con triseries. Lo usan los parches de programs/create (pruebas/parches/03-ondulante.json).
   Define: BLOCK_CODES, FINISH_CODES, blockSize, blockCode, blockHooks
*/
import { techLabel } from '../../workout/technique.js';
import { finishOf } from './finales.js';
/* el código y el nombre de un bloque por su número de ejercicios (más de cuatro, circuito) */
const BLOCK_CODES = { 3: ['TS', 'Triserie'], 4: ['SG', 'Serie gigante'] };
/* el de un final del Híbrido ondulante, por su modo */
const FINISH_CODES = { emom: ['EMOM', 'Un ejercicio al empezar cada minuto'], amrap: ['AMRAP', 'Tantas rondas como puedas'] };
/** Cuántos ejercicios tiene el bloque del ejercicio `e` del día `d`. @param {PlanDay} d @param {PlanExercise} e */
const blockSize = (d, e) => d.ex.filter(x => x.b == e.b).length;
/** El código y el nombre del bloque del ejercicio `e` del día `d`. @param {PlanDay} d @param {PlanExercise} e
    @returns {string[]} */
const blockCode = (d, e) => {
  const f = finishOf(d, d.ex.indexOf(e));
  return f ? FINISH_CODES[f.m] : BLOCK_CODES[blockSize(d, e)] || ['CIR', 'Circuito'];
};
const blockHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* ¿es `e` de un bloque de tres o más, sin técnica? (no cuenta como superserie en la leyenda) */
blockHooks.bigBlock = (/** @type {PlanDay} */ d, /** @type {PlanExercise} */ e) => !e.tk && e.b != null && blockSize(d, e) > 2;
/* la etiqueta del ejercicio en la vista del programa */
blockHooks.techCode = (/** @type {PlanDay} */ d, /** @type {PlanExercise} */ e) => blockHooks.bigBlock(d, e) ? blockCode(d, e)[0] : techLabel(e);
/* lo que añade a la leyenda: cada clase de bloque grande que lleva el plan, una vez */
blockHooks.blockLegend = (/** @type {PlanDay[]} */ pl) => {
  const seen = new Map();
  pl.forEach(d => d.ex.forEach(e => {
    if (blockHooks.bigBlock(d, e)) {
      const [k, n] = blockCode(d, e);
      seen.set(k, n);
    }
  }));
  return [...seen];
};
