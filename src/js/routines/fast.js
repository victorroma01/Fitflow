/* ═══ routines/fast ═══
   Entreno rápido: su tarjeta de Workout (workout/day) abre las preguntas, en una sola página: cuánto tiempo hay (de 10 a 90 min,
   de 5 en 5), qué grupos se quieren trabajar, cuánto del tiempo va a cada uno (de 5 en 5 %, siempre el 100 % entre todos, con
   los minutos al lado) y dónde se entrena (gimnasio o casa, con su material). «Ver propuesta» enseña el entreno que sale
   (routines/fastplan) con lo que dura; «Otra propuesta», otros ejercicios; y «Empezar entreno» lo empieza sin tocar el
   programa, como un entreno a la carta (routines/ondemand): su día se pone sobre el del plan mientras dura el entreno y, al
   guardarlo o descartarlo, vuelve el del plan. Queda en Registros como «Entreno rápido» y no completa el día del plan.
   Las respuestas se recuerdan para la próxima vez (S.fastPrefs).
   Define: FAST_MIN, FAST_MAX, FAST_STEP, SHARE_MIN, fastPrefs, maxGroups, evenSplit, draft, shown, usable, repaint, timeRow, groupChip, shareRow, placeRows, fastForm, fastExercise, fastBlock, placeText, fastProposal, propose  · acciones/registros: 8
*/
import { A } from '../core/registry.js';
import { S, saveState, W } from '../core/state.js';
import { $, fmtMinSec } from '../core/util.js';
import { listAnd, say } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { fullPage, pgHead, sheet, sheetDialog } from '../core/ui.js';
import { morph } from '../core/morph.js';
import { html, raw } from '../core/html.js';
import { GUIDE_OPTIONS } from '../data/templates.js';
import { restorePlanBackup } from './builder.js';
import { FAST_GROUPS, fastAvailable, fastDay } from './fastplan.js';
import { coverStyle, groupImage } from '../workout/images.js';
import { dayMinutes, planLine } from '../workout/targets.js';
import { blockEnd } from '../workout/rest.js';
import { blockKind, dayBlocks, dayStats } from '../workout/day.js';
import { exPicture } from '../extras/pictures.js';
/* el tiempo: de 10 a 90 min, de 5 en 5; cada grupo, al menos un 10 % */
const FAST_MIN = 10;
const FAST_MAX = 90;
const FAST_STEP = 5;
const SHARE_MIN = 10;
/** Las respuestas guardadas (S.fastPrefs), comprobadas: m, los minutos; g, los grupos con su parte ([['Hombros', 70], …]); l,
    'gym' o 'home'; t, el material en casa ('bw' o 'db'). Lo que no valga, como la primera vez: 30 min en el gimnasio. */
const fastPrefs = () => {
  const p = S.fastPrefs && typeof S.fastPrefs == 'object' ? S.fastPrefs : {};
  const m = Math.min(FAST_MAX, Math.max(FAST_MIN, Math.round((+p.m || 30) / FAST_STEP) * FAST_STEP));
  const g = Array.isArray(p.g) ? p.g.filter(x => Array.isArray(x) && FAST_GROUPS.includes(x[0]) && +x[1] > 0).map(x => [x[0], +x[1]]) : [];
  const o = { m, g, l: p.l == 'home' ? 'home' : 'gym', t: p.t == 'bw' ? 'bw' : 'db' };
  const sum = g.reduce((s, x) => s + x[1], 0);
  if (sum != 100 || g.length > maxGroups(m))
    o.g = evenSplit(g.slice(0, maxGroups(m)).map(x => x[0]));
  return o;
};
/** Cuántos grupos caben en `m` minutos: uno por cada 5 que quedan tras calentar, hasta 6. */
const maxGroups = m => Math.max(1, Math.min(6, Math.floor((m - 5) / 5)));
/** El reparto por igual, de 5 en 5: los primeros, con lo que sobra (3 grupos: 35, 35 y 30). */
const evenSplit = gs => {
  const n = gs.length;
  if (!n)
    return [];
  const base = Math.floor(100 / n / FAST_STEP) * FAST_STEP;
  let left = 100 - base * n;
  return gs.map(g => {
    const x = left > 0 ? FAST_STEP : 0;
    left -= x;
    return [g, base + x];
  });
};
/* las respuestas mientras se contestan, y la propuesta que se ve (su día y su número) */
let draft = fastPrefs();
let shown = null;
/* los minutos que quedan para los grupos: los de calentar y cambiar de ejercicio, fuera */
const usable = () => draft.m - 5;
/* la página, pintada otra vez cambiando solo lo distinto (core/morph): se quedan el punto de la página y el foco */
const repaint = () => {
  const p = $('#sh .sheet');
  if (!p)
    return;
  morph(p, fastForm());
  /* el título recién pintado vuelve a dar nombre a la ventana (su id lo pone core/ui, no la plantilla) */
  sheetDialog(p, 0);
};
const timeRow = () => html`
  <div class="fast-time">
    <button data-a="fastTime" data-v="-5" aria-label="5 minutos menos"${draft.m <= FAST_MIN ? ' disabled' : ''}>−</button>
    <b>${raw(draft.m)} min</b>
    <button data-a="fastTime" data-v="5" aria-label="5 minutos más"${draft.m >= FAST_MAX ? ' disabled' : ''}>+</button>
  </div>`;
