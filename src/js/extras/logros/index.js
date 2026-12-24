/* ═══ extras/logros ═══
   Versión de pruebas (pedido el 24-12-2026): los logros, en el Dashboard y ya no en Perfil; su página, con las medallas en grande y
   redibujadas (medallas.js); y los exclusivos de los días señalados (exclusivos.js). Lo cuenta su README.md.
   - En el Dashboard (medalCard): un título con «Ver todos» y la última medalla, con su nombre, cuándo y cuántas se llevan. La víspera y
     el día de una exclusiva, debajo, una línea que lo avisa. Sin ninguna medalla, la primera que se puede conseguir, en gris.
   - La página (medalsPage): cuántas, la que más cerca está, la próxima exclusiva, las conseguidas, las que faltan y las exclusivas que
     vienen. Tocar una abre su ventana (A.openMedal).
   - Al comprobar los logros (extras/achievements), se dan también los exclusivos (wonSpecials), con el mismo aviso.
   Lo piden los parches de pruebas/parches/19-logros.json. Lo guardado sigue en S.achievements.
   Define: medalHooks, countIcon, savedMedals, wonDay, medalList, whenText, longDate, cellDate, drawn, cardMedal, MEDALS_AT_ONCE, drawnNow, cellArt, drawRest, medalCell, shareOf  · acciones/registros: 1
*/
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { A } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { dialog, pgHead } from '../../core/ui.js';
import { $, dayKey, fmtDateShort } from '../../core/util.js';
import { ACHIEVEMENTS, achProgress, achStats } from '../achievements.js';
import { nextSpecials, specialOf, winSpecials } from './exclusivos.js';
import { medalArt } from './medallas.js';
import '../../i18n/en-logros.js';
/** Una medalla de la lista: su logro (`short`, el nombre sin el año de las exclusivas), qué día se consiguió ('' si no se sabe) y si es
    exclusiva.
    @typedef {{ id: string, name: string, short: string, how: string, day: string, special: boolean }} Medal */
const medalHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* junto al número de medallas: una con su cinta y una estrella */
const countIcon = html`
  <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
    <path d="M7 2.5h3.9v3.3H7zM13.1 2.5H17v3.3h-3.9z"></path>
    <path d="M12 7.3a7.1 7.1 0 1 1 0 14.2 7.1 7.1 0 0 1 0-14.2zM12 10.4l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z"></path>
  </svg>`;
/** Lo guardado: { clave: día }. @returns {Record<string, unknown>} */
const savedMedals = () => S.achievements && typeof S.achievements == 'object' ? S.achievements : {};
/** El día guardado (AAAA-MM-DD), o '': los que ya se tenían cuando llegaron los logros a la app se guardan con un guion.
    @param {unknown} v */
const wonDay = v => /^\d{4}-\d\d-\d\d$/.test(String(v)) ? String(v) : '';
/** Las medallas conseguidas, de la última a la primera; en el mismo día, antes la exclusiva y la de más nivel. @returns {Medal[]} */
const medalList = () => {
  const won = savedMedals();
  const usual = ACHIEVEMENTS.filter(x => won[x[0]]).map(x => ({ id: String(x[0]), name: String(x[1]), short: String(x[1]), how: String(x[2]), day: wonDay(won[x[0]]), special: false }));
  const special = Object.keys(won).flatMap(id => {
    const s = specialOf(id, won[id]);
    return s ? [{ ...s, special: true }] : [];
  });
  /* el nivel de una de siempre es el número de su clave («e3») */
  const rank = (/** @type {Medal} */ m) => m.special ? 99 : +m.id.slice(1);
  return [...special, ...usual].sort((a, b) => b.day.localeCompare(a.day) || rank(b) - rank(a));
};
/** Cuánto falta para un día: «Hoy», «Mañana» o «En 8 días». @param {string} day */
const whenText = day => {
  const n = Math.round((+new Date(day + 'T12:00:00') - +new Date(dayKey(new Date) + 'T12:00:00')) / 864e5);
  return n < 1 ? 'Hoy' : n == 1 ? 'Mañana' : say `En ${n} días`;
};
/** «25 de diciembre de 2026». @param {string} day */
const longDate = day => fmtDateShort(day, { day: 'numeric', month: 'long', year: 'numeric' });
/** «25 dic 2026». @param {string} day */
const cellDate = day => fmtDateShort(day, { day: 'numeric', month: 'short', year: 'numeric' });
/* las del Dashboard, ya dibujadas: cada dibujo nuevo lleva otros nombres por dentro, y así, mientras sea la misma medalla, al volver a
   pintar la pestaña no cambia nada y no se pinta otra vez */
