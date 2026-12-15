/* ═══ programs/ondulante/finales ═══
   Versión de pruebas (pedido el 15-12-2026): los finales del Híbrido ondulante, el EMOM y el AMRAP, como bloques propios y no
   como una serie gigante más. Cada uno va en una tarjeta con su nombre y su duración («EMOM · 16 min», «AMRAP · 15 min»), lo
   que se hace y sus ejercicios en filas cortas, sin tempo, RIR ni descanso: en el Overview (workout/overview, overviewBlock) y
   en el entreno (workout/session, exerciseSection), por los parches de pruebas/parches.json. En el entreno lleva un reloj
   pequeño:
   - EMOM: cuenta cada minuto (uno por ejercicio y ronda: 16 con 4 ejercicios y 4 rondas), dice qué ejercicio toca y suena al
     empezar cada minuto y en sus 3 últimos segundos. El minuto que acaba deja hecho su ejercicio (se puede desmarcar).
   - AMRAP: cuenta atrás sus minutos (15), con «+1 ronda» para apuntar cada ronda entera; al acabar dice cuántas han salido.
   Los dos empiezan con 5 s para prepararse, se pueden parar, seguir y reiniciar, y guardan su hora en el entreno en curso
   (W.wodClock, que workout/resume guarda con lo demás): si la app se cierra y se reanuda el entreno, siguen donde iban. Sus
   series no llevan descanso (workout/technique, restAfterSet) y el día cuenta sus minutos (workout/targets, dayMinutes).
   Qué final lleva cada día lo dice programs/ondulante (defineFinishes) por el nombre del día; así vale también para un plan
   elegido antes de este cambio, sin tocar lo guardado.
   Define: finalHooks, FINISHES, PRE, defineFinishes, finishOf, roundsIn, finishSeconds, heavyGear, finishTitle, finishHow, dialHtml, doneCounts, roundsDoneText, clockView, clockOf, clockControls, finishRow, finishOverviewRow, heard, ticker, resetKey, anyRunning, ensureTick, clockText, paintClock, sound, emomMark, workoutDone, tick  · acciones/registros: 9
*/
import { say, tr } from '../../core/i18n.js';
import { A, C } from '../../core/registry.js';
import { S, W } from '../../core/state.js';
import { R } from '../../core/render.js';
import { clampNum, fmtMinSec, typedNum } from '../../core/util.js';
import { toast } from '../../core/toast.js';
import { confirmDialog } from '../../core/ui.js';
import { icon } from '../../core/icons.js';
import { html, raw } from '../../core/html.js';
import { dayBlocks } from '../../workout/day.js';
import { targetText, unitOf, usesWeight } from '../../workout/targets.js';
import { exByName } from '../../library/model.js';
import { exPicture } from '../../extras/pictures.js';
import { beep, buzz } from '../../profile/feedback.js';
import { fromDisplayWeight, toDisplayWeight, weightUnit } from '../../profile/units.js';
const finalHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** El final de cada día del programa, por su nombre: [modo ('emom' o 'amrap'), minutos del AMRAP].
    @type {Record<string, [string, number]>} */
let FINISHES = {};
/* los segundos para prepararse, antes de empezar a contar */
const PRE = 5;
/** Lo llama programs/ondulante: qué final lleva cada uno de sus días. @param {Record<string, [string, number]>} o */
export const defineFinishes = o => {
  FINISHES = o;
};
/** @typedef {{ m: string, x: number[], min: number }} Finish */
/** El final (EMOM o AMRAP) del que es el ejercicio `i` del día `d`: su modo, sus ejercicios (el bloque de tres o más de un día
    que lo lleva) y sus minutos (en el EMOM, uno por ejercicio y ronda); null si no es de uno.
    @param {PlanDay} d @param {number} i @returns {Finish | null} */
