/* ═══ workout/cardio ═══
   Versión de pruebas (pedido el 30-12-2026): Registrar cardio, en su página y como el resto de la app; hasta entonces, una hoja con sus campos (extras/cardio). Lo
   cuenta su README.md.
   - Arriba, la actividad, cada una con su icono (actividades.js). Debajo, como en un reloj: el tiempo, en horas, minutos y segundos; la distancia, si la hay; y
     el ritmo o la velocidad, que sale al escribir. Después, el día: hoy, ayer u otro.
   - Al final, las últimas sesiones: al tocar una, se rellena igual.
   - Lo que se guarda es lo de siempre, y la app publicada lo ve igual (S.logs, k: 'c').
   Se abre con A.openCardio (extras/cardio), por un parche (pruebas/parches/23-cardio.json).
   Define: cardioHooks, RECENT, newCardio, cardioNow, recentList, typedPart, cardioSec, cardioKm, numText, timeParts, MAX_SEC, distField, distText, minutesText, amountText, paceParts, cardioDay, timeField, paceCell, cardioForm, dayCard, recentRow, recentRows, cardioPage, repaintCardio, cardioField, askDate  · acciones/registros: 8
*/
import { $, LOCALE, clampInt, dayKey, fmtClock, fmtDateShort, round1, typedNum } from '../../core/util.js';
import { html } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { morph } from '../../core/morph.js';
import { A, C, U } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { S, saveState } from '../../core/state.js';
import { toast } from '../../core/toast.js';
import { fullPage, pgHead, segmented, sheet, sheetDialog } from '../../core/ui.js';
import { checkAchievements } from '../../extras/achievements.js';
import { cardioLogs, cardioPace } from '../../extras/cardio.js';
import { ACTIVITIES, activityIcon, activityOf } from './actividades.js';
import '../../i18n/en-cardio.js';
const cardioHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* cuántas de las últimas sesiones salen */
const RECENT = 3;
/** Lo que se está apuntando: la actividad, lo escrito en cada campo y el día ('0' hoy, '1' ayer, 'x' el de `date`). @param {string} t */
const newCardio = t => ({ t, h: '', m: '', s: '', dist: '', day: '0', date: '' });
let cardioNow = newCardio('run');
/** Las sesiones pintadas abajo. @type {Log[]} */
let recentList = [];
/* ── lo escrito, en números ── */
const typedPart = (/** @type {string} */ v) => clampInt(v || 0, 0, 999, 0);
/** El tiempo, en segundos. */
const cardioSec = () => typedPart(cardioNow.h) * 3600 + typedPart(cardioNow.m) * 60 + typedPart(cardioNow.s);
/** La distancia, en km (0 si no hay), o null si lo escrito no vale. */
const cardioKm = () => {
  if (!cardioNow.dist.trim())
    return 0;
  const v = typedNum(cardioNow.dist);
  const km = activityOf(cardioNow.t).m ? Math.round(v) / 1000 : Math.round(v * 100) / 100;
  return km >= 0 && km <= 1000 ? km : null;
};
/** Un número, como se escribe en el idioma de la app («6,2»). @param {number} v */
const numText = v => v.toLocaleString(LOCALE, { maximumFractionDigits: 2, useGrouping: false });
/** `sec`, repartido en los tres campos: los minutos y los segundos, con dos cifras, como en un reloj. @param {number} sec */
const timeParts = sec => ({ h: sec >= 3600 ? String(Math.floor(sec / 3600)) : '', m: String(Math.floor(sec % 3600 / 60)).padStart(2, '0'), s: String(sec % 60).padStart(2, '0') });
/* lo más que cabe en los tres: 99 h 59 min 59 s */
const MAX_SEC = 359999;
/** La distancia como se escribe en su campo: en metros, en las actividades en las que se dice así. @param {string} t @param {number} km */
const distField = (t, km) => km > 0 ? numText(activityOf(t).m ? Math.round(km * 1000) : km) : '';
/* ── cómo se dice ── */
/** Una distancia con su unidad: «6,2 km» o «750 m». `num`: cómo se escribe el número; con String, con punto, que es como se guarda.
    @param {string} t @param {number} km @param {(v: number) => string} num */