/* un grupo para elegir: apagado si donde se entrena no hay con qué trabajarlo */
const groupChip = g => {
  const on = draft.g.some(x => x[0] == g);
  const ok = fastAvailable(g, draft);
  return html`
    <button class="chip${on ? ' on' : ''}" data-a="fastGroup" data-v="${g}" aria-pressed="${on ? 'true' : 'false'}"${ok ? '' : ' disabled'}>
      ${g}
    </button>`;
};
/* cuánto del tiempo va a un grupo: − y + de 5 en 5, su parte y sus minutos */
const shareRow = ([g, p], i) => html`
  <div class="fast-share">
    <span>${g}</span>
    <button data-a="fastShare" data-i="${i}" data-v="-5" aria-label="${say `Menos ${g}`}"${p <= SHARE_MIN ? ' disabled' : ''}>−</button>
    <b>${raw(p)} %</b>
    <button data-a="fastShare" data-i="${i}" data-v="5"
        aria-label="${say `Más ${g}`}"${p >= 100 - SHARE_MIN * (draft.g.length - 1) ? ' disabled' : ''}>+</button>
    <small>${raw(Math.round(usable() * p / 100))} min</small>
  </div>`;
const placeRows = () => html`
  <div class="choices">
    ${GUIDE_OPTIONS.lug.map(o => html`
      <button class="chip${draft.l == o[0] ? ' on' : ''}" data-a="fastPlace" data-k="l" data-v="${o[0]}">${raw(o[1])}</button>`)}
  </div>
  ${draft.l == 'home' ? html`
    <div class="choices mt-8">
      ${GUIDE_OPTIONS.mat.map(o => html`
        <button class="chip${draft.t == o[0] ? ' on' : ''}" data-a="fastPlace" data-k="t" data-v="${o[0]}">${raw(o[1])}</button>`)}
    </div>` : ''}`;
/* las preguntas: tiempo, músculos, reparto (con más de uno) y dónde; abajo, «Ver propuesta» */
const fastForm = () => {
  const off = FAST_GROUPS.filter(g => !fastAvailable(g, draft));
  return html`
    ${pgHead('Entreno rápido')}
    <p class="muted m-n6-0-10">Dime cuánto tiempo tienes y qué quieres trabajar, y te monto el entreno.</p>
    <h3 class="fast-q">Tiempo</h3>
    ${raw(timeRow())}
    <h3 class="fast-q">Músculos</h3>
    <div class="choices fast-form">${FAST_GROUPS.map(groupChip)}</div>
    ${off.length ? html`<p class="muted fs-12 m-6-2-0">${say `Solo con peso corporal no hay ejercicios de ${listAnd(off)}.`}</p>` : ''}
    ${draft.g.length > 1 ? html`<h3 class="fast-q">Reparto</h3>${draft.g.map(shareRow)}` : ''}
    <p class="muted fs-12 m-12-2-0">Incluye unos 5 minutos para calentar y cambiar de ejercicio.</p>
    <h3 class="fast-q">Dónde entrenas</h3>
    ${raw(placeRows())}
    <div class="h-96"></div>
    <button class="sticky-btn primary p-16 fs-16 r-16 fast-go" data-a="fastShow"${draft.g.length ? '' : ' disabled'}>Ver propuesta</button>`;
};
/* un ejercicio de la propuesta: su figura, su nombre, sus series con su técnica y su descanso (en una superserie, el de la
   ronda va en el último) */
const fastExercise = (d, i) => {
  const e = d.ex[i];
  const inBlock = e.b != null && !blockEnd(d, i);
  return html`
    <div class="exercise-row">
      <div class="thumb">${exPicture(e.n, 64)}</div>
      <div class="fx-1 minw-0">
        <b>${e.n}</b>
        <div class="muted fs-13">${planLine(e)}${inBlock ? '' : html` · ${say `Descanso ${fmtMinSec(e.r)}`}`}</div>
      </div>
    </div>`;
};
/* un bloque (serie A, B…), con su tipo si junta varios ejercicios, como en el Overview */
const fastBlock = (d, k, n) => html`
  <div class="row mt-14">
    <b class="muted">SERIE ${raw(String.fromCharCode(65 + n))}</b>
    ${k.x.length > 1 ? html`<b class="c-wnx">${blockKind(k.x.length)}</b>` : ''}
  </div>
  ${k.x.map(i => fastExercise(d, i))}`;
