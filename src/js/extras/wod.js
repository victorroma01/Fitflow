/* ═══ extras/wod ═══
   Temporizadores de WOD (AMRAP, EMOM, Tabata, For time). La cuenta va en el centro de un reloj circular que se vacía con los
   segundos que quedan del tramo, o se llena con los que pasan en el For time (F-22); la cuenta atrás de inicio se puede saltar
   (F-23). Además (F-24): color por fase, lo que viene después y el tiempo total, aviso del último minuto del AMRAP, el anillo
   animado en cada fotograma y la cuenta al día al volver a la app.
   Define: WOD_MODES, WOD_DEFAULTS, WOD_PRE, WOD_EI, WOD_STEP, wodConfig, wodTotal, wodSecs, wodInterval, wodCan, wodDial, wodField, wodStepBtn, wodMini, wodLine, wodBody, wodSetup, wodRepaint, wodSet, wodState, wodName, wodSkeleton, wodNext, wodFill, RING, wodRing, wodFrame, wodTick, wodStart, wodClose, wodEnd  · acciones/registros: 16
*/
import { say, tr } from '../core/i18n.js';
import { $, clampInt, dayKey, fmtClock } from '../core/util.js';
import { toast } from '../core/toast.js';
import { A, C } from '../core/registry.js';
import { S, saveState, setWodRun, wodRun } from '../core/state.js';
import { icon } from '../core/icons.js';
import { confirmDialog, fullPage, pgHead, sheet, sheetDialog } from '../core/ui.js';
import { morph } from '../core/morph.js';
import { R } from '../core/render.js';
import { keepAwake } from '../workout/wake.js';
import { beep, buzz } from '../profile/feedback.js';
import { checkAchievements } from './achievements.js';
import { html, raw } from '../core/html.js';
const WOD_MODES = [['amrap', 'AMRAP'], ['emom', 'EMOM'], ['tabata', 'Tabata'], ['ft', 'For time']];
const WOD_DEFAULTS = { m: 'amrap', a: 12, en: 10, ei: 60, tw: 20, tr: 10, tn: 8, ct: 0, pre: 10 };
/* la cuenta atrás de inicio que se elige, y los intervalos del EMOM, de uno en uno con − y + (con su nombre) */
const WOD_PRE = [0, 5, 10, 15, 30];
const WOD_EI = [[30, '30 s'], [45, '45 s'], [60, '1 min'], [90, '1:30'], [120, '2 min'], [180, '3 min']];
/* lo que se cambia con − y + (o escribiéndolo): su mínimo, su máximo (los de wodConfig) y su paso */
const WOD_STEP = { a: [1, 180, 1], en: [1, 120, 1], tw: [5, 600, 5], tr: [0, 600, 5], tn: [1, 99, 1], ct: [0, 180, 1] };
const wodConfig = () => {
  const c = Object.assign({}, WOD_DEFAULTS, S.wodConfig && typeof S.wodConfig == 'object' ? S.wodConfig : {});
  return { m: WOD_MODES.some(x => x[0] == c.m) ? c.m : 'amrap', a: clampInt(c.a, 1, 180, 12), en: clampInt(c.en, 1, 120, 10), ei: clampInt(c.ei, 10, 600, 60), tw: clampInt(c.tw, 5, 600, 20), tr: clampInt(c.tr, 0, 600, 10), tn: clampInt(c.tn, 1, 99, 8), ct: clampInt(c.ct, 0, 180, 0), pre: clampInt(c.pre, 0, 30, 10) };
};
const wodTotal = c => c.m == 'amrap' ? c.a * 60 : c.m == 'emom' ? c.en * c.ei : c.m == 'tabata' ? (c.tw + c.tr) * c.tn - c.tr : c.ct * 60;
/* unos segundos como se leen: «20 s», «1:30» */
const wodSecs = s => s < 60 ? s + ' s' : fmtClock(s);
/* el intervalo del EMOM como se lee: el de la lista («1 min») o, si se guardó otro, en segundos */
const wodInterval = ei => (WOD_EI.find(x => x[0] == ei) || [ei, wodSecs(ei)])[1];
/* ¿se puede dar un paso más (d = 1) o uno menos (d = -1)? */
const wodCan = (c, k, d) => k == 'ei' ? WOD_EI.some(x => d > 0 ? x[0] > c.ei : x[0] < c.ei) : d > 0 ? c[k] < WOD_STEP[k][1] : c[k] > WOD_STEP[k][0];
/** La esfera (AMRAP, EMOM y For time): el anillo y, dentro, el modo, lo que dura y su línea. El anillo va lleno en el AMRAP,
    partido en las rondas en el EMOM (con más de 60, entero) y vacío en el For time, con un punto donde empieza a llenarse.
    @param {any} c @param {string} time @param {string} line */
