/* ═══ workout/session ═══
   Sesión activa: series, siguiente, pausa, esfuerzo (RPE), descanso y flechas.
   Define: live, foldPassed, sessionHeader, setRow, restRunning, doneBefore, exerciseHead, exerciseTools2, exerciseSection, sessionFooter, sessionView, scrollToCurrent, nextSet, restEnded, amrapPending, setToggle, setName, setNo, foldButton, foldSummary, anLiveOn, exThumb, restPill, rpeRow, avgEffort, nextUpBar, blockArrowLive, setLabelButton, blockHeader  · acciones/registros: 17
*/
import { listAnd, say, tr } from '../core/i18n.js';
import { $, clampNum, fmtDuration, fmtMinSec, round1, roundInt, typedNum } from '../core/util.js';
import { toast } from '../core/toast.js';
import { A, C } from '../core/registry.js';
import { S, setOverviewMode, setW, W } from '../core/state.js';
import { icon } from '../core/icons.js';
import { dialog, sheet } from '../core/ui.js';
import { R } from '../core/render.js';
import { restorePlanBackup } from '../routines/builder.js';
import { blockBadge, dayBlocks, exToolsHtml } from './day.js';
import { amrapSet, targetLine, targetText, unitHead, unitName, unitOf, usesWeight } from './targets.js';
import { lastTimeLine, prefillSets, setText, suggestAfter } from './progression.js';
import { usesBarbell } from './plates.js';
import { deloadStrip, isDeloadWeek } from './deload.js';
import { restAfterSet, setLabel, setTechnique, withTechnique } from './technique.js';
import { currentSet, setOrder } from './order.js';
import { TECHNIQUES } from '../data/techniques.js';
import { progressBody } from '../dashboard/progress.js';
import { fromDisplayWeight, toDisplayWeight, weightUnit } from '../profile/units.js';
import { buzz } from '../profile/feedback.js';
import { exPicture } from '../extras/pictures.js';
import { rpeOn } from './rpe.js';
import { html, raw } from '../core/html.js';
import { elapsedMs, liftScore } from '../core/calc.js';
/** La serie que toca ([ejercicio, fila]; workout/order) o null si están todas hechas.
    @typedef {number[] | null} CurrentSet */
/** Un bloque del día (workout/day: dayBlocks): los ejercicios `x` de una superserie o triserie `b`, o uno suelto.
    @typedef {{ b?: number, x: number[] }} DayBlock */
/** El entreno en curso, para lo que solo se hace con uno en marcha (pintarlo, o una acción que ya ha mirado que lo hay). */
const live = () => /** @type {Workout} */ (W);
/** Al pasar a otro ejercicio, el que toca se despliega y el anterior, si ya está completo, se pliega. @param {CurrentSet} current */
const foldPassed = current => {
  const w = live();
  if (!current || w.lastCurrent === current[0])
    return;
  const previous = w.lastCurrent;
  w.lastCurrent = current[0];
  const folded = w.folded = w.folded || /** @type {Record<string, any>} */ ({});
  delete folded[current[0]];
  if (previous != null && previous !== current[0] && w.sets[previous] && w.sets[previous].length && w.sets[previous].every(s => s.ok))
    folded[previous] = 1;
};
/** La cabecera que se queda arriba: cronómetro, serie en curso y descanso (o pausa), la barra de progreso y lo que viene.
    @param {PlanDay} day @param {CurrentSet} current @param {number} done @param {number} total */
const sessionHeader = (day, current, done, total) => {
  const w = live();
  const elapsed = roundInt(elapsedMs(w.startedAt, w.pausedAt, Date.now()) / 1000);
  return html`
    <div class="session-head">
      <div class="page-head">
        <b class="fs-22" id="tm">${raw(fmtDuration(elapsed))}</b>
        <span>Serie ${Math.min(done + 1, total)}/${total}</span>
        <span class="muted minw-60 ta-r">${w.pausedAt ? 'En pausa' : restPill()}</span>
      </div>
      <div class="bar h-5 m-10-0"><i class="bg-a2" data-style="width:${done / total * 100}%"></i></div>
      ${raw(nextUpBar(day, current))}
    </div>`;
};
/** La fila de una serie: número, etiqueta de la técnica, repeticiones, peso (o un guion si el ejercicio no lleva), descanso y
    «hecha». @param {PlanExercise} exercise @param {number} exIndex @param {WorkoutSet} set @param {number} setIndex
    @param {boolean} isCurrent */
