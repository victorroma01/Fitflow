/* ═══ programs/ondulante/reloj ═══
   Versión de pruebas (pedido el 15-12-2026): el reloj de los finales del Híbrido ondulante (programs/ondulante/finales), pequeño,
   en su tarjeta (programs/ondulante/tarjeta): un anillo que se vacía con lo que queda, la cifra grande y, debajo, lo que dice.
   - EMOM: minuto a minuto (uno por ejercicio y ronda: 16 con 4 ejercicios y 4 rondas), con la cuenta atrás del minuto, cuál es
     («Min 3/16») y el ejercicio que toca, resaltado en su fila. Suena al empezar cada minuto (con vibración) y en sus 3 últimos
     segundos. El minuto que acaba deja hecho su ejercicio, el de su ronda (se puede desmarcar).
   - AMRAP: la cuenta atrás de sus minutos (15), con la ronda en curso y las hechas. Suena al empezar y en los 3 últimos segundos.
   Los dos empiezan con 5 s para prepararse (suenan el 3, el 2 y el 1) y al acabar suenan y vibran. Se paran y siguen, se
   reinician (preguntándolo; las rondas marcadas se quedan) y vuelven a empezar al acabar («Otra vez»). Los sonidos y la
   vibración siguen los ajustes de la app (profile/feedback).
   El estado de cada reloj va en el entreno en curso, W.wodClock, con la clave del primer ejercicio de su final: cuándo empieza a
   contar (t0, ya con los 5 s), desde cuándo está parado (pa), lo parado hasta ahora (pt), los minutos del EMOM ya apuntados (mk),
   si lo paró el entreno (wp) y si ha acabado (fin). workout/resume lo guarda con lo demás, así que el tiempo sigue siendo el de
   verdad: con la pantalla bloqueada sigue contando y, al volver, se pone al día. Al parar el entreno se para también y sigue al
   seguirlo (parche de workout/session, togglePause); al reanudar un entreno de la app cerrada, espera parado donde iba, porque el
   tiempo con la app cerrada no cuenta, como en el cronómetro del entreno (parche de workout/resume).
   Mientras alguno corre, cuatro veces por segundo cambia en la pantalla solo lo que cambia (las cifras, la línea, el anillo y la
   fila resaltada), sin volver a pintarla; la pinta entera al apuntar un minuto del EMOM y al acabar.
   Define: clockHooks, PRE, clockOf, clockView, dialHtml, clockControls, heard, ticker, resetKey, anyRunning, ensureTick, clockText, paintClock, sound, emomMark, workoutDone, tick  · acciones/registros: 4
*/
import { say, tr } from '../../core/i18n.js';
import { A } from '../../core/registry.js';
import { S, W } from '../../core/state.js';
import { R } from '../../core/render.js';
import { fmtMinSec } from '../../core/util.js';
import { confirmDialog } from '../../core/ui.js';
import { icon } from '../../core/icons.js';
import { html, raw } from '../../core/html.js';
import { beep, buzz } from '../../profile/feedback.js';
import { doneCounts, finishHow, finishOf, roundsDoneText, roundsIn } from './finales.js';
/** @typedef {import('./finales.js').Finish} Finish */
const clockHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* los segundos para prepararse, antes de empezar a contar */
const PRE = 5;
/** El estado del reloj del final que empieza en el ejercicio `k` del entreno en curso (undefined si no ha empezado).
    @param {string} k */
export const clockOf = k => {
  const o = W && /** @type {any} */ (W).wodClock;
  return o && o[k];
};
/** Lo que enseña el reloj del final `f` del día `d` (`c`: su estado; nada si no ha empezado): la fase (ph: idle, pre, run o end),
    la cifra grande (t), lo de debajo (s), la línea de estado (line), lo que queda del anillo (p, de 0 a 1), los segundos que
    quedan del tramo (left) y, en el EMOM, el minuto (mi) y el ejercicio que toca (st, su posición en el final; -1 si ninguno).
    @param {PlanDay} d @param {Finish} f @param {any} c */