const wodDial = (c, time, line) => {
  const n = c.m == 'emom' && c.en <= 60 ? c.en : 1;
  const gap = Math.min(4, RING / n * .3);
  const ring = c.m == 'ft'
    ? html`<circle cx="114" cy="60" r="5" class="wod-dial-dot"/>`
    : n > 1
      ? html`<circle cx="60" cy="60" r="54" class="wod-dial-arc" stroke-dasharray="${(RING / n - gap).toFixed(2)} ${gap.toFixed(2)}"/>`
      : html`<circle cx="60" cy="60" r="54" class="wod-dial-arc"/>`;
  return html`
    <div class="wod-dial">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="wod-dial-track"/>${ring}</svg>
      <div class="wod-dial-in">
        <small>${WOD_MODES.find(x => x[0] == c.m)[1]}</small>
        <b class="${time.length > 5 ? 'wod-long' : ''}">${raw(time)}</b>
        ${raw(line)}
      </div>
    </div>`;
};
/** Un dato que se escribe: su número y su unidad detrás. En el For time, sin límite (0), el campo vacío lo dice.
    @param {any} c @param {string} k @param {string} name @param {string} unit */
const wodField = (c, k, name, unit) => {
  const none = k == 'ct' && !c[k];
  return html`
    <label class="wod-num${none ? ' wod-free' : unit ? '' : ' wod-bare'}">
      <input type="number" inputmode="numeric" min="${WOD_STEP[k][0]}" max="${WOD_STEP[k][1]}" value="${none ? '' : c[k]}" data-c="wodValue"
          data-k="${k}" aria-label="${name}"${none ? html` placeholder="Sin límite"` : ''}>
      ${none || !unit ? '' : html`<span>${unit}</span>`}
    </label>`;
};
/** Los botones − y + de un dato, apagados en su mínimo y en su máximo.
    @param {any} c @param {string} k @param {number} d @param {string} name */
const wodStepBtn = (c, k, d, name) => html`
  <button data-a="wodStep" data-k="${k}" data-v="${d}" aria-label="${name}"${wodCan(c, k, d) ? '' : ' disabled'}>
    ${d > 0 ? '+' : '−'}
  </button>`;
/** Un dato pequeño (los del EMOM y el Tabata): su nombre, su valor y, debajo, − y +.
    @param {string} name @param {string} value @param {string} less @param {string} more */
const wodMini = (name, value, less, more) => html`
  <div class="wod-mini"><small>${name}</small>${raw(value)}<div>${raw(less)}${raw(more)}</div></div>`;
/** La línea del Tabata: cada trabajo y cada descanso, a lo largo que duran; con muchas rondas, más juntos.
    @param {any} c */