export const finishOf = (d, i) => {
  const f = d && FINISHES[d.n];
  const k = f && d.ex[i] && d.ex[i].b != null ? dayBlocks(d).find((/** @type {{ x: number[] }} */ b) => b.x.includes(i)) : null;
  if (!f || !k || k.x.length < 3)
    return null;
  return { m: f[0], x: k.x, min: f[0] == 'emom' ? k.x.length * roundsIn(d, k.x) : f[1] };
};
/** Las rondas de un final: en el entreno en curso, las filas de sus ejercicios; si no, sus series en el plan.
    @param {PlanDay} d @param {number[]} x */
const roundsIn = (d, x) => Math.max(1, ...x.map(i => W && d == S.plan[S.selectedDay] && W.sets[i] ? W.sets[i].length : d.ex[i].s));
/** Los segundos que duran los finales del día `d` (para sus minutos: workout/targets, dayMinutes). @param {PlanDay} d */
const finishSeconds = d => dayBlocks(d).reduce((t, /** @type {{ x: number[] }} */ k) => {
  const f = finishOf(d, k.x[0]);
  return t + (f ? f.min * 60 : 0);
}, 0);
/* ¿lleva peso que apuntar? (no los de peso corporal: flexiones, dominadas, saltos…) @param {PlanExercise} e */
const heavyGear = e => {
  const x = exByName(e.n);
  return usesWeight(e) && !(x && x.q == 'Peso corporal');
};
/** @param {Finish} f */
const finishTitle = f => f.m == 'emom' ? html`EMOM · ${raw(f.min)} min` : html`AMRAP · ${raw(f.min)} min`;
/** Lo que se hace. @param {Finish} f @param {number} rounds */
const finishHow = (f, rounds) => f.m == 'emom' ? say `Al empezar cada minuto, haz el ejercicio que toca y descansa lo que quede del minuto: ${rounds} rondas.` : say `Tantas rondas como puedas en ${f.min} min, sin descanso entre ejercicios. El plan propone ${rounds}.`;
/** El reloj: un anillo con la cifra grande y lo de debajo. Con `k` (en el entreno), con los id que cambia el reloj al correr.
    @param {any} v @param {string} [k] */
const dialHtml = (v, k) => html`
  <div class="final-dial${v.ph == 'pre' ? ' pre' : v.ph == 'run' ? ' on' : v.ph == 'end' ? ' end' : ''}"
      role="timer"${raw(k ? ` id="wodd${k}"` : '')} data-style="--p:${raw(Math.max(0, Math.min(1, v.p)).toFixed(3))}">
    <b${raw(k ? ` id="wodt${k}"` : '')}>${v.t}</b>
    <small${raw(k ? ` id="wods${k}"` : '')}>${v.s}</small>
  </div>`;
/** De cada ejercicio del final, cuántas rondas lleva hechas. @param {Finish} f */
const doneCounts = f => f.x.map(i => (W ? W.sets[i] : []).filter(s => s.ok).length);
/** Las rondas hechas de un AMRAP: las enteras y, si la siguiente va empezada, cuántos ejercicios lleva. @param {Finish} f */
const roundsDoneText = f => {
  const c = doneCounts(f);
  const r = Math.min(...c);
  const x = c.filter(n => n > r).length;
  return x ? say `Rondas hechas: ${r}, y ${x} de ${f.x.length} ejercicios de la siguiente` : say `Rondas hechas: ${r}`;
};
/** Lo que enseña el reloj del final `f` del día `d` (`c`: su estado, o nada si no ha empezado): la cifra grande (t), lo de
    debajo (s), la línea de estado (line), lo que queda del anillo (p), la fase (idle, pre, run o end) y, en el EMOM, el minuto
    (mi) y el ejercicio que toca (st); left, los segundos que quedan del tramo.
    @param {PlanDay} d @param {Finish} f @param {any} c */
