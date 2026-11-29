/* ═══ workout/deload ═══
   Semana de descarga (F-18 a F-20): una semana con el 65 % del peso y 2 repeticiones menos, con las mismas series y sin
   técnicas de intensidad (workout/progression y workout/technique la aplican al empezar cada entreno).
   - Cuándo: en los programas predefinidos, según el nivel (cada 6 semanas en principiante, 5 en intermedio y 4 en avanzado);
     en los programas propios, lo que elija el usuario (campo dl del programa: cada 4, 5, 6 u otras N semanas, o 0, nunca).
   - En Workout se avisa en naranja: la semana lleva «· descarga», una tarjeta con «Omitir» y, la primera vez que se abre la
     semana, una hoja con lo que cambia. Omitirla (en cualquier momento) la salta hasta la siguiente del ciclo.
   S.deloadWeeks: semanas activadas (1) u omitidas (0) a mano · S.deloadDeclined: semanas en que se dijo «Ahora no» a la sugerencia por esfuerzo ·
   S.deloadSheetWeek: última semana de descarga cuya hoja de inicio ya salió.
   Define: DELOAD_DEFAULT, deloadEvery, isDeloadWeek, nextDeload, lastWeek, deloadWeekSync, deloadSuggested, sheetTimer, deloadSheet, deloadCard, deloadStrip, deloadChips  · acciones/registros: 7
*/
import { say } from '../core/i18n.js';
import { $ } from '../core/util.js';
import { toast } from '../core/toast.js';
import { A } from '../core/registry.js';
import { S, saveState, W } from '../core/state.js';
import { icon } from '../core/icons.js';
import { dialog, sheet } from '../core/ui.js';
import { R } from '../core/render.js';
import { html, raw } from '../core/html.js';
import { currentCustomProgram } from '../programs/levels.js';
/** Cada cuántas semanas toca la descarga si el programa no dice otra cosa, según el nivel.
    @type {Record<string, number>} */
const DELOAD_DEFAULT = { ini: 6, int: 5, ava: 4 };
/** Semanas entre descargas del plan actual (0: nunca). */
const deloadEvery = () => {
  const p = currentCustomProgram();
  return p && p.dl != null ? +p.dl || 0 : DELOAD_DEFAULT[S.level || 'int'] || 5;
};
/** @param {number} wk */
export const isDeloadWeek = wk => {
  if (S.deloadWeeks && S.deloadWeeks[wk] != null)
    return !!S.deloadWeeks[wk];
  const n = deloadEvery();
  return n > 1 && wk > 1 && wk % n == 0;
};
/** Siguiente semana de descarga después de `wk` (0 si el programa no tiene). @param {number} wk */
const nextDeload = wk => {
  const n = deloadEvery();
  if (!(n > 1))
    return 0;
  for (let w = (Math.floor(wk / n) + 1) * n; w < wk + 10 * n; w += n)
    if (isDeloadWeek(w))
      return w;
  return 0;
};
/** Semana del último render: si baja (otro programa, semana reiniciada), se olvida lo elegido a mano en cada semana. */
let lastWeek = 0;
export const deloadWeekSync = () => {
  if (S.week < lastWeek) {
    S.deloadWeeks = {};
    S.deloadDeclined = {};
    S.deloadSheetWeek = 0;
  }
  lastWeek = S.week;
};
const deloadSuggested = () => {
  const l = S.logs.filter(x => !x.k).slice(-2);
  return l.length == 2 && l.every(x => +(x.q || 0) >= 9);
};
let sheetTimer = 0;
/** Hoja de inicio de la semana de descarga: qué cambia y la opción de omitirla. */
const deloadSheet = () => {
  const n = deloadEvery();
  const sch = !(S.deloadWeeks && S.deloadWeeks[S.week] === 1) && n > 1 && S.week % n == 0;
  return html`
    <div class="deload-intro">
      <div class="deload-icon deload-icon-big">${icon('dlw', 30)}</div>
      <h3>Empieza tu semana de descarga</h3>
      <p class="muted">
        ${raw(sch ? say `Es la semana ${n} de tu ciclo. ` : '')}Esta semana entrenas más suave para recuperarte y seguir progresando.
      </p>
      <div class="deload-tags"><span>Peso al 65 %</span><span>2 repeticiones menos</span><span>Mismas series</span></div>
      <button class="deload-primary" data-a="deloadSeen">Entendido</button>
      <button class="deload-skip" data-a="deloadSkipAsk">Omitir esta descarga</button>
    </div>`;
};
/** Tarjeta naranja de Workout: en la semana de descarga, compacta y con «Omitir»; si no, la sugerencia por esfuerzo alto. */
export const deloadCard = () => {
  if (isDeloadWeek(S.week)) {
    /* la primera vez que se abre la semana, la hoja de inicio (una vez pintada la pestaña) */
    if (!W && S.deloadSheetWeek != S.week && !sheetTimer)
      sheetTimer = setTimeout(() => {
        sheetTimer = 0;
        /* sin entreno en curso, en Workout y sin otra hoja ni diálogo abiertos */
        if (!W && S.tab == 0 && isDeloadWeek(S.week) && S.deloadSheetWeek != S.week && !$('#sh .sheet') && !$('#dg .dialog-backdrop')) {
          S.deloadSheetWeek = S.week;
          saveState();
          sheet(deloadSheet());
        }
      }, 400);
    return html`
      <div class="deload-box deload-box-slim">
        <button class="deload-btn" data-a="deloadInfo" aria-label="Semana de descarga: qué cambia">
          <span class="deload-icon">${icon('dlw', 18)}</span>
          <b>Semana de descarga</b>
        </button>
        <button class="deload-skip deload-skip-slim" data-a="deloadSkipAsk">Omitir</button>
      </div>`;
  }
  if (S.week > 1 && deloadSuggested() && !(S.deloadDeclined && S.deloadDeclined[S.week]))
    return html`
      <div class="card deload-advice">
        <b>Esfuerzo muy alto</b>
        <div class="muted fs-13 mt-4">
          Tus dos últimos entrenos han salido con RPE 9 o más. Una semana de descarga ayuda a recuperar y a seguir progresando.
        </div>
        <div class="grid-2 mt-10">
          <button data-a="deloadNotNow">Ahora no</button>
          <button class="primary" data-a="deloadOn">Activar descarga</button>
        </div>
      </div>`;
  return '';
};
/** Franja del entreno en la semana de descarga. */
export const deloadStrip = () => html`
  <div class="dlstrip">${icon('dlw', 16)}<span>Semana de descarga · peso al 65 % · 2 repeticiones menos</span></div>`;