const setRow = (exercise, exIndex, set, setIndex, isCurrent) => {
  const w = live();
  const name = setName(setIndex, set, exercise);
  const weightInput = html`
    <input type="number" inputmode="decimal" data-c="setWeight" data-i="${exIndex}" data-j="${setIndex}"
        value="${set.w ? toDisplayWeight(set.w) : ''}"
        placeholder="${weightUnit()}"${raw(set.ws && !set.ok ? (w.deload ? ' class="deload-weight"' : ' class="suggested"') : '')}
        aria-label="${say `${set.ws && !set.ok ? 'Peso sugerido' : 'Peso'}, ${name}`}">`;
  const rest = restAfterSet(exIndex, setIndex);
  return html`
    <div class="set-row${isCurrent ? ' current' : ''}">
      <span>${raw(setNo(w.sets[exIndex], setIndex))}</span>
      ${raw(setLabelButton(set))}
      <input type="number" inputmode="decimal" data-c="setReps" data-i="${exIndex}" data-j="${setIndex}"
          value="${set.r}"${raw(w.deload && !set.ok ? ' class="deload-weight"' : '')}${raw(amrapSet(exercise, set, setIndex) ? ' placeholder="AMRAP"' : '')}
          aria-label="${say `${unitName(exercise)}, ${name}`}">
      ${raw(!usesWeight(exercise) ? '<span class="muted ta-c">–</span>' : weightInput)}
      <span class="fs-13">${raw(rest ? fmtMinSec(rest) : '–')}</span>
      <button class="check ${set.ok ? 'on' : ''}" data-a="toggleSetDone" data-i="${exIndex}" data-j="${setIndex}"
          aria-label="${say `Hecha, ${name}`}" aria-pressed="${set.ok ? 'true' : 'false'}">✓</button>
    </div>`;
};
/** El descanso en marcha, bajo la serie que lo lanzó: −15 s, la cuenta atrás con «Saltar» y +15 s.
    @param {number} exIndex @param {number} setIndex */
const restRunning = (exIndex, setIndex) => W && W.restEndsAt && W.restAfter && W.restAfter[0] == exIndex && W.restAfter[1] == setIndex ? html`
  <div class="rest-row">
    <button data-a="adjustRest" data-i="-15">−15s</button>
    <span>
      Descanso<br>
      <b id="rt">${raw(fmtMinSec(Math.max(0, Math.ceil((W.restEndsAt - Date.now()) / 1000))))}</b><br>
      <small data-a="adjustRest" data-i="0" role="button" tabindex="0" class="cur-pointer td-u">Saltar</small>
    </span>
    <button data-a="adjustRest" data-i="15">+15s</button>
  </div>` : '';
/** Las series ya hechas con otro ejercicio antes de cambiarlo por este (Swap): se guardan en el historial de aquel.
    @param {number} exIndex */
const doneBefore = exIndex => {
  const names = [...new Set(live().sets[exIndex].filter(s => s.ok && s.n).map(s => s.n))];
  return names.length ? html`
    <div class="muted fs-12">Las series ya hechas se guardan en ${listAnd(names.map(n => say `«${n}»`))}</div>` : '';
};
/* la cabecera de un ejercicio: foto o figura, nombre, la variante de su rutina (entrenos a la carta; no la del que lo cambió
   con Swap), objetivo, la última vez y, si se cambió con Swap, desde cuál */