export const clockView = (d, f, c) => {
  const n = f.x.length;
  const rounds = roundsIn(d, f.x);
  const T = f.min * 60;
  const name = f.m == 'emom' ? 'EMOM' : 'AMRAP';
  if (!c)
    return { ph: 'idle', t: fmtMinSec(T), s: name, line: finishHow(f, rounds), p: 1, st: -1, left: T };
  /* los segundos contados: desde t0 hasta ahora (o hasta que se paró), sin lo que ha estado parado */
  const e = ((c.pa || Date.now()) - c.t0 - (c.pt || 0)) / 1000;
  if (c.fin || e >= T)
    return { ph: 'end', t: '0:00', s: tr('Fin'), line: f.m == 'emom' ? say `EMOM terminado: ${f.min} min.` : say `Tiempo. ${roundsDoneText(f)}`, p: 0, st: -1, left: 0 };
  const paused = c.pa ? tr('En pausa') : '';
  if (e < 0) {
    const left = Math.ceil(-e);
    return { ph: 'pre', t: String(left), s: paused || tr('Prepárate'), line: f.m == 'emom' ? say `Empieza con ${d.ex[f.x[0]].n}` : say `${f.min} min: tantas rondas como puedas`, p: -e / PRE, st: f.m == 'emom' ? 0 : -1, left };
  }
  if (f.m == 'emom') {
    const mi = Math.floor(e / 60);
    const left = Math.ceil(60 * (mi + 1) - e);
    const st = mi % n;
    return { ph: 'run', t: fmtMinSec(left), s: paused || say `Min ${mi + 1}/${f.min}`, line: say `Ronda ${Math.floor(mi / n) + 1} de ${rounds}: ahora, ${d.ex[f.x[st]].n}`, p: left / 60, st, mi, left };
  }
  const left = Math.ceil(T - e);
  return { ph: 'run', t: fmtMinSec(left), s: paused || say `Ronda ${Math.min(...doneCounts(f)) + 1}`, line: roundsDoneText(f), p: (T - e) / T, st: -1, left };
};
/** El reloj: un anillo con la cifra grande y lo de debajo. Con `k` (en el entreno), un temporizador para los lectores de pantalla
    con los id que cambia el reloj al correr; sin él (en el Overview, quieto), solo adorno: su título ya lo dice.
    @param {any} v @param {string} [k] */
export const dialHtml = (v, k) => html`
  <div class="final-dial${v.ph == 'pre' ? ' pre' : v.ph == 'run' ? ' on' : v.ph == 'end' ? ' end' : ''}"
      ${raw(k ? `role="timer" id="wodd${k}"` : 'aria-hidden="true"')} data-style="--p:${raw(Math.max(0, Math.min(1, v.p)).toFixed(3))}">
    <b${raw(k ? ` id="wodt${k}"` : '')}>${v.t}</b>
    <small${raw(k ? ` id="wods${k}"` : '')}>${v.s}</small>
  </div>`;
/** Los botones del reloj: «Empezar»; con él en marcha, «Pausa» (o «Seguir») y reiniciar, y en el AMRAP «+1 ronda»
    (programs/ondulante/tarjeta, finalRound); al acabar, «Otra vez». @param {string} k @param {Finish} f @param {any} c @param {any} v */
