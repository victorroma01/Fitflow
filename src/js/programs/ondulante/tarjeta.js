/* ═══ programs/ondulante/tarjeta ═══
   Versión de pruebas (pedido el 15-12-2026): la tarjeta de los finales del Híbrido ondulante (programs/ondulante/finales), en
   lugar de sus ejercicios sueltos y sin tempo, RIR ni descanso:
   - En el Overview (parche de workout/overview, overviewBlock): la letra de su bloque y su modo; el reloj quieto en su duración,
     «EMOM · 16 min» o «AMRAP · 15 min» y lo que se hace; y sus ejercicios en filas cortas (la imagen, que abre su ficha, el
     minuto del EMOM, el nombre y las repeticiones). Al editar, cada fila lleva sus botones (en un predefinido, solo «Cambiar»: programs/fijos).
   - En el entreno (parche de workout/session, exerciseSection): la cabecera de su bloque, el reloj con sus botones
     (programs/ondulante/reloj) y sus ejercicios en filas: la imagen (al tocarla, su ficha), el minuto del EMOM, el nombre con
     «Cambiar», las repeticiones y el peso (si lleva: no en los de peso corporal), que valen para todas sus rondas, y una casilla
     por ronda; debajo, «− Ronda» y «+ Ronda». La fila con la serie que toca lleva «set-row current», como las series de los
     demás ejercicios (la barra de abajo y «Siguiente serie» van a ella), y la del ejercicio del minuto del EMOM, «final-now».
   Las series siguen siendo las de siempre (W.sets: una fila por ronda), así que el historial, los récords y guardar el entreno
   no cambian: aquí solo se pintan de otro modo y se marcan por rondas.
   Define: cardHooks, heavyGear, finishTitle, finishThumb, finishRow, finishOverviewRow, liveFinish  · acciones/registros: 5
*/
import { say } from '../../core/i18n.js';
import { A, C } from '../../core/registry.js';
import { S, W } from '../../core/state.js';
import { R } from '../../core/render.js';
import { clampNum, typedNum } from '../../core/util.js';
import { toast } from '../../core/toast.js';
import { icon } from '../../core/icons.js';
import { html, raw } from '../../core/html.js';
import { targetText, unitOf, usesWeight } from '../../workout/targets.js';
import { exByName } from '../../library/model.js';
import { exPicture } from '../../extras/pictures.js';
import { buzz } from '../../profile/feedback.js';
import { fromDisplayWeight, toDisplayWeight, weightUnit } from '../../profile/units.js';
import { doneCounts, finishHow, finishOf, roundsIn } from './finales.js';
import { clockControls, clockOf, clockView, dialHtml, ensureTick } from './reloj.js';
/** @typedef {import('./finales.js').Finish} Finish */
const cardHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* ¿lleva peso que apuntar? (no los de peso corporal: flexiones, dominadas, saltos…) @param {PlanExercise} e */
const heavyGear = e => {
  const x = exByName(e.n);
  return usesWeight(e) && !(x && x.q == 'Peso corporal');
};
/** «EMOM · 16 min» o «AMRAP · 15 min». @param {Finish} f */
const finishTitle = f => f.m == 'emom' ? html`EMOM · ${raw(f.min)} min` : html`AMRAP · ${raw(f.min)} min`;
/** La imagen de un ejercicio del final, que abre su ficha (library/ficha). @param {PlanExercise} e */
const finishThumb = e => html`
  <div class="thumb" data-a="exerciseHowTo" data-n="${e.n}" role="button" tabindex="0" aria-label="${say `Cómo se hace: ${e.n}`}">
    ${exPicture(e.n, 48)}
  </div>`;
/** Un ejercicio del final en el entreno (ver arriba). `j`: su posición en el final; `cur`: la serie que toca; `v`: lo que enseña
    el reloj (programs/ondulante/reloj, clockView).
    @param {PlanDay} d @param {Finish} f @param {number} i @param {number} j @param {number[] | null} cur @param {any} v */
const finishRow = (d, f, i, j, cur, v) => {
  const e = d.ex[i];
  const a = /** @type {Workout} */ (W).sets[i];
  /* las repeticiones y el peso que se ven: los de la primera ronda sin hacer (o de la primera, si están todas) */
  const s = a.find(x => !x.ok) || a[0] || { r: '', w: '' };
  const weight = heavyGear(e) ? html`
    <label class="final-num">
      <input type="number" inputmode="decimal" data-c="finalWeight" data-i="${i}" value="${s.w ? toDisplayWeight(+s.w) : ''}"
          placeholder="–" aria-label="${say `Peso, ${e.n}`}">
      <span>${weightUnit()}</span>
    </label>` : '';
  return html`
    <div class="final-row set-row${cur && cur[0] == i ? ' current' : ''}${v.st == j ? ' final-now' : ''}" id="ex${i}">
      ${finishThumb(e)}
      <div class="fx-1 minw-0">
        <div class="final-name">
          ${f.m == 'emom' ? html`<span class="final-tag">Min ${raw(j + 1)}</span>` : ''}
          <b>${e.n}</b>
          <button class="final-swap touch-target" data-a="openSwap" data-i="${i}" aria-label="${say `Cambiar ${e.n}`}">
            ${icon('swp', 15)}
          </button>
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
          <button class="check touch-target${x.ok ? ' on' : ''}" data-a="toggleSetDone" data-i="${i}" data-j="${r}"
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
      ${editing ? html`<div class="thumb">${exPicture(e.n, 48)}</div>` : finishThumb(e)}
      <div class="fx-1 minw-0">
        <div class="final-name">${f.m == 'emom' ? html`<span class="final-tag">Min ${raw(j + 1)}</span>` : ''}<b>${e.n}</b></div>
        <div class="muted fs-13">${raw(targetText(e))}</div>
        ${editing ? edit(d, e, i) : ''}
      </div>
    </div>`;
};
/* el final en el Overview (k: el bloque; n: su número, que da su letra; edit: los botones de un ejercicio al editar, los de
   workout/overview); null si el bloque no es un final. Al editar, los demás ejercicios se mueven arrastrándolos
   (programs/arrastrar) y el final no: lo dice */
cardHooks.finishOverview = (/** @type {PlanDay} */ d, /** @type {{ x: number[] }} */ k, /** @type {number} */ n, /** @type {boolean} */ editing, /** @type {any} */ edit) => {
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
      ${editing ? html`<p class="muted fs-13 m-0-0-6">Va siempre al final del entreno: no se mueve.</p>` : ''}
      ${f.x.map((i, j) => finishOverviewRow(d, f, i, j, editing, edit))}
    </div>`;
};
/* el final en el entreno: la tarjeta entera con su primer ejercicio y nada con los demás (''); null si el ejercicio no es de un
   final. cur: la serie que toca; head: la cabecera de su bloque (SERIE E, con sus flechas: workout/session, blockHeader) */
cardHooks.finishSession = (/** @type {PlanDay} */ d, /** @type {number} */ i, /** @type {number[] | null} */ cur, /** @type {() => any} */ head) => {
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
/** El final que empieza en el ejercicio `i` del entreno en curso, o null. @param {number} i */
const liveFinish = i => W ? finishOf(S.plan[S.selectedDay], i) : null;
/* — manejadores de esta función (registros A / C / U) — */
/* AMRAP, «+1 ronda»: una ronda más hecha en todos sus ejercicios (la que va empezada se completa); si ya estaban todas las del
   plan, se añade otra */
A.finalRound = (/** @type {number} */ i) => {
  const f = liveFinish(i);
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
  const f = liveFinish(i);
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
  const f = liveFinish(i);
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
