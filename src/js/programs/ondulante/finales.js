/* ═══ programs/ondulante/finales ═══
   Versión de pruebas (pedido el 15-12-2026): qué es un final del Híbrido ondulante, el EMOM o el AMRAP con que acaba cada día.
   En el plan es un bloque de cuatro ejercicios unidos, con 4 series cada uno (sus rondas). Qué final lleva cada día lo dice el
   programa (programs/ondulante, defineFinishes) por el nombre del día: así vale también para un plan elegido antes de que los
   finales fueran EMOM y AMRAP, sin tocar lo guardado (el plan no lleva ninguna marca nueva).
   Aquí, lo que se sabe de un final: su modo, sus ejercicios, sus minutos (en el EMOM, uno por ejercicio y ronda; en el AMRAP, los
   del programa), sus rondas y las hechas, y lo que se hace en él. Y los dos enganches que no lo pintan: sus series no llevan
   descanso (parche de workout/technique, restAfterSet) y el día cuenta sus minutos en lugar de sus series (parche de
   workout/targets, dayMinutes). Su tarjeta está en programs/ondulante/tarjeta y su reloj, en programs/ondulante/reloj.
   Define: finishHooks, FINISHES, defineFinishes, finishOf, roundsIn, finishSeconds, doneCounts, finishHow, roundsDoneText
*/
import { say } from '../../core/i18n.js';
import { S, W } from '../../core/state.js';
import { dayBlocks } from '../../workout/day.js';
const finishHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** El final de cada día del programa, por su nombre: [modo ('emom' o 'amrap'), minutos del AMRAP].
    @type {Record<string, [string, number]>} */
let FINISHES = {};
/** Lo llama programs/ondulante al cargarse: qué final lleva cada uno de sus días. @param {Record<string, [string, number]>} o */
export const defineFinishes = o => {
  FINISHES = o;
};
/** Un final: su modo ('emom' o 'amrap'), sus ejercicios (sus posiciones en el día) y sus minutos.
    @typedef {{ m: string, x: number[], min: number }} Finish */
/** El final del que es el ejercicio `i` del día `d`, o null: el bloque de tres ejercicios o más de un día que lo lleva. Antes
    que nada mira el nombre del día, así que en un día de otro programa no hace nada más.
    @param {PlanDay} d @param {number} i @returns {Finish | null} */
export const finishOf = (d, i) => {
  const f = d && FINISHES[d.n];
  const k = f && d.ex[i] && d.ex[i].b != null ? dayBlocks(d).find((/** @type {{ x: number[] }} */ b) => b.x.includes(i)) : null;
  if (!f || !k || k.x.length < 3)
    return null;
  return { m: f[0], x: k.x, min: f[0] == 'emom' ? k.x.length * roundsIn(d, k.x) : f[1] };
};
/** Las rondas de un final: en el entreno en curso de ese día, las filas de sus ejercicios (con las que se hayan añadido o
    quitado); si no, sus series en el plan. @param {PlanDay} d @param {number[]} x */
export const roundsIn = (d, x) => Math.max(1, ...x.map(i => W && d == S.plan[S.selectedDay] && W.sets[i] ? W.sets[i].length : d.ex[i].s));
/** Los segundos que duran los finales del día `d`. @param {PlanDay} d */
const finishSeconds = d => dayBlocks(d).reduce((t, /** @type {{ x: number[] }} */ k) => {
  const f = finishOf(d, k.x[0]);
  return t + (f ? f.min * 60 : 0);
}, 0);
/** De cada ejercicio del final, cuántas rondas lleva hechas en el entreno en curso. @param {Finish} f */
export const doneCounts = f => f.x.map(i => (W && W.sets[i] || []).filter(s => s.ok).length);
/** Lo que se hace en el final, en una frase. @param {Finish} f @param {number} rounds */
export const finishHow = (f, rounds) => f.m == 'emom' ? say `Al empezar cada minuto, haz el ejercicio que toca y descansa lo que quede del minuto: ${rounds} rondas.` : say `Tantas rondas como puedas en ${f.min} min, sin descanso entre ejercicios. El plan propone ${rounds}.`;
/** Las rondas hechas de un AMRAP: las enteras y, si la siguiente va empezada, cuántos de sus ejercicios. @param {Finish} f */
export const roundsDoneText = f => {
  const c = doneCounts(f);
  const r = Math.min(...c);
  const x = c.filter(n => n > r).length;
  return x ? say `Rondas hechas: ${r}, y ${x} de ${f.x.length} ejercicios de la siguiente` : say `Rondas hechas: ${r}`;
};
/* ¿el ejercicio `i` del día `d` es de un final? (sin descanso tras sus series: parche de workout/technique; y fuera de la
   cuenta de minutos del día, que suma los del final: parche de workout/targets) */
finishHooks.inFinish = (/** @type {PlanDay} */ d, /** @type {number} */ i) => !!finishOf(d, i);
finishHooks.finishSeconds = finishSeconds;