const exerciseHead = (/** @type {PlanExercise} */ exercise, /** @type {number} */ exIndex) => html`
  <div class="exercise-head">
    ${exThumb(exercise.n, exIndex)}
    <div class="minw-0">
      <b class="fs-18">${exercise.n}</b>
      ${exercise.nt && !exercise.o ? html`<div class="ex-variant">${exercise.nt}</div>` : ''}
      ${targetLine(exercise, exIndex)}
      ${lastTimeLine(exercise, exIndex)}
      ${exercise.o ? html`
        <div class="muted fs-12">
          Cambiado desde: ${exercise.o} · <u data-a="swapUndo" data-i="${exIndex}" role="button" tabindex="0" class="cur-pointer">Deshacer</u>
        </div>` : ''}
      ${doneBefore(exIndex)}
    </div>
    ${foldButton(exIndex)}
  </div>`;
/* la segunda fila de herramientas: Historial, Swap y, con barra, Discos */
const exerciseTools2 = (/** @type {PlanExercise} */ exercise, /** @type {number} */ exIndex) => html`
  <div class="exercise-tools">
    <button class="chip" data-a="exerciseHistory" data-i="${exIndex}">Historial</button>
    <button class="chip" data-a="openSwap" data-i="${exIndex}">${icon('swp', 15)} Swap</button>
    ${usesBarbell(exercise.n) ? html`
      <button class="chip icon-only" data-a="openPlates" data-i="${exIndex}" aria-label="${say `Discos, ${exercise.n}`}">
        ${icon('plate', 18)}
      </button>` : ''}
  </div>`;
/** Un ejercicio del entreno: su bloque (superserie…), cabecera, herramientas, las series con su descanso y RPE, y ± serie.
    blockOf[i] = [bloque, si es el primero del bloque].
    @param {PlanDay} day @param {DayBlock[]} blocks @param {Record<number, [number, boolean]>} blockOf
    @param {PlanExercise} exercise @param {number} exIndex @param {CurrentSet} current */
const exerciseSection = (day, blocks, blockOf, exercise, exIndex, current) => {
  const w = live();
  const sets = w.sets[exIndex];
  const rows = sets.map((set, setIndex) => html`
    ${setRow(exercise, exIndex, set, setIndex, !!current && current[0] == exIndex && current[1] == setIndex)}
    ${restRunning(exIndex, setIndex)}
    ${rpeRow(exIndex, setIndex, set)}`);
  return html`
    <div class="exercise${w.folded && w.folded[exIndex] ? ' folded' : ''}${sets.length && sets.every(s => s.ok) ? ' done' : ''}"
        id="ex${exIndex}">
      ${blockOf[exIndex][1] ? blockHeader(blocks, blockOf[exIndex][0], current) : ''}
      ${blockBadge(day.ex, exIndex)}
      ${exerciseHead(exercise, exIndex)}
      ${foldSummary(exercise, exIndex)}
      ${exToolsHtml(exercise, exIndex)}
      ${exerciseTools2(exercise, exIndex)}
      <div class="set-head">
        <span>Set</span>
        <span></span>
        <span>${raw(unitHead(exercise))}</span>
        <span>${usesWeight(exercise) ? 'Peso' : ''}</span>
        <span>Desc.</span>
        <span>Log</span>
      </div>
      ${rows}
      <div class="grid-2 mt-8">
        <button data-a="removeSet" data-i="${exIndex}">− Serie</button>
        <button data-a="addSet" data-i="${exIndex}">+ Serie</button>
      </div>
    </div>`;
};
/* al final, «Salir y descartar» y «Guardar entreno»; abajo, pegada al borde, la barra de serie anterior, pausa y siguiente */
const sessionFooter = () => html`
  <div class="grid-2 m-16-0-84">
    <button data-a="discardAsk" class="bg-xd4d4da c-x111 bd-0 p-15 r-16 fs-15">Salir y descartar</button>
    <button data-a="finishAsk" class="bg-xfff c-x111 bd-0 p-15 r-16 fs-16 fw-700">Guardar entreno</button>
  </div>
  <div class="player-bar">
    <button data-a="previousSet" aria-label="Serie anterior">${icon('prv', 26)}</button>
    <button data-a="togglePause" aria-label="${live().pausedAt ? 'Reanudar' : 'Pausar'}">
      ${icon(live().pausedAt ? 'ply' : 'pau', 30)}
    </button>
    <button data-a="goToNextSet" aria-label="Siguiente serie">${icon('nxt', 26)}</button>
  </div>`;