const distText = (t, km, num) => activityOf(t).m ? num(Math.round(km * 1000)) + ' m' : num(km) + ' km';
/** @param {number} min */
const minutesText = min => min < 60 ? say `${min} min` : min % 60 ? say `${Math.floor(min / 60)} h ${min % 60} min` : say `${min / 60} h`;
/** Cuánto fue una sesión: su distancia o, sin ella, su tiempo. @param {Log} l @param {(v: number) => string} num */
const amountText = (l, num) => l.c && +l.c.km > 0 ? distText(l.c.t, +l.c.km, num) : minutesText(l.m);
/** El ritmo o la velocidad (extras/cardio, cardioPace): [número, unidad], o null si falta algo. @param {string} t @param {number | null} km @param {number} sec */
const paceParts = (t, km, sec) => {
  const text = cardioPace(t, km, sec);
  const cut = text.indexOf(' ');
  const n = text.slice(0, cut);
  return cut < 0 ? null : [isNaN(+n) ? n : numText(+n), text.slice(cut + 1)];
};
/** El día elegido. */
const cardioDay = () => {
  const now = new Date();
  const today = dayKey(now);
  if (cardioNow.day == 'x')
    return /^\d{4}-\d{2}-\d{2}$/.test(cardioNow.date) && cardioNow.date <= today ? cardioNow.date : today;
  return cardioNow.day == '1' ? dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12)) : today;
};
/* ── la página ── */
/** Un campo del tiempo. @param {'h' | 'm' | 's'} k @param {string} name @param {string} empty @param {number} max */
const timeField = (k, name, empty, max) => html`
  <label class="cd-unit">
    <input id="cd${k}" type="text" inputmode="numeric" autocomplete="off" maxlength="${max}" placeholder="${empty}" value="${cardioNow[k]}"
        enterkeyhint="next" data-u="cdType" data-c="cdTime" data-enter="cdNext">
    <span>${name}</span>
  </label>`;
/** Lo que sale de lo escrito; a pie, también la velocidad, que es lo que dice una cinta. */
const paceCell = () => {
  const km = cardioKm();
  const p = paceParts(cardioNow.t, km, cardioSec());
  const extra = p && (cardioNow.t == 'run' || cardioNow.t == 'walk') ? say `${numText(round1((km || 0) / (cardioSec() / 3600)))} km/h` : '';
  return html`
    <small>${activityOf(cardioNow.t).speed ? 'Velocidad media' : 'Ritmo'}</small>
    <span class="cd-num"><b class="${p ? 'cd-pace' : 'cd-none'}">${p ? p[0] : '—'}</b>${p ? html`<i>${p[1]}</i>` : ''}</span>
    <small class="cd-extra">${extra}</small>`;
};
const cardioForm = () => html`
  <div class="card cd-main">
    <div class="cd-time" role="group" aria-label="Tiempo">
      ${timeField('h', 'Horas', '0', 2)}
      <i aria-hidden="true">:</i>
      ${timeField('m', 'Minutos', '00', 3)}
      <i aria-hidden="true">:</i>
      ${timeField('s', 'Segundos', '00', 2)}
    </div>
    <div class="cd-more">
      <label class="cd-cell">
        <small>Distancia</small>
        <span class="cd-num">
          <span class="cd-fit" data-v="${cardioNow.dist || '0'}">
            <input id="cddist" type="text" inputmode="decimal" autocomplete="off" size="1" maxlength="7" placeholder="0"
                value="${cardioNow.dist}" enterkeyhint="done" data-u="cdType" data-enter="cdNext">
          </span>
          <i>${activityOf(cardioNow.t).m ? 'm' : 'km'}</i>
        </span>
        <small class="cd-extra">Opcional</small>
      </label>
      <div class="cd-cell" id="cdpace" aria-live="polite">${paceCell()}</div>
    </div>
  </div>`;