const wodLine = c => {
  const parts = [];
  for (let i = 0; i < c.tn; i++) {
    parts.push(html`<i class="wod-w" data-style="flex:${c.tw}"></i>`);
    if (c.tr && i < c.tn - 1)
      parts.push(html`<i class="wod-r" data-style="flex:${c.tr}"></i>`);
  }
  const gap = parts.length <= 24 ? 3 : parts.length <= 60 ? 1 : 0;
  return html`<div class="wod-line${gap < 3 ? ' wod-dense' : ''}" data-style="gap:${gap}px" aria-hidden="true">${parts}</div>`;
};
/* lo de cada modo: la esfera o el mapa y lo que se cambia */
const wodBody = c => {
  if (c.m == 'amrap')
    return html`
      ${wodDial(c, fmtClock(c.a * 60), html`<span>Tantas rondas como puedas</span>`)}
      <h3 class="wod-q">Duración</h3>
      <div class="wod-step">
        ${wodStepBtn(c, 'a', -1, html`Un minuto menos`)}
        ${wodField(c, 'a', html`Duración en minutos`, 'min')}
        ${wodStepBtn(c, 'a', 1, html`Un minuto más`)}
      </div>`;
  if (c.m == 'emom')
    return html`
      ${wodDial(c, fmtClock(c.en * c.ei), c.en == 1 ? html`<span>1 ronda de ${wodInterval(c.ei)}</span>` : html`<span>${c.en} rondas de ${wodInterval(c.ei)}</span>`)}
      <div class="wod-minis">
        ${wodMini(html`Intervalo`, html`<b>${wodInterval(c.ei)}</b>`, wodStepBtn(c, 'ei', -1, html`Intervalo más corto`), wodStepBtn(c, 'ei', 1, html`Intervalo más largo`))}
        ${wodMini(html`Rondas`, wodField(c, 'en', html`Rondas`, ''), wodStepBtn(c, 'en', -1, html`Una ronda menos`), wodStepBtn(c, 'en', 1, html`Una ronda más`))}
      </div>
      <p class="muted fs-12 m-12-2-0">Cada intervalo empieza un trabajo nuevo; lo que sobra es descanso.</p>`;
  if (c.m == 'tabata')
    return html`
      <div class="card wod-map">
        <div class="wod-sum">
          <b>${fmtClock(wodTotal(c))}</b>
          ${c.tn == 1 ? html`<small>en total · 1 ronda</small>` : html`<small>en total · ${c.tn} rondas</small>`}
        </div>
        <p class="muted fs-13 m-0">Intervalos cortos de trabajo y descanso.</p>
        ${wodLine(c)}
        <div class="wod-legend">
          <span><i class="wod-w"></i>Trabajo ${wodSecs(c.tw)}</span>
          ${c.tr ? html`<span><i class="wod-r"></i>Descanso ${wodSecs(c.tr)}</span>` : html`<span>Sin descanso</span>`}
        </div>
      </div>
      <div class="wod-minis cols-3">
        ${wodMini(html`Trabajo`, wodField(c, 'tw', html`Trabajo en segundos`, 's'), wodStepBtn(c, 'tw', -1, html`5 segundos menos de trabajo`), wodStepBtn(c, 'tw', 1, html`5 segundos más de trabajo`))}
        ${wodMini(html`Descanso`, wodField(c, 'tr', html`Descanso en segundos`, 's'), wodStepBtn(c, 'tr', -1, html`5 segundos menos de descanso`), wodStepBtn(c, 'tr', 1, html`5 segundos más de descanso`))}
        ${wodMini(html`Rondas`, wodField(c, 'tn', html`Rondas`, ''), wodStepBtn(c, 'tn', -1, html`Una ronda menos`), wodStepBtn(c, 'tn', 1, html`Una ronda más`))}
      </div>`;
  return html`
    ${wodDial(c, '0:00', c.ct ? html`<span>Tope: ${c.ct} min</span>` : html`<span>Sin límite</span>`)}
    <h3 class="wod-q">Tiempo límite</h3>
    <div class="wod-step">
      ${wodStepBtn(c, 'ct', -1, html`Un minuto menos`)}
      ${wodField(c, 'ct', html`Tiempo límite en minutos`, 'min')}
      ${wodStepBtn(c, 'ct', 1, html`Un minuto más`)}
    </div>
    <p class="muted fs-12 m-6-2-0">Con el − hasta el final, sin límite.</p>`;
};
/* la página de antes de empezar: el modo, lo suyo, la cuenta atrás y «Empezar» */
const wodSetup = () => {
  const c = wodConfig();
  return html`
    ${pgHead('Temporizador WOD')}
    <div class="segmented cols-4">
      ${WOD_MODES.map(x => html`<button class="${c.m == x[0] ? 'on' : ''}" data-a="wodMode" data-v="${x[0]}">${raw(x[1])}</button>`)}
    </div>
    ${wodBody(c)}
    <h3 class="wod-q">Cuenta atrás</h3>
    <div class="choices">
      ${WOD_PRE.map(p => html`
        <button class="chip${c.pre == p ? ' on' : ''}" data-a="wodPre" data-v="${p}" aria-pressed="${c.pre == p ? 'true' : 'false'}">
          ${p ? html`${p} s` : html`Sin`}
        </button>`)}
    </div>
    <p class="wod-note">
      ${icon('sound', 16)}
      <span>
        Avisa en los 3 últimos segundos de cada tramo. La pantalla se queda encendida; si bloqueas el móvil, el tiempo sigue, pero solo suena con la app abierta.
      </span>
    </p>
    <div class="h-90"></div>
    <div class="sticky-btn"><button class="primary w-full p-14" data-a="wodGo">Empezar</button></div>`;
};
/* pinta la página otra vez cambiando solo lo distinto (core/morph): se quedan el foco y el punto de la página */
const wodRepaint = () => {
  const p = $('#sh .sheet');
  if (!p)
    return;
  morph(p, wodSetup());
  /* el título recién pintado vuelve a dar nombre a la ventana (su id lo pone core/ui, no la plantilla) */
  sheetDialog(p, 0);
};
/* lo cambiado, guardado y pintado */
const wodSet = c => {
  S.wodConfig = c;
  saveState();
  wodRepaint();
};
A.openWod = () => fullPage(wodSetup());
A.wodMode = (i, b) => wodSet(Object.assign(wodConfig(), { m: b.dataset.v }));
/* − y +: al paso de cada dato (de 22 s escritos, +5 da 25) y, en el intervalo del EMOM, al de antes o al de después */
A.wodStep = (i, b) => {
  const k = b.dataset.k;
  const d = +b.dataset.v;
  const c = wodConfig();
  if (k == 'ei') {
    const next = d > 0 ? WOD_EI.find(x => x[0] > c.ei) : WOD_EI.slice().reverse().find(x => x[0] < c.ei);
    if (!next)
      return;
    c.ei = next[0];
  }
  else {
    const st = WOD_STEP[k];
    if (!st)
      return;
    const v = d > 0 ? Math.floor(c[k] / st[2]) * st[2] + st[2] : Math.ceil(c[k] / st[2]) * st[2] - st[2];
    c[k] = Math.min(st[1], Math.max(st[0], v));
  }
  wodSet(c);
};
A.wodPre = (i, b) => wodSet(Object.assign(wodConfig(), { pre: +b.dataset.v }));
/* lo escrito: dentro de sus límites; en blanco, como estaba (salvo el tiempo límite, que en blanco es sin límite) */
C.wodValue = e => {
  const k = e.dataset.k;
  const st = WOD_STEP[k];
  if (!st)
    return;
  const c = wodConfig();
  if (e.value !== '' || k == 'ct')
    c[k] = Math.min(st[1], Math.max(st[0], Math.round(+e.value) || 0));
  wodSet(c);
};
function wodState() {
  const c = wodRun.c;
  const e = ((wodRun.pa || Date.now()) - wodRun.t0 - wodRun.pt) / 1000;
  if (e < c.pre)
    return { ph: 'pre', rem: Math.ceil(c.pre - e), id: 'p', len: c.pre, el: e };
  const t = e - c.pre;
  if (c.m == 'amrap') {
    const T = c.a * 60;
    if (t >= T)
      return { fin: 1, t: T };
    return { ph: 'work', rem: Math.ceil(T - t), id: 'a', len: T, el: t };
  }
  if (c.m == 'ft') {
    const T = c.ct * 60;
    if (T && t >= T)
      return { fin: 1, t: T, cap: 1 };
    return { ph: 'work', up: Math.floor(t), id: 'f', len: T, el: t };
  }
  if (c.m == 'emom') {
    const T = c.en * c.ei;
    if (t >= T)
      return { fin: 1, t: T, rd: c.en };
    const i = Math.floor(t / c.ei);
    const w = t - i * c.ei;
    return { ph: 'work', rem: Math.ceil(c.ei - w), id: 'r' + i, len: c.ei, el: w, rd: i + 1, tot: c.en, t };
  }
  const cy = c.tw + c.tr;
  const T = cy * c.tn - c.tr;
  if (t >= T)
    return { fin: 1, t: T, rd: c.tn };
  const i = Math.floor(t / cy);
  const w = t - i * cy;
  if (w < c.tw)
    return { ph: 'work', rem: Math.ceil(c.tw - w), id: 'w' + i, len: c.tw, el: w, rd: i + 1, tot: c.tn, t };
  return { ph: 'rest', rem: Math.ceil(cy - w), id: 'x' + i, len: c.tr, el: w - c.tw, rd: i + 1, tot: c.tn, t };
}
const wodName = c => c.m == 'amrap' ? 'AMRAP ' + c.a + ' min' : c.m == 'emom' ? 'EMOM ' + (c.ei == 60 ? c.en + ' min' : c.en + ' × ' + c.ei + ' s') : c.m == 'tabata' ? 'Tabata ' + c.tw + '/' + c.tr + ' · ' + c.tn + ' rondas' : 'For time' + (c.ct ? ' · tope ' + c.ct + ' min' : '');
function wodSkeleton() {
  const o = document.getElementById('f2w');
  if (!o || !wodRun)
    return;
  const c = wodRun.c;
  const m = c.m;
  o.dataset.ph = wodRun.done ? 'done' : wodRun.ph || 'pre';
  o.classList.toggle('paused', !!wodRun.pa);
  let h = html`
    <div class="wod-head">
      <button data-a="wodExit" aria-label="Cerrar" class="wod-close">${icon('x', 22)}</button>
      <b id="f2wt">${wodName(c)}</b>
      <span></span>
    </div>`;
  if (wodRun.done) {
    const f = wodRun.fin;
    h += html`<div class="wod-done"><small>Terminado</small>`;
    if (m == 'amrap')
      h += html`
        <b class="wod-result" id="f2rs">${raw(wodRun.r)}${wodRun.r == 1 ? ' ronda' : ' rondas'}</b>
        <div class="grid-2 w-full mt-6">
          <div><label for="f2r">Rondas</label><input id="f2r" type="number" inputmode="numeric" min="0" max="999" value="${wodRun.r}"></div>
          <div>
            <label for="f2e">Repeticiones extra</label>
            <input id="f2e" type="number" inputmode="numeric" min="0" max="999" value="0">
          </div>
        </div>`;
    else if (m == 'ft')
      h += html`
        <b class="wod-result">${raw(fmtClock(Math.round(f.t)))}</b>
        <small>${raw(f.cap ? 'Tiempo límite alcanzado' : wodRun.r ? wodRun.r + (wodRun.r == 1 ? ' vuelta' : ' vueltas') : '')}</small>`;
    else
      h += html`
        <b class="wod-result">${raw(f.rd || '')}${f.rd ? (f.rd == 1 ? ' ronda' : ' rondas') : ''}</b>
        <small>${f.early ? 'Terminado antes de tiempo' : 'Completado'} · ${raw(fmtClock(Math.round(f.t)))}</small>`;
    h += html`
      <input id="f2n" aria-label="Nota" maxlength="80" placeholder="Nota (opcional): nombre del WOD, movimientos…" class="mt-12">
      <div class="grid-2 w-full mt-12">
        <button data-a="wodDiscard">Descartar</button>
        <button class="primary" data-a="wodSave">Guardar</button>
      </div>
      </div>`;
  }
  else {
    h += '<div class="wod-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="wod-ring-track" cx="60" cy="60" r="54"/><circle class="wod-ring-progress" id="f2rp" cx="60" cy="60" r="54"/></svg><div class="wod-ring-center"><div class="wod-phase" id="f2p" aria-live="polite"></div><div class="wod-time" id="f2t">0:00</div><div class="wod-status" id="f2s"></div></div></div><div class="wod-next" id="f2nx"></div><div class="wod-spacer"></div>';
    if (wodRun.ph == 'pre' && !wodRun.pa)
      h += html`<div class="ta-c"><button class="wod-skip" data-a="wodSkipCountdown" id="f2sk">Saltar la cuenta atrás</button></div>`;
    if (m == 'amrap')
      h += html`
        <button class="wod-count-btn" data-a="wodRound" aria-label="Sumar una ronda">
          <small>Rondas</small>
          <b id="f2rn">${raw(wodRun.r)}</b>
          <small>Toca para sumar una</small>
        </button>
        <div class="ta-c"><button data-a="wodRoundUndo" class="wod-undo">Restar una ronda</button></div>`;
    else if (m == 'ft')
      h += html`
        <button class="wod-count-btn" data-a="wodRound" aria-label="Marcar vuelta">
          <small>Vueltas</small>
          <b id="f2rn">${raw(wodRun.r)}</b>
          <small id="f2lp">
            ${raw(wodRun.laps.length ? say `Última: ${fmtClock(wodRun.laps[wodRun.laps.length - 1] - (wodRun.laps[wodRun.laps.length - 2] || 0))}` : 'Toca para marcar una vuelta')}
          </small>
        </button>`;
    h += html`
      <div class="grid-2 wod-controls">
        <button data-a="wodPause" id="f2pb">${wodRun.pa ? 'Seguir' : 'Pausa'}</button>
        <button data-a="wodFinish">Terminar</button>
      </div>`;
  }
  o.innerHTML = h;
}
/** Qué viene después del tramo actual y cuánto lleva el WOD, debajo del reloj. */
const wodNext = s => {
  const c = wodRun.c;
  const T = wodTotal(c);
  const tot = s.t != null && T ? say `Total ${fmtClock(Math.floor(s.t))} de ${fmtClock(T)}` : '';
  if (s.ph == 'pre')
    return say `Después: ${c.m == 'tabata' ? say `trabajo ${fmtClock(c.tw)}` : c.m == 'emom' ? say `ronda 1 de ${c.en}` : c.m == 'amrap' ? say `AMRAP ${c.a} min` : 'cronómetro'}`;
  if (c.m == 'tabata')
    return (s.ph == 'work' ? (s.rd < s.tot && c.tr ? say `Después: descanso ${fmtClock(c.tr)}` : s.rd < s.tot ? say `Después: ronda ${s.rd + 1}` : tr('Última ronda')) : say `Después: trabajo ${fmtClock(c.tw)}`) + ' · ' + tot;
  if (c.m == 'emom')
    return (s.rd < s.tot ? say `Después: ronda ${s.rd + 1}` : tr('Última ronda')) + ' · ' + tot;
  return '';
};
/** Fracción del reloj que se ve llena: en una cuenta atrás, lo que queda del tramo; en el For time, lo que va del límite o
    del minuto en curso. */
