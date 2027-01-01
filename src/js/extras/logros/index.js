/* ═══ extras/logros ═══
   Versión de pruebas (pedido el 24-12-2026): los logros, en el Dashboard y ya no en Perfil; su página, con las medallas del propietario
   (medallas.js); y los exclusivos de los días señalados (exclusivos.js). Lo cuenta su README.md.
   - En el Dashboard (medalCard): un título con «Ver todos» y la última medalla, con su nombre, cuándo y cuántas se llevan. La víspera y
     el día de una exclusiva, debajo, una línea que lo avisa. Sin ninguna medalla, la primera que se puede conseguir, en gris.
   - La página (medalsPage): la próxima exclusiva y, en dos partes, los 25 permanentes, siempre en el mismo orden, con los que faltan en
     gris y lo que se lleva de cada uno; y los 14 exclusivos, con su año y su fecha. Tocar una abre su ventana (A.openMedal).
   - Al comprobar los logros (extras/achievements), se dan también los exclusivos (wonSpecials), con el mismo aviso.
   Lo piden los parches de pruebas/parches/19-logros.json. Lo guardado sigue en S.achievements.
   Define: medalHooks, countIcon, savedMedals, wonDay, medalList, whenText, longDate, cellDate, medalCell, shareOf, shownMedal  · acciones/registros: 2
*/
import { logError } from '../../core/errors.js';
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { A } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { toast } from '../../core/toast.js';
import { dialog, pgHead } from '../../core/ui.js';
import { applyStyles } from '../../core/dynstyle.js';
import { $, dayKey, fmtDateShort } from '../../core/util.js';
import { ACHIEVEMENTS, achProgress, achStats } from '../achievements.js';
import { celebrateToday, openParty } from './celebracion.js';
import { nextSpecials, specialOf, winSpecials } from './exclusivos.js';
import { badgeKind, medalArt, warmMedals } from './medallas.js';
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
/** Los logros, en el Dashboard (dashboard/home los pide debajo de las cuatro cifras). */
medalHooks.medalCard = () => {
  warmMedals();
  const list = medalList();
  const last = list[0];
  const next = nextSpecials(savedMedals())[0];
  const when = next ? whenText(next.day) : '';
  const [id, name, how] = ACHIEVEMENTS[0].map(String);
  return html`
    <div class="row medals-head"><h2>Logros</h2><button data-a="openAchievements"><span>Ver todos</span>${icon('chr', 17)}</button></div>
    <div class="card medals-card">
      <button data-a="openAchievements">
        ${medalArt(last ? last.id : id, !!last)}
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
          ${medalArt(next.id, true)}
          <span class="medals-name">
            <b>${when}: ${raw(next.name)}</b>
            <small>${when == 'Hoy' ? 'Entrena hoy y te llevas su medalla' : 'Entrena mañana y te llevas su medalla'}</small>
          </span>
          ${icon('chr', 17)}
        </button>` : ''}
    </div>`;
};
/** Una medalla de la página: su imagen, el nombre y, debajo, cuándo se consiguió, cuánto falta o qué día es.
    @param {{ id: string, short: string }} m @param {boolean} on @param {any} note @param {number} [done] lo que se lleva, de 0 a 1 */
const medalCell = (m, on, note, done) => html`
  <button class="medal-cell" data-a="openMedal" data-v="${m.id}">
    ${medalArt(m.id, on)}
    <b>${raw(m.short)}</b>
    <small>${note}</small>
    ${done === undefined ? '' : html`<span class="bar"><i class="bg-a2" data-style="width:${Math.round(done * 100)}%"></i></span>`}
  </button>`;
/** Lo que se lleva de un logro, de 0 a 1. @param {any[]} x @param {Record<string, number>} stats */
const shareOf = (x, stats) => Math.min(1, stats[x[3]] / x[4]);
/** La página de los logros (extras/achievements la pide aquí en lugar de la suya). */
medalHooks.medalsPage = () => {
  const won = savedMedals();
  const stats = achStats();
  const specials = medalList().filter(m => m.special);
  const missing = ACHIEVEMENTS.filter(x => !won[x[0]]);
  const have = ACHIEVEMENTS.length - missing.length;
  const nearest = missing.filter(x => stats[x[3]] > 0).sort((a, b) => shareOf(b, stats) - shareOf(a, stats))[0];
  const coming = nextSpecials(won);
  const next = coming[0];
  const got = (/** @type {number} */ n) => n == 1 ? '1 conseguido' : say `${n} conseguidos`;
  return html`
    ${pgHead('Logros')}
    <button class="card medals-next" data-a="openMedal" data-v="${next.id}">
      ${medalArt(next.id, true, true)}
      <span class="medals-name">
        <small class="medals-when">${whenText(next.day)}</small>
        <b>${raw(next.name)}</b>
        <small>${raw(next.how)} Solo se consigue ese día.</small>
      </span>
    </button>
    <div class="row medals-head"><h2>${ACHIEVEMENTS.length} permanentes</h2><small>${got(have)}</small></div>
    <div class="medals-sum">
      <div class="bar"><i class="bg-a2" data-style="width:${Math.round(have / ACHIEVEMENTS.length * 100)}%"></i></div>
      ${nearest ? html`<small>El más cercano: ${raw(nearest[1])}, ${achProgress(nearest, stats)}</small>` : ''}
    </div>
    <div class="card medal-grid">
      ${ACHIEVEMENTS.map(x => {
        const m = { id: String(x[0]), short: String(x[1]) };
        const day = wonDay(won[m.id]);
        return won[m.id] ? medalCell(m, true, day ? cellDate(day) : 'Conseguido') : medalCell(m, false, achProgress(x, stats), shareOf(x, stats));
      })}
    </div>
    <div class="row medals-head"><h2>${coming.length} exclusivos</h2><small>${got(specials.length)}</small></div>
    <p class="medals-about">Uno por cada día señalado. Solo se consiguen entrenando ese día, y cada año hay una medalla nueva.</p>
    <div class="card medal-grid medal-special">
      ${specials.map(m => medalCell(m, true, cellDate(m.day)))}
      ${coming.map(m => medalCell(m, false, html`${icon('lock', 12)} ${m.day ? cellDate(m.day) : 'El día de tu primer entreno'}`))}
    </div>`;
};
/** Los exclusivos que se acaban de conseguir, como los demás: [clave, nombre] (extras/achievements, checkAchievements).
    @param {Record<string, unknown>} won */
medalHooks.wonSpecials = won => winSpecials(won).map(s => [s.id, s.name]);
/* lo que se celebra (celebracion.js) no sale en el aviso (extras/achievements, checkAchievements) */
medalHooks.celebrate = celebrateToday;
/** El nombre de un exclusivo guardado, para el análisis mensual. @param {string} id */
medalHooks.specialName = id => {
  const s = specialOf(id, '');
  return s && s.name;
};
/* — manejadores (registros A / C / U) — */
/* la que se ve en la ventana, para repetir su celebración */
let shownMedal = '';
A.medalParty = () => openParty(shownMedal).catch(e => {
  logError('celebración', e);
  toast('No se ha podido abrir. Comprueba la conexión e inténtalo de nuevo.');
});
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
  const [kind, level] = badgeKind(id);
  dialog(about.name, html`
    <small class="medal-kind">${kind ? html`${raw(kind)} · ${raw(level)}` : 'Edición exclusiva'}</small>
    ${raw(about.how)}
    ${mine ? html`<span class="medal-fact">${mine.day ? say `Conseguido el ${longDate(mine.day)}` : 'Conseguido'}</span>` : ''}
    ${next ? html`
      <span class="medal-fact">
        ${next.day ? html`
          ${fmtDateShort(next.day, { weekday: 'long', day: 'numeric', month: 'long' })} · ${whenText(next.day)}
        ` : 'El día de tu primer entreno'}
      </span>` : ''}
    ${stats && x ? html`
      <span class="medal-fact">${achProgress(x, stats)}</span>
      <span class="bar"><i class="bg-a2" data-style="width:${Math.round(shareOf(x, stats) * 100)}%"></i></span>` : ''}
  `, mine ? [['Celebrar', 'medalParty', ''], ['Cerrar', 'doNothing', '']] : [['Cerrar', 'doNothing', '']]);
  shownMedal = id;
  const box = $('#dg .dialog-box');
  box.classList.add('medal-box');
  box.insertAdjacentHTML('afterbegin', String(medalArt(id, !!mine || !!next, true)));
  applyStyles(box);
};