const clockView = (d, f, c) => {
  const n = f.x.length;
  const rounds = roundsIn(d, f.x);
  const T = f.min * 60;
  const name = f.m == 'emom' ? 'EMOM' : 'AMRAP';
  if (!c)
    return { ph: 'idle', t: fmtMinSec(T), s: name, line: finishHow(f, rounds), p: 1, st: -1 };
  const e = ((c.pa || Date.now()) - c.t0 - (c.pt || 0)) / 1000;
  if (c.fin || e >= T)
    return { ph: 'end', t: '0:00', s: tr('Fin'), line: f.m == 'emom' ? say `EMOM terminado: ${f.min} min.` : say `Tiempo. ${roundsDoneText(f)}`, p: 0, st: -1 };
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
/** El estado del reloj del final que empieza en el ejercicio `k` del entreno en curso. @param {string} k */
const clockOf = k => {
  const o = W && /** @type {any} */ (W).wodClock;
  return o && o[k];
};
/** Los botones del reloj: «Empezar»; con él en marcha, «Pausa» (o «Seguir») y «Reiniciar», y en el AMRAP «+1 ronda»; al
    acabar, «Otra vez». @param {string} k @param {Finish} f @param {any} c @param {any} v */
const clockControls = (k, f, c, v) => {
  if (!c)
    return html`<button class="primary" data-a="finalStart" data-i="${k}">${icon('ply', 16)} Empezar</button>`;
  if (v.ph == 'end')
    return html`<button data-a="finalStart" data-i="${k}">Otra vez</button>`;
  return html`
    ${f.m == 'amrap' ? html`<button class="primary" data-a="finalRound" data-i="${k}">+1 ronda</button>` : ''}
    <button data-a="finalPause" data-i="${k}"${raw(c.pa ? ' class="primary"' : '')}>${c.pa ? 'Seguir' : 'Pausa'}</button>
    <button data-a="finalReset" data-i="${k}" aria-label="Reiniciar el reloj">${icon('reset', 16)}</button>`;
};
/** Un ejercicio del final en el entreno: su imagen (al tocarla, cómo se hace), su minuto (EMOM), su nombre con «Cambiar»,
    sus repeticiones y su peso (para todas las rondas) y una casilla por ronda.
    @param {PlanDay} d @param {Finish} f @param {number} i @param {number} j @param {number[] | null} cur @param {any} v */
const finishRow = (d, f, i, j, cur, v) => {
  const e = d.ex[i];
  const a = /** @type {Workout} */ (W).sets[i];
  const s = a.find(x => !x.ok) || a[0] || { r: '', w: '' };
  const weight = heavyGear(e) ? html`
    <label class="final-num">
      <input type="number" inputmode="decimal" data-c="finalWeight" data-i="${i}" value="${s.w ? toDisplayWeight(+s.w) : ''}"
          placeholder="–" aria-label="${say `Peso, ${e.n}`}">
      <span>${weightUnit()}</span>
    </label>` : '';
  return html`
    <div class="final-row set-row${cur && cur[0] == i ? ' current' : ''}${v.st == j ? ' final-now' : ''}" id="ex${i}">
      <div class="thumb" data-a="exerciseHowTo" data-n="${e.n}" role="button" tabindex="0" aria-label="${say `Cómo se hace: ${e.n}`}">
        ${exPicture(e.n, 48)}
      </div>
      <div class="fx-1 minw-0">
        <div class="final-name">
          ${f.m == 'emom' ? html`<span class="final-tag">Min ${raw(j + 1)}</span>` : ''}
          <b>${e.n}</b>
          <button class="final-swap" data-a="openSwap" data-i="${i}" aria-label="${say `Cambiar ${e.n}`}">${icon('swp', 15)}</button>
        </div>
        <div class="final-line">
          <label class="final-num">
            <input type="number" inputmode="decimal" data-c="finalReps" data-i="${i}" value="${s.r}"
                aria-label="${say `Repeticiones, ${e.n}`}">
            <span>${unitOf(e) || 'reps'}</span>
          </label>
          ${weight}
        </div>
      </div>
      <div class="final-checks">
        ${a.map((x, r) => html`
          <button class="check${x.ok ? ' on' : ''}" data-a="toggleSetDone" data-i="${i}" data-j="${r}"
              aria-label="${say `Ronda ${r + 1} hecha, ${e.n}`}" aria-pressed="${x.ok ? 'true' : 'false'}">${raw(r + 1)}</button>`)}
      </div>
    </div>`;
};
/** Un ejercicio del final en el Overview: su imagen, su minuto (EMOM), su nombre y sus repeticiones; al editar, sus botones.
    @param {PlanDay} d @param {Finish} f @param {number} i @param {number} j @param {boolean} editing
    @param {(d: PlanDay, e: PlanExercise, i: number) => any} edit */
const finishOverviewRow = (d, f, i, j, editing, edit) => {
  const e = d.ex[i];
  return html`
    <div class="final-item">
      <div class="thumb">${exPicture(e.n, 48)}</div>
      <div class="fx-1 minw-0">
        <div class="final-name">${f.m == 'emom' ? html`<span class="final-tag">Min ${raw(j + 1)}</span>` : ''}<b>${e.n}</b></div>
        <div class="muted fs-13">${raw(targetText(e))}</div>
        ${editing ? edit(d, e, i) : ''}
      </div>
    </div>`;
};
/* el final en el Overview: su tarjeta, con el reloj quieto en su duración (workout/overview, overviewBlock: k, el bloque, y n, su
   letra; edit, los botones de un ejercicio al editar). null si el bloque no es un final */
finalHooks.finishOverview = (/** @type {PlanDay} */ d, /** @type {{ x: number[] }} */ k, /** @type {number} */ n, /** @type {boolean} */ editing, /** @type {any} */ edit) => {
  const f = finishOf(d, k.x[0]);
  if (!f)
    return null;
  return html`
    <div class="row mt-14">
      <b class="muted">SERIE ${raw(String.fromCharCode(65 + n))}</b>
      <b class="c-wnx">${f.m == 'emom' ? 'EMOM' : 'AMRAP'}</b>
    </div>
    <div class="card final-card">
      <div class="final-top">
        ${dialHtml(clockView(d, f, null))}
        <div class="minw-0"><b class="fs-18">${finishTitle(f)}</b><div class="muted fs-13">${finishHow(f, roundsIn(d, f.x))}</div></div>
      </div>
      ${f.x.map((i, j) => finishOverviewRow(d, f, i, j, editing, edit))}
    </div>`;
};
/* el final en el entreno (workout/session, exerciseSection): la tarjeta entera con el primero de sus ejercicios y nada con los
   demás (''); null si el ejercicio no es de un final. head: la cabecera del bloque (SERIE C, con sus flechas) */
finalHooks.finishSession = (/** @type {PlanDay} */ d, /** @type {number} */ i, /** @type {number[] | null} */ cur, /** @type {() => any} */ head) => {
  const f = W ? finishOf(d, i) : null;
  if (!f)
    return null;
  if (i != f.x[0])
    return '';
  const k = String(i);
  const c = clockOf(k);
  const v = clockView(d, f, c);
  ensureTick();
  const w = /** @type {Workout} */ (W);
  const done = f.x.every(x => w.sets[x].length && w.sets[x].every(s => s.ok));
  return html`
    <div class="exercise card final-block${done ? ' done' : ''}" id="wodb${k}">
      ${head()}
      <div class="final-top">
        ${dialHtml(v, k)}
        <div class="minw-0 fx-1">
          <b class="fs-18">${finishTitle(f)}</b>
          <div class="muted fs-13" id="wodn${k}">${v.line}</div>
          <div class="final-ctl">${clockControls(k, f, c, v)}</div>
        </div>
      </div>
      ${f.x.map((x, j) => finishRow(d, f, x, j, cur, v))}
      <div class="grid-2 mt-8">
        <button data-a="finalRoundLess" data-i="${k}">− Ronda</button>
        <button data-a="finalRoundMore" data-i="${k}">+ Ronda</button>
      </div>
    </div>`;
};
/* ¿el ejercicio `i` del día `d` es de un final? (sin descanso tras sus series: workout/technique, restAfterSet; y fuera de la
   cuenta de minutos del día: workout/targets, dayMinutes) */
finalHooks.inFinish = (/** @type {PlanDay} */ d, /** @type {number} */ i) => !!finishOf(d, i);
finalHooks.finishSeconds = finishSeconds;
/* — el reloj — */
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
/* cuatro veces por segundo, mientras alguno corre */
const ensureTick = () => {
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
/* los avisos: en la preparación y al final de cada minuto (y del AMRAP), 3, 2, 1 cortos; al empezar cada minuto del EMOM y al
   arrancar el AMRAP, uno largo con vibración @param {string} k @param {Finish} f @param {any} v */
const sound = (k, f, v) => {
  /* (cada aviso, con su clave: p3, p2, p1 al prepararse; m5 al empezar el minuto 6 del EMOM y m5:3… al acabarlo; go al
     arrancar el AMRAP y a3… al acabarlo) */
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
  if (/\d$/.test(key) && (v.ph == 'pre' || v.left <= 3))
    beep(0);
  else {
    beep(1);
    buzz([150]);
  }
};
/* EMOM: el minuto que acaba deja hecho su ejercicio (el de su ronda), si no lo estaba; devuelve si ha acabado alguno
   @param {Finish} f @param {any} c @param {any} v */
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
  /* el EMOM que acaba con todo hecho: guardar el entreno, como con la última serie (workout/session, toggleSetDone) */
  if (ended && workoutDone())
    A.finishAsk();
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
/* AMRAP: una ronda más hecha (la que va empezada se completa); si ya estaban todas, se añade */
A.finalRound = (/** @type {number} */ i) => {
  const f = W ? finishOf(S.plan[S.selectedDay], i) : null;
  if (!f || !W)
    return;
  const w = W;
  const r = Math.min(...doneCounts(f)) + 1;
  f.x.forEach(x => {
    const a = w.sets[x];
    while (a.filter(s => s.ok).length < r) {
      const s = a.find(y => !y.ok);
      if (s) {
        s.ok = 1;
        s.ws = 0;
      }
      else
        a.push({ r: a[a.length - 1].r, w: a[a.length - 1].w, ok: 1 });
    }
  });
  buzz(30);
  R();
};
/* una ronda más (o menos) para todos sus ejercicios; si la que se quita estaba hecha, se puede deshacer */
A.finalRoundMore = (/** @type {number} */ i) => {
  const f = W ? finishOf(S.plan[S.selectedDay], i) : null;
  if (!f || !W)
    return;
  const w = W;
  f.x.forEach(x => {
    const a = w.sets[x];
    const m = a[a.length - 1];
    a.push({ r: m ? m.r : 10, w: m ? m.w : '', ws: 1, ok: 0 });
  });
  R();
};
A.finalRoundLess = (/** @type {number} */ i) => {
  const f = W ? finishOf(S.plan[S.selectedDay], i) : null;
  if (!f || !W || f.x.some(x => /** @type {Workout} */ (W).sets[x].length < 2))
    return;
  const w = W;
  const gone = f.x.map(x => /** @type {WorkoutSet} */ (w.sets[x].pop()));
  R();
  if (gone.some(s => s.ok))
    toast('Ronda hecha quitada', () => {
      if (W === w) {
        f.x.forEach((x, n) => w.sets[x].push(gone[n]));
        R();
      }
    });
};
/* las repeticiones y el peso de un ejercicio del final, para todas sus rondas */
C.finalReps = (/** @type {HTMLInputElement} */ e, /** @type {number} */ i) => {
  const v = clampNum(typedNum(e.value), 0, 1e5, 0);
  (W && W.sets[i] || []).forEach(s => {
    s.r = v;
  });
};
C.finalWeight = (/** @type {HTMLInputElement} */ e, /** @type {number} */ i) => {
  const v = fromDisplayWeight(clampNum(typedNum(e.value), 0, 2000, 0));
  (W && W.sets[i] || []).forEach(s => {
    s.w = v;
    s.ws = 0;
  });
  R();
};