/** @type {Record<string, { key: string, svg: string }>} */
const drawn = {};
/** @param {string} place @param {string} id @param {number} size @param {boolean} on */
const cardMedal = (place, id, size, on) => {
  const key = id + on;
  if (!drawn[place] || drawn[place].key != key)
    drawn[place] = { key, svg: medalArt(id, size, on) };
  return drawn[place].svg;
};
/** Los logros, en el Dashboard (dashboard/home los pide debajo de las cuatro cifras). */
medalHooks.medalCard = () => {
  const list = medalList();
  const last = list[0];
  const next = nextSpecials(savedMedals())[0];
  const when = next ? whenText(next.day) : '';
  const [id, name, how] = ACHIEVEMENTS[0].map(String);
  return html`
    <div class="row medals-head"><h2>Logros</h2><button data-a="openAchievements"><span>Ver todos</span>${icon('chr', 17)}</button></div>
    <div class="card medals-card">
      <button data-a="openAchievements">
        ${cardMedal('last', last ? last.id : id, 68, !!last)}
        <span class="medals-name">
          <b>${raw(last ? last.name : name)}</b>
          <small>${last ? last.day ? longDate(last.day) : 'Conseguido' : raw(how)}</small>
        </span>
        <span class="medals-count" aria-label="${list.length == 1 ? '1 medalla' : say `${list.length} medallas`}">
          ${list.length}
          ${countIcon}
        </span>
      </button>
      ${when == 'Hoy' || when == 'Mañana' ? html`
        <button class="medals-soon" data-a="openMedal" data-v="${next.id}">
          ${cardMedal('soon', next.id, 40, true)}
          <span class="medals-name">
            <b>${when}: ${raw(next.name)}</b>
            <small>${when == 'Hoy' ? 'Entrena hoy y te llevas su medalla' : 'Entrena mañana y te llevas su medalla'}</small>
          </span>
          ${icon('chr', 17)}
        </button>` : ''}
    </div>`;
};
/* al abrir la página solo se dibujan las que caben en la pantalla; las demás, cuando ya ha entrado, de nueve en nueve (drawRest): son unas
   cuarenta, y todas de golpe hacían que tardara más en abrirse. Las tandas no esperan a que se pinte la anterior (requestAnimationFrame): donde
   pintar cuesta, en Safari dejaban huecos hasta tres segundos; así, se pintan varias de una vez */
const MEDALS_AT_ONCE = 9;
let drawnNow = 0;
/** @param {string} id @param {boolean} on */
const cellArt = (id, on) => drawnNow++ < MEDALS_AT_ONCE ? medalArt(id, 88, on) : html`<span class="medal-slot" data-medal="${id}" data-on="${on ? 1 : ''}"></span>`;
const drawRest = () => {
  const slots = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('#sh .medal-slot')].slice(0, MEDALS_AT_ONCE));
  slots.forEach(s => {
    s.outerHTML = medalArt(String(s.dataset.medal), 88, !!s.dataset.on);
  });
  if (slots.length)
    setTimeout(drawRest, 16);
};
/** Una medalla de la página: el dibujo, el nombre y, debajo, cuándo se consiguió, cuánto falta o qué día es.
    @param {{ id: string, short: string }} m @param {boolean} on @param {string} note @param {number} [done] lo que se lleva, de 0 a 1 */
const medalCell = (m, on, note, done) => html`
  <button class="medal-cell" data-a="openMedal" data-v="${m.id}">
    ${cellArt(m.id, on)}
    <b>${raw(m.short)}</b>
    <small>${note}</small>
    ${done === undefined ? '' : html`<span class="bar"><i class="bg-a2" data-style="width:${Math.round(done * 100)}%"></i></span>`}
  </button>`;