/** La pantalla del entreno en curso. */
export function sessionView() {
  const w = live();
  const day = S.plan[S.selectedDay];
  /** @type {DayBlock[]} */
  const blocks = dayBlocks(day);
  /** @type {Record<number, [number, boolean]>} */
  const blockOf = {};
  blocks.forEach((block, b) => block.x.forEach(i => blockOf[i] = [b, block.x[0] == i]));
  let total = 0;
  let done = 0;
  w.sets.forEach(sets => sets.forEach(set => {
    total++;
    if (set.ok)
      done++;
  }));
  /* la serie que toca, en el orden del entreno (por rondas en las superseries: workout/order) */
  const current = currentSet();
  foldPassed(current);
  return html`
    ${sessionHeader(day, current, done, total)}
    ${raw(w.deload ? deloadStrip() : '')}
    ${day.ex.map((exercise, exIndex) => exerciseSection(day, blocks, blockOf, exercise, exIndex, current))}
    ${sessionFooter()}`;
}
A.exerciseHistory = i => {
  const E = S.plan[S.selectedDay].ex[i];
  const n = E.n;
  const h = (S.exerciseHistory || {})[n] || [];
  const all = h.flatMap(x => x.s);
  /* el mejor peso y el mejor 1RM estimado, con las series que cuentan para las marcas (core/calc) */
  const bw = Math.max(0, ...all.map(s => +s[1] || 0));
  const rm = Math.max(0, ...all.map(liftScore));
  const best = bw && !unitOf(E) ? html`
    <div class="grid-2">
      <div class="card"><small>Mejor peso</small><br><b class="fs-20">${toDisplayWeight(bw)} ${weightUnit()}</b></div>
      <div class="card">
        <small>1RM estimado</small><br>
        <b class="fs-20">${rm ? round1(toDisplayWeight(rm)) + ' ' + weightUnit() : '—'}</b>
      </div>
    </div>` : '';
  const chart = h.length > 1 && !unitOf(E) ? html`<div class="progress-chart">${raw(progressBody(n))}</div>` : '';
  const list = h.slice(0, 12).map(x => html`
    <div class="item cols-1fr"><b>${raw(x.d)}</b><small>${raw(x.s.map(s => setText(E, s)).join(' · '))}</small></div>`).join('');
  sheet(html`
    <h3>${n}</h3>
    ${raw(h.length ? best + chart + list : html`
      <p class="muted">Aún no hay registros de este ejercicio. Se guardan al pulsar «Guardar entreno».</p>`)}`);
};
A.togglePause = () => {
  if (!W)
    return;
  if (W.pausedAt) {
    const g = Date.now() - W.pausedAt;
    W.startedAt += g;
    if (W.restEndsAt)
      W.restEndsAt += g;
    W.pausedAt = 0;
  }
  else
    W.pausedAt = Date.now();
  R();
};
const scrollToCurrent = () => {
  const e = $('.set-row.current');
  e && e.scrollIntoView({ behavior: 'smooth', block: 'center' });
};
const nextSet = () => {
  const w = live();
  const c = currentSet();
  if (!c) {
    A.finishAsk();
    return;
  }
  const i = c[0];
  const j = c[1];
  w.sets[i][j].ok = 1;
  w.lastBeep = 0;
  w.restAfter = [i, j];
  w.sets[i][j].ws = 0;
  const rs = restAfterSet(i, j);
  w.restEndsAt = rs ? Date.now() + rs * 1000 : 0;
  const nx = currentSet();
  if (!nx) {
    w.restEndsAt = 0;
    R();
    A.finishAsk();
    return;
  }
  R();
  /* si toca otro ejercicio (superserie, o el siguiente), se pasa a él al acabar el descanso: restEnded */
  if (!w.restEndsAt || nx[0] == i)
    scrollToCurrent();
};
/** Al acabar o saltar el descanso: si la serie que toca es la que sigue en el orden y es de otro ejercicio, se va a ella
    (F-12). Si se marcó una serie saltándose otras, no se vuelve atrás a la que quedó pendiente. */