/** Elección de la semana de descarga de un programa propio (F-20). `v`: semanas entre descargas (0 nunca; sin valor, según
    el nivel); `k`: a quién se aplica ('d' el programa que se está creando, 'p' el que se está viendo: programs/create).
    @param {any} v @param {string} k */
export const deloadChips = (v, k) => {
  const ot = v != null && v > 0 && ![4, 5, 6].includes(+v);
  const ch = (/** @type {any} */ x, /** @type {string} */ l) => html`
    <button class="chip${(x == 'o' ? ot : v != null && +v == +x && !ot) ? ' on' : ''}" data-a="deloadEveryChoose" data-k="${k}"
        data-v="${x}">${l}</button>`;
  return html`
    <div class="section-label">Semana de descarga</div>
    <div class="choices">${raw(ch(4, 'Cada 4 semanas') + ch(5, 'Cada 5') + ch(6, 'Cada 6') + ch('o', 'Otra') + ch(0, 'Nunca'))}</div>
    ${ot ? html`
      <div class="deload-every">
        <span>Cada</span>
        <input type="number" inputmode="numeric" min="2" max="16" data-c="deloadEveryWeeks" data-k="${k}" value="${raw(v)}"
            aria-label="Semanas entre descargas">
        <span>semanas</span>
      </div>` : ''}
    <p class="muted deload-hint">
      Esa semana bajan el peso y las repeticiones, con las mismas series. Si no eliges nada: cada 6 semanas en principiante, 5 en intermedio y 4 en avanzado.
    </p>`;
};
/* — manejadores de esta función (registros A / C / U) — */
A.deloadOn = () => {
  S.deloadWeeks = S.deloadWeeks || {};
  S.deloadWeeks[S.week] = 1;
  saveState();
  R();
};
A.deloadNotNow = () => {
  S.deloadDeclined = S.deloadDeclined || {};
  S.deloadDeclined[S.week] = 1;
  saveState();
  R();
};
A.deloadOnFromSheet = () => {
  A.deloadOn();
  sheet();
  toast('Semana de descarga activada');
};
A.deloadInfo = () => sheet(deloadSheet());
A.deloadSeen = () => {
  S.deloadSheetWeek = S.week;
  saveState();
  sheet();
};
/* omitir la descarga (F-19): esta semana, normal; la siguiente llega cuando vuelva a tocar */
A.deloadSkipAsk = () => {
  const n = nextDeload(S.week);
  dialog('¿Omitir la semana de descarga?', say `Esta semana entrenarás con tu peso y tus repeticiones normales.${n ? say ` La próxima descarga llegará en la semana ${n}.` : ''}`, [['Cancelar', 'doNothing', ''], ['Omitir', 'deloadSkip', 'primary deload-primary']]);
};
A.deloadSkip = () => {
  S.deloadWeeks = S.deloadWeeks || {};
  S.deloadWeeks[S.week] = 0;
  S.deloadSheetWeek = S.week;
  saveState();
  sheet();
  R();
  const n = nextDeload(S.week);
  toast(say `Descarga omitida${n ? say ` · la próxima, en la semana ${n}` : ''}`);
};