const wodFill = s => {
  if (s.up != null)
    return s.len ? Math.min(1, s.el / s.len) : (s.el % 60) / 60;
  return s.len ? Math.max(0, Math.min(1, 1 - s.el / s.len)) : 0;
};
/* longitud del anillo (radio 54), la de su stroke-dasharray en la CSS: sin pathLength, que Safari no aplica a un círculo */
const RING = 2 * Math.PI * 54;
/** Pinta el anillo con el tiempo exacto de este momento (se llama en cada fotograma mientras corre). */
const wodRing = () => {
  const r = document.getElementById('f2rp');
  if (!r || !wodRun || wodRun.done)
    return;
  const s = wodState();
  if (!s.fin)
    r.style.strokeDashoffset = (RING * (1 - wodFill(s))).toFixed(2);
};
function wodFrame() {
  if (!wodRun || wodRun.done)
    return;
  if (!wodRun.pa)
    wodRing();
  /** @type {any} */ (wodFrame).id = requestAnimationFrame(wodFrame);
}
function wodTick() {
  if (!wodRun || wodRun.done)
    return;
  const s = wodState();
  if (s.fin) {
    wodEnd(s, 0);
    return;
  }
  const o = document.getElementById('f2w');
  if (!o)
    return;
  if (o.dataset.ph !== s.ph)
    o.dataset.ph = s.ph;
  wodRun.ph = s.ph;
  const set = (id, v) => {
    const e = document.getElementById(id);
    if (e && e.textContent !== v)
      e.textContent = v;
  };
  const c = wodRun.c;
  set('f2t', s.up != null ? fmtClock(s.up) : fmtClock(s.rem));
  set('f2p', tr(wodRun.pa ? 'En pausa' : s.ph == 'pre' ? 'Prepárate' : s.ph == 'rest' ? 'Descanso' : c.m == 'ft' ? 'Cronómetro' : 'Trabajo'));
  set('f2s', s.rd ? say `Ronda ${s.rd} de ${s.tot}` : s.ph == 'pre' ? say `Empieza en ${s.rem} s` : c.m == 'ft' && c.ct ? say `Límite ${fmtClock(c.ct * 60)}` : c.m == 'amrap' && s.rem <= 60 && s.len > 120 ? tr('Último minuto') : '');
  set('f2nx', wodNext(s));
  /* el botón de saltar la cuenta atrás solo existe mientras dura */
  const sk = document.getElementById('f2sk');
  if (sk && s.ph != 'pre')
    sk.remove();
  wodRing();
  if (!wodRun.pa) {
    if (wodRun.sg !== s.id) {
      if (wodRun.sg !== '') {
        beep(1);
        buzz([120]);
      }
      wodRun.sg = s.id;
    }
    if (s.rem != null && s.rem <= 3 && s.rem >= 1) {
      const k = s.id + ':' + s.rem;
      if (wodRun.bk !== k) {
        wodRun.bk = k;
        beep(0);
      }
    }
  }
}
function wodStart() {
  const c = wodConfig();
  S.wodConfig = c;
  saveState();
  setWodRun({ c, t0: Date.now(), pt: 0, pa: 0, r: 0, laps: [], sg: '', bk: '', done: 0, ph: 'pre', fin: null });
  sheet();
  let o = document.getElementById('f2w');
  if (!o) {
    o = document.createElement('div');
    o.id = 'f2w';
    /* tapa toda la app: para los lectores de pantalla, una ventana con el nombre del WOD, y con el foco (I-06) */
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-labelledby', 'f2wt');
    o.tabIndex = -1;
    document.body.appendChild(o);
  }
  wodSkeleton();
  o.focus({ preventScroll: true });
  clearInterval(/** @type {any} */ (wodTick).iv);
  /** @type {any} */ (wodTick).iv = setInterval(wodTick, 200);
  wodTick();
  /* un solo bucle de fotogramas aunque se empiece otro WOD sin que haya acabado el anterior */
  cancelAnimationFrame(/** @type {any} */ (wodFrame).id);
  /** @type {any} */ (wodFrame).id = requestAnimationFrame(wodFrame);
  beep(1);
  buzz([60]);
  keepAwake();
}
/* al volver a la app (tras bloquear el móvil, por ejemplo), la cuenta se pone al día enseguida */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && wodRun && !wodRun.done)
    wodTick();
});
function wodClose() {
  clearInterval(/** @type {any} */ (wodTick).iv);
  setWodRun(null);
  const o = document.getElementById('f2w');
  if (o)
    o.remove();
  keepAwake();
}
function wodEnd(s, early) {
  if (!wodRun || wodRun.done)
    return;
  clearInterval(/** @type {any} */ (wodTick).iv);
  const c = wodRun.c;
  let t = s.t;
  if (early) {
    const e = ((wodRun.pa || Date.now()) - wodRun.t0 - wodRun.pt) / 1000 - c.pre;
    t = Math.max(0, Math.min(e, wodTotal(c) || e));
  }
  wodRun.done = 1;
  wodRun.fin = { t, cap: !!s.cap, rd: s.rd || 0, early: !!early };
  if (early && s.rd && c.m != 'amrap' && c.m != 'ft')
    wodRun.fin.rd = Math.max(0, s.rd - 1 + (s.ph == 'rest' ? 1 : 0));
  if (!early) {
    beep(1);
    setTimeout(() => beep(1), 500);
    buzz([200, 80, 200]);
  }
  wodSkeleton();
  keepAwake();
}
A.wodGo = () => wodStart();
A.wodRound = () => {
  if (!wodRun || wodRun.done || wodRun.pa)
    return;
  const s = wodState();
  if (s.ph == 'pre')
    return;
  wodRun.r++;
  if (wodRun.c.m == 'ft') {
    wodRun.laps.push(Math.round(s.up != null ? s.up : 0));
    const l = document.getElementById('f2lp');
    if (l)
      l.textContent = say `Última: ${fmtClock(wodRun.laps[wodRun.laps.length - 1] - (wodRun.laps[wodRun.laps.length - 2] || 0))}`;
  }
  const n = document.getElementById('f2rn');
  if (n)
    n.textContent = wodRun.r;
  buzz(25);
};
A.wodRoundUndo = () => {
  if (!wodRun || wodRun.done || !wodRun.r)
    return;
  wodRun.r--;
  const n = document.getElementById('f2rn');
  if (n)
    n.textContent = wodRun.r;
};
A.wodPause = () => {
  if (!wodRun || wodRun.done)
    return;
  if (wodRun.pa) {
    wodRun.pt += Date.now() - wodRun.pa;
    wodRun.pa = 0;
  }
  else
    wodRun.pa = Date.now();
  const o = document.getElementById('f2w');
  if (o)
    o.classList.toggle('paused', !!wodRun.pa);
  const b = document.getElementById('f2pb');
  if (b)
    b.textContent = tr(wodRun.pa ? 'Seguir' : 'Pausa');
  wodTick();
  keepAwake();
};
/* saltar la cuenta atrás de inicio (F-23): empieza ya el primer tramo */
A.wodSkipCountdown = () => {
  if (!wodRun || wodRun.done)
    return;
  const e = ((wodRun.pa || Date.now()) - wodRun.t0 - wodRun.pt) / 1000;
  if (e < wodRun.c.pre)
    wodRun.t0 -= (wodRun.c.pre - e) * 1000;
  wodTick();
};
A.wodFinish = () => {
  if (!wodRun || wodRun.done)
    return;
  const s = wodState();
  if (s.fin) {
    wodEnd(s, 0);
    return;
  }
  if (s.ph == 'pre') {
    wodClose();
    return;
  }
  if (wodRun.c.m == 'ft') {
    wodEnd({ t: s.el }, 0);
    return;
  }
  confirmDialog('¿Terminar antes de tiempo?', 'Podrás guardar lo que llevas hecho.', 'wodFinishConfirmed', 'Terminar');
};
A.wodFinishConfirmed = () => {
  if (!wodRun || wodRun.done)
    return;
  const s = wodState();
  if (s.fin) {
    wodEnd(s, 0);
    return;
  }
  wodEnd(s, 1);
};
A.wodExit = () => {
  if (!wodRun)
    return;
  if (wodRun.done || wodRun.ph == 'pre' && !wodRun.r)
    wodClose();
  else
    confirmDialog('¿Salir del temporizador?', 'Se perderá lo que llevas.', 'wodQuitConfirmed', 'Salir');
};
A.wodQuitConfirmed = () => wodClose();
A.wodDiscard = () => wodClose();
A.wodSave = () => {
  if (!wodRun || !wodRun.done)
    return;
  const c = wodRun.c;
  const f = wodRun.fin;
  const nt = ((document.getElementById('f2n') || {}).value || '').trim().slice(0, 80);
  const mins = Math.max(1, Math.round(f.t / 60));
  let x;
  let w = { md: c.m };
  if (c.m == 'amrap') {
    const r = clampInt((document.getElementById('f2r') || {}).value, 0, 999, wodRun.r);
    const ex = clampInt((document.getElementById('f2e') || {}).value, 0, 999, 0);
    x = r + (r == 1 ? ' ronda' : ' rondas') + (ex ? ' + ' + ex + ' reps' : '');
    w.r = r;
    w.e = ex;
  }
  else if (c.m == 'ft') {
    x = fmtClock(Math.round(f.t)) + (f.cap ? ' (tope)' : '') + (wodRun.r ? ' · ' + wodRun.r + (wodRun.r == 1 ? ' vuelta' : ' vueltas') : '');
    w.t = Math.round(f.t);
    w.r = wodRun.r;
  }
  else {
    const rd = f.rd || 0;
    x = rd + (rd == 1 ? ' ronda' : ' rondas') + (f.early ? ' (antes de tiempo)' : '') + ' · ' + fmtClock(Math.round(f.t));
    w.r = rd;
    w.t = Math.round(f.t);
  }
  const l = { d: dayKey(new Date), n: 'WOD · ' + wodName(c), v: 0, s: 0, m: mins, q: 0, k: 'w', x, w };
  if (nt)
    l.nt = nt;
  S.logs.push(l);
  saveState();
  wodClose();
  toast('WOD guardado');
  checkAchievements();
  R();
};