export const restEnded = () => {
  const after = W && W.restAfter;
  const c = after && currentSet();
  if (!after || !c || c[0] == after[0])
    return;
  const o = setOrder();
  const at = (/** @type {number[]} */ p) => o.findIndex(x => x[0] == p[0] && x[1] == p[1]);
  if (at(c) > at(after))
    scrollToCurrent();
};
A.previousSet = () => {
  const w = W;
  if (!w)
    return;
  /** @type {number[] | null} */
  let r = null;
  setOrder().forEach(([i, j]) => {
    if (w.sets[i][j].ok)
      r = [i, j];
  });
  if (!r)
    return;
  const [i, j] = /** @type {number[]} */ (r);
  w.sets[i][j].ok = 0;
  w.restEndsAt = 0;
  w.restAfter = undefined;
  R();
  scrollToCurrent();
};
A.discardWorkout = () => {
  sheet();
  setW(null);
  R();
  restorePlanBackup();
  R();
};
/** Una serie AMRAP (las de un entreno a la carta y, en un programa, las filas extra de una técnica: targets, amrapSet) no
   tiene un número que dar por bueno: no se marca hecha hasta que se apuntan las repeticiones que han salido (las escritas en su
   casilla, aunque aún no se haya salido de ella). @param {number} i @param {number} j */
const amrapPending = (i, j) => {
  const e = S.plan[S.selectedDay].ex[i];
  const s = W && W.sets[i] && W.sets[i][j];
  if (!e || !s || s.ok || !amrapSet(e, s, j) || +s.r > 0)
    return false;
  const f = /** @type {HTMLInputElement} */ ($(`[data-c="setReps"][data-i="${i}"][data-j="${j}"]`));
  const v = f ? clampNum(typedNum(f.value), 0, 1e5, 0) : 0;
  if (v > 0) {
    s.r = v;
    return false;
  }
  toast('Apunta las repeticiones que has hecho');
  f && f.focus();
  return true;
};
/** @param {number} i @param {any} b */
const setToggle = (i, b) => {
  const w = live();
  const j = +b.dataset.j;
  const s = w.sets[i][j];
  s.ok = !s.ok;
  if (s.ok)
    s.ws = 0;
  w.lastBeep = 0;
  w.restAfter = [i, j];
  const rs = s.ok ? restAfterSet(i, j) : 0;
  w.restEndsAt = rs ? Date.now() + rs * 1000 : 0;
  R();
};
/** Cómo se llama una fila de series para los lectores de pantalla: «serie 2, Press banca» (o «drop set, …»).
    @param {number} j @param {WorkoutSet} s @param {PlanExercise} e */
const setName = (j, s, e) => say `${s.t == 1 ? 'drop set' : s.t == 2 ? 'rest-pause' : say `serie ${j + 1}${(k => k == 'WRK' ? '' : ', ' + tr(TECHNIQUES[k][0]).toLowerCase())(setTechnique(s))}`}, ${e.n}`;
/** Número que se ve a la izquierda de la fila: el de la serie (sin contar las filas extra), D en el drop set y + en el bloque
    de rest-pause. @param {WorkoutSet[]} a @param {number} j */
const setNo = (a, j) => a[j].t == 1 ? 'D' : a[j].t == 2 ? '+' : a.slice(0, j + 1).filter(x => !x.t).length;
const foldButton = (/** @type {number} */ i) => html`
  <button class="fold-btn" data-a="toggleFold" data-i="${i}" aria-label="Plegar o desplegar ejercicio">${icon('chev', 20)}</button>`;