const dayCard = () => html`
  <div class="card setting-group">
    <div class="setting-row cd-day">
      <span class="setting-label pf-label">Día</span>
      ${segmented('cdDay', cardioNow.day, [['0', 'Hoy'], ['1', 'Ayer'], ['x', 'Otro día']])}
    </div>
    ${cardioNow.day == 'x' ? html`
      <label class="setting-row ms-field">
        <span class="setting-label pf-label">Fecha</span>
        <input id="cddate" type="date" value="${cardioNow.date}" max="${dayKey(new Date())}" data-c="cdDate">
      </label>` : ''}
  </div>`;
/** Una de las últimas sesiones: qué fue y cuándo, con su ritmo, y cuánto. @param {Log} l @param {number} i */
const recentRow = (l, i) => {
  const sec = +l.c.sec || l.m * 60;
  const p = paceParts(l.c.t, +l.c.km, sec);
  return html`
    <button class="setting-row" data-a="cdAgain" data-i="${i}">
      <span class="setting-icon">${activityIcon(activityOf(l.c.t), 24)}</span>
      <span class="setting-label pf-label">
        ${activityOf(l.c.t).n}
        <small>${fmtDateShort(l.d, { weekday: 'short', day: 'numeric', month: 'short' })}${p ? ' · ' + p.join(' ') : ''}</small>
      </span>
      <span class="cd-figs"><b>${amountText(l, numText)}</b>${p ? html`<small>${fmtClock(sec)}</small>` : ''}</span>
    </button>`;
};
const recentRows = () => {
  recentList = cardioLogs().slice(-RECENT).reverse();
  return recentList.length ? html`
    <div class="section-label">Últimas sesiones</div>
    <div class="card setting-group">${recentList.map(recentRow)}</div>
    <p class="muted fs-13 cd-hint">Toca una para apuntarla otra vez.</p>` : '';
};
const cardioPage = () => html`
  <div id="cdp">
    ${pgHead('Registrar cardio')}
    <div class="cd-types" role="radiogroup" aria-label="Actividad">
      ${ACTIVITIES.map(a => html`
        <button class="card${a.t == cardioNow.t ? ' on' : ''}" data-a="cdKind" data-v="${a.t}" role="radio"
            aria-checked="${a.t == cardioNow.t}">
          ${activityIcon(a, 28)}
          <span>${a.n}</span>
        </button>`)}
    </div>
    ${cardioForm()}
    ${dayCard()}
    ${recentRows()}
    <div class="h-90"></div>
    <div class="sticky-btn"><button class="primary w-full p-14" data-a="cdSave">Guardar</button></div>
  </div>`;
/* pinta la página otra vez cambiando solo lo distinto: se conservan el foco y el sitio */
const repaintCardio = () => {
  const p = $('#sh .sheet');
  if (!p || !$('#cdp'))
    return;
  morph(p, cardioPage());
  sheetDialog(p, 0);
};
/* la abre A.openCardio (extras/cardio), con la actividad de la última vez */
cardioHooks.cardioPage = () => {
  const last = cardioLogs().pop();
  cardioNow = newCardio(last ? activityOf(last.c.t).t : cardioNow.t);
  fullPage(cardioPage());
};
/* en Registros (dashboard/history), lo que va a la derecha de una sesión de cardio */
cardioHooks.cardioAmount = (/** @type {Log} */ l) => amountText(l, v => String(round1(v)));
/** Un campo de la tarjeta, si no se está ya en él. @param {EventTarget | null} t */
const cardioField = t => t instanceof HTMLInputElement && t.closest('.cd-main') && document.activeElement != t ? t : null;
/** La fecha, a la vista (en un móvil pequeño quedaba detrás de «Guardar») y con el calendario ya abierto. */
const askDate = () => {
  const e = $('#cddate');
  e.scrollIntoView({ block: 'center' });
  try {
    e.showPicker();
  }
  catch (err) {
    /* donde no se puede, se abre al tocarla */
  }
};
/* — manejadores (registros A / C / U) — */
/* cambia la actividad; la distancia escrita pasa a su unidad */
A.cdKind = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => {
  const km = cardioKm();
  const was = cardioNow.t;
  cardioNow.t = b.dataset.v || 'run';
  if (km && activityOf(was).m != activityOf(cardioNow.t).m)
    cardioNow.dist = distField(cardioNow.t, km);
  repaintCardio();
};
U.cdType = () => {
  for (const k of /** @type {('h' | 'm' | 's')[]} */ (['h', 'm', 's']))
    cardioNow[k] = $('#cd' + k).value.replace(/\D/g, '');
  const e = $('#cddist');
  cardioNow.dist = e.value;
  e.parentElement.dataset.v = e.value || '0';
  $('#cdpace').innerHTML = paceCell();
};
/* al salir de un campo del tiempo: 90 minutos pasan a ser 1 h 30 min, y «5» segundos, «05». Los demás campos no se tocan si no hace falta: puede que ya se
   esté escribiendo en el siguiente */