/** Lo que se lleva de un logro, de 0 a 1. @param {any[]} x @param {Record<string, number>} stats */
const shareOf = (x, stats) => Math.min(1, stats[x[3]] / x[4]);
/** La página de los logros (extras/achievements la pide aquí en lugar de la suya). */
medalHooks.medalsPage = () => {
  drawnNow = 0;
  setTimeout(drawRest, 450);
  const won = savedMedals();
  const stats = achStats();
  const list = medalList();
  const specials = list.filter(m => m.special).length;
  const missing = ACHIEVEMENTS.filter(x => !won[x[0]]);
  const usual = ACHIEVEMENTS.length - missing.length;
  const nearest = missing.filter(x => stats[x[3]] > 0).sort((a, b) => shareOf(b, stats) - shareOf(a, stats))[0];
  const [next, ...later] = nextSpecials(won);
  return html`
    ${pgHead('Logros')}
    <div class="card medals-sum">
      <div class="row">
        <b>${usual} de ${ACHIEVEMENTS.length}</b>
        ${specials ? html`<small>${specials == 1 ? '1 exclusivo' : say `${specials} exclusivos`}</small>` : ''}
      </div>
      <div class="bar"><i class="bg-a2" data-style="width:${Math.round(usual / ACHIEVEMENTS.length * 100)}%"></i></div>
      ${nearest ? html`<small>El más cercano: ${raw(nearest[1])}, ${achProgress(nearest, stats)}</small>` : ''}
    </div>
    ${next ? html`
      <button class="card medals-next" data-a="openMedal" data-v="${next.id}">
        ${medalArt(next.id, 104, true)}
        <span class="medals-name">
          <small class="medals-when">${whenText(next.day)}</small>
          <b>${raw(next.name)}</b>
          <small>${raw(next.how)} Solo se consigue ese día.</small>
        </span>
      </button>` : ''}
    ${list.length ? html`
      <div class="section-label">Conseguidos</div>
      <div class="card medal-grid">${list.map(m => medalCell(m, true, m.day ? cellDate(m.day) : 'Conseguido'))}</div>` : ''}
    ${missing.length ? html`
      <div class="section-label">Por conseguir</div>
      <div class="card medal-grid">
        ${missing.map(x => medalCell({ id: String(x[0]), short: String(x[1]) }, false, achProgress(x, stats), shareOf(x, stats)))}
      </div>` : ''}
    <div class="section-label">Exclusivos</div>
    <div class="card medal-grid">${later.map(m => medalCell(m, false, cellDate(m.day)))}</div>
    <p class="medals-about">Uno por cada día señalado. Solo se consiguen entrenando ese día, y cada año hay una medalla nueva.</p>`;
};
/** Los exclusivos que se acaban de conseguir, como los demás: [clave, nombre] (extras/achievements, checkAchievements).
    @param {Record<string, unknown>} won */
medalHooks.wonSpecials = won => winSpecials(won).map(s => [s.id, s.name]);
/* los dibujos nuevos, también para quien pida una medalla a extras/medals */
medalHooks.medalArt = medalArt;
/** El nombre de un exclusivo guardado, para el análisis mensual. @param {string} id */
medalHooks.specialName = id => {
  const s = specialOf(id, '');
  return s && s.name;
};
/* — manejadores (registros A / C / U) — */
/* una medalla en grande, en una ventana: cómo se consigue y cuándo se consiguió, cuánto falta o qué día es */
A.openMedal = (i, b) => {
  const id = String(b.dataset.v);
  const mine = medalList().find(m => m.id == id);
  const x = ACHIEVEMENTS.find(a => a[0] == id);
  const next = mine || x ? null : nextSpecials(savedMedals()).find(s => s.id == id);
  const about = mine || next || x && { name: String(x[1]), how: String(x[2]) };
  if (!about)
    return;
  const stats = x && !mine ? achStats() : null;
  dialog(about.name, html`
    ${raw(about.how)}
    ${mine ? html`<span class="medal-fact">${mine.day ? say `Conseguido el ${longDate(mine.day)}` : 'Conseguido'}</span>` : ''}
    ${next ? html`
      <span class="medal-fact">${fmtDateShort(next.day, { weekday: 'long', day: 'numeric', month: 'long' })} · ${whenText(next.day)}</span>` : ''}
    ${stats && x ? html`
      <span class="medal-fact">${achProgress(x, stats)}</span>
      <span class="bar"><i class="bg-a2" data-style="width:${Math.round(shareOf(x, stats) * 100)}%"></i></span>` : ''}
  `, [['Cerrar', 'doNothing', '']]);
  const box = $('#dg .dialog-box');
  box.classList.add('medal-box');
  box.insertAdjacentHTML('afterbegin', medalArt(id, 184, !!mine || !!next));
};