/** @param {PlanExercise} e @param {number} i */
const foldSummary = (e, i) => {
  const a = live().sets[i] || [];
  const ok = a.filter(s => s.ok).length;
  return html`
    <div class="exercise-summary" data-a="toggleFold" data-i="${i}" role="button" tabindex="0">
      <span><b>${raw(ok)}/${a.length}</b> series</span>
      <span>${raw(targetText(e))}</span>
    </div>`;
};
A.toggleFold = (/** @type {number} */ i, /** @type {any} */ b) => {
  if (!W)
    return;
  const k = +b.dataset.i;
  const folded = W.folded = W.folded || /** @type {Record<string, any>} */ ({});
  if (folded[k])
    delete folded[k];
  else
    folded[k] = 1;
  R();
};
const anLiveOn = (/** @type {number} */ i) => {
  try {
    const c = currentSet();
    return !!(c && c[0] == i && W && !W.pausedAt && !W.restEndsAt);
  }
  catch (e) {
    return false;
  }
};
/** @param {string} n @param {number} i */
const exThumb = (n, i) => {
  const on = anLiveOn(i);
  const s = exPicture(n, 64);
  /* al tocar la imagen, cómo se hace el ejercicio (F-14: library/howto) */
  const at = html` data-a="exerciseHowTo" data-n="${n}" role="button" tabindex="0" aria-label="Cómo se hace: ${n}"`;
  return html`<div class="thumb${raw(on ? ' live' : '')}"${at}>${raw(s)}</div>`;
};
const restPill = () => W && W.restEndsAt ? html`
  <button class="rest-pill" data-a="scrollToRest" aria-label="Ir al descanso">
    Descanso <b id="rt2">${raw(fmtMinSec(Math.max(0, Math.ceil((W.restEndsAt - Date.now()) / 1000))))}</b>
  </button>` : '';