C.cdTime = (/** @type {HTMLInputElement} */ e) => {
  const k = e.id == 'cdh' ? 'h' : e.id == 'cdm' ? 'm' : 's';
  if (typedPart(cardioNow.m) > 59 || typedPart(cardioNow.s) > 59)
    Object.assign(cardioNow, timeParts(Math.min(cardioSec(), MAX_SEC)));
  else if (k != 'h' && cardioNow[k])
    cardioNow[k] = cardioNow[k].padStart(2, '0');
  repaintCardio();
};
/* al entrar en un campo se marca lo que hay, para escribir encima. Se entra al acabar el toque y no al empezarlo (mousedown): si no, el propio toque quita la marca,
   y Android saca encima su menú de copiar y pegar. Con el campo ya abierto, el toque es el de siempre: pone el cursor para corregir una cifra */
document.addEventListener('mousedown', e => {
  if (cardioField(e.target))
    e.preventDefault();
});
document.addEventListener('click', e => {
  const t = cardioField(e.target);
  if (t)
    t.focus();
});
document.addEventListener('focusin', e => {
  if (e.target instanceof HTMLInputElement && e.target.closest('.cd-main'))
    e.target.select();
});
/* Intro pasa al campo siguiente; en el último, cierra el teclado */
A.cdNext = (/** @type {number} */ i, /** @type {HTMLElement} */ e) => {
  const next = { cdh: 'cdm', cdm: 'cds', cds: 'cddist' }[e.id];
  if (next)
    $('#' + next).focus();
  else
    e.blur();
};
A.cdDay = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => {
  const day = cardioDay();
  cardioNow.day = b.dataset.v || '0';
  if (cardioNow.day == 'x')
    cardioNow.date = day;
  repaintCardio();
  if (cardioNow.day == 'x')
    askDate();
};
C.cdDate = (/** @type {HTMLInputElement} */ e) => {
  cardioNow.date = e.value;
};
A.cdAgain = (/** @type {number} */ i) => {
  const l = recentList[i];
  if (!l)
    return;
  const sec = +l.c.sec || l.m * 60;
  Object.assign(cardioNow, timeParts(sec), { t: activityOf(l.c.t).t });
  cardioNow.dist = distField(cardioNow.t, +l.c.km);
  repaintCardio();
  $('#sh .sheet').scrollTop = 0;
};
A.cdSave = () => {
  const sec = cardioSec();
  const km = cardioKm();
  if (sec < 60) {
    toast('Indica al menos 1 minuto');
    $('#cdm').focus();
    return;
  }
  if (km == null) {
    toast('Revisa la distancia: como mucho, 1000 km');
    $('#cddist').focus();
    return;
  }
  const d = cardioDay();
  const pace = cardioPace(cardioNow.t, km, sec);
  const x = [km ? distText(cardioNow.t, km, String) : '', fmtClock(sec), pace].filter(Boolean).join(' · ');
  S.logs.push({ d, n: 'Cardio · ' + activityOf(cardioNow.t).n, v: 0, s: 0, m: Math.max(1, Math.round(sec / 60)), q: 0, k: 'c', x, c: { t: cardioNow.t, km, sec } });
  S.logs.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  saveState();
  sheet();
  toast('Cardio guardado');
  checkAchievements();
  R();
};