const placeText = () => draft.l == 'gym' ? 'Gimnasio' : say `Casa · ${GUIDE_OPTIONS.mat.find(x => x[0] == draft.t)[1]}`;
/* la propuesta: su portada con sus cifras, el reparto y dónde, sus bloques, «Otra propuesta» y «Empezar entreno» */
const fastProposal = () => {
  const d = shown.day;
  const mins = dayMinutes(d);
  return html`
    ${pgHead('Tu entreno rápido', 'openFast')}
    <div class="card hero od-hero" data-style="${coverStyle(d.n, d, false, shown.vr)}">${dayStats(d)}</div>
    <div class="od-meta"><span>${raw(draft.g.map(([g, p]) => html`${g} ${raw(p)} %`).join(' · '))}</span><span>${placeText()}</span></div>
    ${mins < draft.m - 2 ? html`<p class="muted fs-13">${say `Con estos grupos no da para más: unos ${mins} min.`}</p>` : ''}
    ${dayBlocks(d).map((k, n) => fastBlock(d, k, n))}
    <button class="w-full mt-16 p-14" data-a="fastAgain">Otra propuesta</button>
    <div class="h-84"></div>
    <button class="sticky-btn bg-tx c-bg bd-0 p-16 fs-16 r-16" data-a="fastStart">Empezar entreno</button>`;
};
/* la propuesta número `vr` de las respuestas: el día, con la portada de su grupo principal */
const propose = vr => {
  const main = draft.g.slice().sort((a, b) => b[1] - a[1])[0];
  const day = fastDay(Object.assign({}, draft, { lv: S.level, vr, known: new Set(Object.keys(S.exerciseHistory || {})) }));
  day.img = groupImage(main[0]) || 'funcional';
  delete day.skip;
  shown = { day, vr };
};
/* — manejadores de esta función (registros A / C / U) — */
A.openFast = () => {
  draft = fastPrefs();
  fullPage(fastForm());
};
A.fastTime = (i, b) => {
  draft.m = Math.min(FAST_MAX, Math.max(FAST_MIN, draft.m + +b.dataset.v));
  /* con menos tiempo caben menos grupos: los últimos elegidos se quitan */
  if (draft.g.length > maxGroups(draft.m)) {
    draft.g = evenSplit(draft.g.slice(0, maxGroups(draft.m)).map(x => x[0]));
    toast(say `Con ${draft.m} min, hasta ${maxGroups(draft.m)} grupos`);
  }
  repaint();
};
A.fastGroup = (i, b) => {
  const g = b.dataset.v;
  const on = draft.g.some(x => x[0] == g);
  if (!on && draft.g.length >= maxGroups(draft.m)) {
    toast(say `Con ${draft.m} min, hasta ${maxGroups(draft.m)} grupos`);
    return;
  }
  draft.g = evenSplit(on ? draft.g.filter(x => x[0] != g).map(x => x[0]) : draft.g.map(x => x[0]).concat([g]));
  repaint();
};
/* + quita 5 al otro grupo que más tiene (con empate, al último); − se los da al que menos (con empate, al primero) */
A.fastShare = (i, b) => {
  const k = +b.dataset.i;
  const v = +b.dataset.v;
  const g = draft.g;
  if (!g[k])
    return;
  const others = g.map((x, j) => j).filter(j => j != k);
  const j = v > 0
    ? others.filter(j => g[j][1] - FAST_STEP >= SHARE_MIN).sort((a, c) => g[c][1] - g[a][1] || c - a)[0]
    : others.slice().sort((a, c) => g[a][1] - g[c][1] || a - c)[0];
  if (j == null || g[k][1] + v < SHARE_MIN)
    return;
  g[k][1] += v;
  g[j][1] -= v;
  repaint();
};
A.fastPlace = (i, b) => {
  draft[b.dataset.k] = b.dataset.v;
  /* donde no hay con qué trabajar un grupo, ese grupo se quita */
  const ok = draft.g.filter(x => fastAvailable(x[0], draft));
  if (ok.length < draft.g.length)
    draft.g = evenSplit(ok.map(x => x[0]));
  repaint();
};
A.fastShow = () => {
  if (!draft.g.length)
    return;
  S.fastPrefs = JSON.parse(JSON.stringify(draft));
  saveState();
  propose(0);
  fullPage(fastProposal());
};
A.fastAgain = () => {
  if (!shown)
    return;
  propose(shown.vr + 1);
  fullPage(fastProposal());
};
/* empezar: el día de la propuesta sobre el del plan mientras dura el entreno (al guardarlo o descartarlo, vuelve el del plan) */
A.fastStart = () => {
  if (!shown || W)
    return;
  /* (si quedara puesto otro día sobre el del plan, primero vuelve el del plan: es el que se guarda para después) */
  restorePlanBackup();
  if (!S.plan[S.selectedDay])
    return;
  S.planBackup = { sel: S.selectedDay, day: S.plan[S.selectedDay] };
  S.plan[S.selectedDay] = JSON.parse(JSON.stringify(shown.day));
  saveState();
  sheet();
  A.startWorkout();
};