A.scrollToRest = () => {
  const r = document.querySelector('.rest-row');
  if (r)
    r.scrollIntoView({ block: 'center', behavior: 'smooth' });
};
A.toggleSetDone = (/** @type {number} */ i, /** @type {any} */ b) => {
  if (!W || amrapPending(i, +b.dataset.j))
    return;
  W.lastBeep = 0;
  setToggle(i, b);
  const e = S.plan[S.selectedDay].ex[i];
  const s = W.sets[i][+b.dataset.j];
  if (s && s.ok) {
    buzz(30);
    /* récord de peso: más que nunca en el historial y más que en las otras series ya hechas hoy (así avisa una vez, no en
       cada serie con ese peso) */
    const h = (S.exerciseHistory || {})[e.n] || [];
    const before = Math.max(0, ...h.flatMap(x => x.s.map(y => +y[1] || 0)), ...W.sets[i].filter(x => x !== s && x.ok && !x.n).map(x => +x.w || 0));
    const hadHistory = h.some(x => x.s.some(y => +y[1] > 0));
    if (s.w > 0 && hadHistory && s.w > before)
      toast(say `Nuevo récord en ${e.n}: ${toDisplayWeight(s.w)} ${weightUnit()}`);
    /* era la última que faltaba: en vez del descanso, la ventana de guardar el entreno, como con «Siguiente serie» (I-28) */
    if (W.sets.every(a => a.every(x => x.ok))) {
      W.restEndsAt = 0;
      R();
      A.finishAsk();
      return;
    }
  }
  if (S.autoRest === 0 && W && W.restEndsAt && W.sets[i][+b.dataset.j].ok) {
    W.restEndsAt = 0;
    R();
    restEnded();
  }
};
A.goToNextSet = () => {
  if (!W)
    return;
  const c = currentSet();
  if (c && amrapPending(c[0], c[1])) {
    scrollToCurrent();
    return;
  }
  W.lastBeep = 0;
  nextSet();
  /* sin descanso automático, se pasa enseguida a la serie que toca */
  if (S.autoRest === 0 && W && W.restEndsAt) {
    W.restEndsAt = 0;
    R();
    restEnded();
  }
};
A.startWorkout = () => {
  const d = S.plan[S.selectedDay];
  /* un día sin ejercicios (se quitaron todos en el Overview) no tiene nada que empezar */
  if (!d.ex.length)
    return;
  setOverviewMode(0);
  /** @type {Workout} */
  const w = { startedAt: Date.now(), restEndsAt: 0, openPanels: {}, sets: d.ex.map(e => Array.from({ length: e.s }, () => ({ r: 10, w: S.lastWeights[e.n] || '', ok: 0 }))) };
  setW(w);
  /* semana de descarga (F-18): mismas series con el 65 % del peso, 2 repeticiones menos y sin técnicas de intensidad */
  if (isDeloadWeek(S.week))
    w.deload = 1;
  R();
  scrollTo(0, 0);
  w.sets.forEach((a, i) => {
    prefillSets(d.ex[i], a);
    if (!w.deload) {
      withTechnique(d.ex[i], a);
      prefillSets(d.ex[i], a);
    }
  });
  R();
};
/** @param {number} i @param {number} j @param {WorkoutSet} s */
const rpeRow = (i, j, s) => {
  if (!W || W.pausedAt || !s.ok || !W.restAfter || W.restAfter[0] != i || W.restAfter[1] != j)
    return '';
  const e = S.plan[S.selectedDay].ex[i];
  if (!e || unitOf(e))
    return '';
  /* el esfuerzo, solo si se activó en Ajustes avanzados (F-42). Hasta la 1.0.31 iba aquí, además, el botón «+ Drop set», que
     añadía una serie con menos peso: se quitó en la 1.0.4. El drop set de un programa sigue saliendo solo (workout/technique) */
  return !rpeOn() ? '' : html`
    <div class="rpe">
      <span>RPE</span>
      ${[6, 7, 8, 9, 10].map(v => html`
        <button class="chip${s.q == v ? ' on' : ''}" data-a="setRpe" data-i="${i}" data-j="${j}" data-v="${v}">${v}</button>`)}
    </div>`;
};
A.setRpe = (/** @type {number} */ i, /** @type {any} */ b) => {
  const s = W && W.sets[i] && W.sets[i][+b.dataset.j];
  if (!s)
    return;
  const v = +b.dataset.v;
  s.q = s.q == v ? 0 : v;
  R();
};
export const avgEffort = () => {
  /** @type {number[]} */
  const q = [];
  (W ? W.sets : []).forEach(a => a.forEach(s => {
    if (s.ok && +s.q > 0)
      q.push(+s.q);
  }));
  return q.length >= 3 ? Math.round(q.reduce((a, b) => a + b, 0) / q.length * 10) / 10 : 0;
};
/** @param {PlanDay} d @param {CurrentSet} cur */
const nextUpBar = (d, cur) => {
  if (!cur)
    return html`<div class="session-now done"><span>Entreno completado</span></div>`;
  const e = d.ex[cur[0]];
  const a = live().sets[cur[0]];
  const n = a.filter(s => s.ok).length;
  return html`
    <button class="session-now" data-a="scrollToCurrentSet" aria-label="Ir al ejercicio actual">
      <span>${e.n}</span>
      <small>Serie ${Math.min(n + 1, a.length)}/${a.length}</small>
    </button>`;
};
A.scrollToCurrentSet = () => {
  const c = currentSet();
  if (!c)
    return;
  const el = document.getElementById('ex' + c[0]);
  const h = document.querySelector('.session-head');
  if (!el)
    return;
  const top = el.getBoundingClientRect().top + window.scrollY - (h ? h.offsetHeight : 90) - 8;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
};
/** @param {DayBlock[]} L @param {number} n @param {CurrentSet} cur */
const blockArrowLive = (L, n, cur) => {
  try {
    return !!(cur && W && !W.pausedAt && !W.restEndsAt && L[n] && L[n].x.includes(cur[0]));
  }
  catch (e) {
    return false;
  }
};
/* la etiqueta de una serie (WKT, DS, RP, CL…), que al tocarla explica su técnica (F-11); en color, si no es una serie normal */
const setLabelButton = (/** @type {WorkoutSet} */ s) => {
  const k = setTechnique(s);
  return html`
    <button class="set-kind${k != 'WRK' ? ' technique' : ''}" data-a="techniqueInfo" data-v="${k}"
        aria-label="${say `Técnica: ${TECHNIQUES[k][0]}`}">${setLabel(s)}</button>`;
};
const blockHeader = (/** @type {DayBlock[]} */ L, /** @type {number} */ n, /** @type {CurrentSet} */ cur) => html`
  <div class="series-label">
    SERIE ${raw(String.fromCharCode(65 + n))} <span class="arrows${blockArrowLive(L, n, cur) ? ' live' : ''}" aria-hidden="true">
      <span>›</span>
      <span>›</span>
      <span>›</span>
    </span>
  </div>`;