export const clockControls = (k, f, c, v) => {
  if (!c)
    return html`<button class="primary touch-target" data-a="finalStart" data-i="${k}">${icon('ply', 16)} Empezar</button>`;
  if (v.ph == 'end')
    return html`<button class="touch-target" data-a="finalStart" data-i="${k}">Otra vez</button>`;
  return html`
    ${f.m == 'amrap' ? html`<button class="primary touch-target" data-a="finalRound" data-i="${k}">+1 ronda</button>` : ''}
    <button class="touch-target${c.pa ? ' primary' : ''}" data-a="finalPause" data-i="${k}">${c.pa ? 'Seguir' : 'Pausa'}</button>
    <button class="touch-target" data-a="finalReset" data-i="${k}" aria-label="Reiniciar el reloj">${icon('reset', 16)}</button>`;
};
/* el último aviso que ha sonado de cada reloj, para no repetirlo */
/** @type {Record<string, string>} */
const heard = {};
/** @type {any} */
let ticker = 0;
/* el reloj que se va a reiniciar (lo pregunta un diálogo, cuyo botón no lleva índice) */
let resetKey = '';
/* ¿algún reloj corriendo? */
const anyRunning = () => {
  const o = W && /** @type {any} */ (W).wodClock;
  return !!o && Object.values(o).some((/** @type {any} */ c) => c && !c.pa && !c.fin);
};
/** Que cuente: cuatro veces por segundo, mientras alguno corre (lo llama también la tarjeta al pintarse, por si el entreno se
    acaba de reanudar). */
export const ensureTick = () => {
  if (!ticker && anyRunning())
    ticker = setInterval(tick, 250);
};
/** @param {string} id @param {string} t */
const clockText = (id, t) => {
  const e = document.getElementById(id);
  if (e && e.textContent != t)
    e.textContent = t;
};
/* lo que cambia cada segundo, sin volver a pintar la pantalla: las cifras, la línea, el anillo y el ejercicio del minuto
   @param {string} k @param {Finish} f @param {any} v */
const paintClock = (k, f, v) => {
  const el = document.getElementById('wodd' + k);
  if (!el)
    return;
  clockText('wodt' + k, v.t);
  clockText('wods' + k, v.s);
  clockText('wodn' + k, v.line);
  el.setAttribute('data-style', '--p:' + Math.max(0, Math.min(1, v.p)).toFixed(3));
  el.classList.toggle('pre', v.ph == 'pre');
  el.classList.toggle('on', v.ph == 'run');
  f.x.forEach((i, j) => {
    const r = document.getElementById('ex' + i);
    r && r.classList.toggle('final-now', v.st == j);
  });
};
/* los avisos, cada uno una vez, por su clave: al prepararse, p3, p2 y p1 (cortos); en el EMOM, m5 al empezar el minuto 6 (largo,
   con vibración) y m5:3, m5:2 y m5:1 al acabarlo (cortos); en el AMRAP, go al empezar (largo) y a3, a2 y a1 al acabar (cortos)
   @param {string} k @param {Finish} f @param {any} v */
const sound = (k, f, v) => {
  let key = '';
  if (v.ph == 'pre')
    key = v.left <= 3 ? 'p' + v.left : '';
  else if (f.m == 'emom')
    key = 'm' + v.mi + (v.left <= 3 ? ':' + v.left : '');
  else
    key = v.left <= 3 ? 'a' + v.left : 'go';
  if (!key || heard[k] == key)
    return;
  heard[k] = key;
  if (v.ph == 'pre' || v.left <= 3)
    beep(0);
  else {
    beep(1);
    buzz([150]);
  }
};
/* EMOM: cada minuto acabado deja hecho su ejercicio, el de su ronda, si no lo estaba (también los que han pasado con la pantalla
   bloqueada); devuelve si ha acabado alguno, para volver a pintar @param {Finish} f @param {any} c @param {any} v */