/* — manejadores de esta función (registros A / C / U) — */
/* etiqueta de técnica de una serie (F-11): qué técnica es, cómo se ejecuta y qué hace la app con ella */
A.techniqueInfo = (/** @type {number} */ i, /** @type {any} */ b) => {
  const t = TECHNIQUES[b.dataset.v];
  /* tras el nombre, la etiqueta que se ha tocado (WKT en una serie de pirámide) */
  if (t)
    dialog(html`${t[0]} <span class="muted">· ${(b.textContent || '').trim() || b.dataset.v}</span>`, html`
      ${t[1]}
      ${raw(t[2] ? html`<br><br><b>En el entreno:</b> ${t[2]}` : '')}
    `, [['Entendido', 'doNothing', 'primary']]);
};
A.addSet = (/** @type {number} */ i) => {
  const a = W && W.sets[i];
  if (!a || !a.length)
    return;
  /* una serie más como la última normal (sin copiar el drop set ni el rest-pause, ni su técnica si es solo de la última) */
  const m = a.filter(x => !x.t).pop() || a[a.length - 1];
  const k = m.k && !['DS', 'RP', 'PAR'].includes(m.k) ? m.k : '';
  a.push(k ? { r: m.r, w: m.w, ws: 1, ok: 0, k } : { r: m.r, w: m.w, ws: 1, ok: 0 });
  R();
};
/* «− Serie» quita la última; si ya estaba hecha, se puede deshacer */
A.removeSet = (/** @type {number} */ i) => {
  const a = W && W.sets[i];
  if (!a || a.length < 2)
    return;
  const s = /** @type {WorkoutSet} */ (a.pop());
  R();
  if (s.ok)
    toast('Serie hecha quitada', () => {
      if (W && W.sets[i] === a) {
        a.push(s);
        R();
      }
    });
};
A.adjustRest = (/** @type {number} */ i) => {
  if (!W)
    return;
  W.restEndsAt = i ? W.restEndsAt + i * 1e3 : 0;
  W.lastBeep = 0;
  R();
  if (!i)
    restEnded();
};
/* lo anotado en una serie nunca es negativo ni disparatado (hasta 100.000: los metros de una distancia), ni el peso pasa de
   2.000 en la unidad elegida: descuadraría el volumen, los récords y la progresión */
C.setReps = (/** @type {HTMLInputElement} */ e, /** @type {number} */ i, /** @type {number} */ j) => {
  const s = W && W.sets[i] && W.sets[i][j];
  if (s)
    s.r = clampNum(typedNum(e.value), 0, 1e5, 0);
};
/* el peso escrito pasa como sugerido a las series siguientes (F-10) */
C.setWeight = (/** @type {HTMLInputElement} */ e, /** @type {number} */ i, /** @type {number} */ j) => {
  const a = W && W.sets[i];
  if (!a || !a[j])
    return;
  a[j].w = fromDisplayWeight(clampNum(typedNum(e.value), 0, 2000, 0));
  a[j].ws = 0;
  suggestAfter(S.plan[S.selectedDay].ex[i], a, j);
  R();
};