const emomMark = (f, c, v) => {
  const w = /** @type {Workout} */ (W);
  const n = f.x.length;
  const from = c.mk || 0;
  const upTo = v.ph == 'end' ? f.min : v.ph == 'run' ? v.mi : 0;
  for (let m = from; m < upTo; m++) {
    const s = w.sets[f.x[m % n]] && w.sets[f.x[m % n]][Math.floor(m / n)];
    if (s && !s.ok) {
      s.ok = 1;
      s.ws = 0;
    }
  }
  c.mk = Math.max(from, upTo);
  return upTo > from;
};
/* ¿todas las series del entreno hechas? */
const workoutDone = () => !!W && W.sets.every(a => a.every(x => x.ok));
const tick = () => {
  if (!anyRunning() || !W) {
    clearInterval(ticker);
    ticker = 0;
    return;
  }
  const w = /** @type {any} */ (W);
  const d = S.plan[S.selectedDay];
  let redraw = false;
  let ended = false;
  for (const k of Object.keys(w.wodClock)) {
    const c = w.wodClock[k];
    const f = c && !c.pa && !c.fin ? finishOf(d, +k) : null;
    if (!f)
      continue;
    const v = clockView(d, f, c);
    if (f.m == 'emom' && emomMark(f, c, v))
      redraw = true;
    if (v.ph == 'end') {
      c.fin = 1;
      redraw = ended = true;
      beep(1);
      buzz([300, 120, 300]);
    }
    else
      sound(k, f, v);
    paintClock(k, f, v);
  }
  if (redraw)
    R();
  /* el EMOM que acaba con todo el entreno hecho: guardarlo, como con la última serie (workout/session, toggleSetDone) */
  if (ended && workoutDone())
    A.finishAsk();
};
/* al parar el entreno (workout/session, togglePause) se paran los relojes que corren, y al seguir siguen los que paró él */
clockHooks.workoutPause = (/** @type {boolean} */ paused) => {
  const o = W && /** @type {any} */ (W).wodClock;
  if (!o)
    return;
  const now = Date.now();
  for (const c of Object.values(o)) {
    if (!c || c.fin)
      continue;
    if (paused && !c.pa) {
      c.pa = now;
      c.wp = 1;
    }
    else if (!paused && c.wp) {
      c.pt = (c.pt || 0) + now - c.pa;
      c.pa = 0;
      delete c.wp;
    }
  }
  ensureTick();
};
/* al reanudar un entreno de la app cerrada (workout/resume), sus relojes esperan parados donde iban cuando se cerró (`at`): el
   tiempo con la app cerrada no cuenta, como en el cronómetro del entreno. Se siguen con «Seguir» */
clockHooks.resumeClocks = (/** @type {any} */ w, /** @type {number} */ at) => {
  const o = w && w.wodClock;
  if (!o)
    return;
  for (const c of Object.values(o))
    if (c && !c.fin) {
      if (!c.pa)
        c.pa = Math.min(at, Date.now());
      delete c.wp;
    }
};
/* — manejadores de esta función (registros A / C / U) — */
A.finalStart = (/** @type {number} */ i) => {
  const w = /** @type {any} */ (W);
  if (!w)
    return;
  w.wodClock = w.wodClock || {};
  w.wodClock[i] = { t0: Date.now() + PRE * 1000, pa: 0, pt: 0, mk: 0, fin: 0 };
  delete heard[i];
  R();
  ensureTick();
};
A.finalPause = (/** @type {number} */ i) => {
  const c = clockOf(String(i));
  if (!c || c.fin)
    return;
  if (c.pa) {
    c.pt = (c.pt || 0) + Date.now() - c.pa;
    c.pa = 0;
  }
  else
    c.pa = Date.now();
  delete c.wp;
  R();
  ensureTick();
};
A.finalReset = (/** @type {number} */ i) => {
  resetKey = String(i);
  const f = finishOf(S.plan[S.selectedDay], i);
  confirmDialog('¿Reiniciar el reloj?', say `Vuelve a ${f ? fmtMinSec(f.min * 60) : ''}, sin empezar. Las rondas marcadas se quedan como están.`, 'finalResetNow', 'Reiniciar');
};
A.finalResetNow = () => {
  const o = W && /** @type {any} */ (W).wodClock;
  if (o)
    delete o[resetKey];
  delete heard[resetKey];
  R();
};
