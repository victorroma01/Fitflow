/* ═══ nutrition/quincena/pagina ═══
   Versión de pruebas (pedido el 02-01-2027): la página de la revisión quincenal, que se descarga al abrirla (la pide index.js). Lo cuenta su README.md.
   - Arriba, qué sale y por qué: unas kcal nuevas, seguir igual o lo que falta. Debajo, lo que se ha mirado: el peso, con su ritmo y el previsto, y las kcal y los macros,
     día a día. Al final, las revisiones anteriores.
   - Antes de los quince días se ve igual, con lo que se lleva. El peso de hoy se puede apuntar aquí mismo.
   - No cambia nada hasta que se toca el botón, y nunca lo ya anotado.
   Define: pageBack, kgText, signText, longDay, KEEP, DATA, ADJUST, macroHint, tooThin, paceWord, fewDays, foodWord, checkHead, weighField, weightChart15, weightCheck, dayBars, macroLine, foodCheck, newMacros, needsBody, resultCard, DONE, pastReviews, reviewButtons, kcalReviewPage, repaintReview, leaveReview, endReview  · acciones/registros: 7
*/
import { html, raw } from '../../core/html.js';
import { listAnd, say, tr, trAs } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { morph } from '../../core/morph.js';
import { A } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { S, saveState } from '../../core/state.js';
import { toast } from '../../core/toast.js';
import { confirmDialog, fullPage, pgHead, sheetDialog } from '../../core/ui.js';
import { $, LOCALE, dayKey, fmtDateShort, roundInt, typedNum } from '../../core/util.js';
import { applyDiet } from '../diet.js';
import { LOGGED_MIN, REVIEW_DAYS, WEIGHT_SPAN, dayPlus, daysBetween } from './calculo.js';
import { kcalRecord, kcalReviewNow, nextFortnight, setSpendFix, spendFix } from './index.js';
/** @typedef {NonNullable<ReturnType<typeof kcalReviewNow>>} Review */
/* a dónde se vuelve: a «Mi nutrición», si se ha abierto desde ella; si no, a la pestaña */
let pageBack = '';
/* ── cómo se dice ── */
/** Un peso, con un decimal como mucho y como se escribe en el idioma de la app («82,1»). @param {number} v */
const kgText = v => v.toLocaleString(LOCALE, { maximumFractionDigits: 1, useGrouping: false });
/** Un cambio, con su signo («−0,4»; «0» si no llega a cinco centésimas). @param {number} v */
const signText = v => Math.abs(v) < .05 ? '0' : (v > 0 ? '+' : '−') + kgText(Math.abs(v));
const longDay = (/** @type {string} */ d) => fmtDateShort(d, { day: 'numeric', month: 'long' });
/** Por qué las kcal siguen igual: [título, explicación]. `gap`, lo que se aparta lo comido del objetivo. @type {Record<string, (r: Review, gap: number) => [string, string]>} */
const KEEP = {
  good: () => ['Vas bien', 'Tu peso va como estaba previsto: no hace falta cambiar nada.'],
  more: (r, gap) => ['Primero, cumple con tus kcal', say `Comes de media ${gap} kcal más que tu objetivo. Antes de bajarlo, prueba a cumplirlo esta quincena.`],
  less: (r, gap) => ['Primero, llega a tus kcal', say `Comes de media ${gap} kcal menos que tu objetivo. Antes de subirlo, prueba a llegar a él esta quincena.`],
  notes: (r, gap) => ['Lo anotado no cuadra', say `Según lo que anotas, comes ${gap} kcal menos que tu objetivo, pero tu peso no lo refleja. Repasa que no falte nada: aceite, salsas, bebidas, picoteo…`],
  water: () => ['Buen comienzo', 'Has bajado más deprisa de lo previsto. Al empezar es normal: una parte es agua. En la próxima revisión se verá mejor.'],
  small: () => ['Sin cambios por ahora', 'Tu peso se aparta algo de lo previsto, pero la diferencia es pequeña. Si sigue así, se ajustará en la próxima.'],
  floor: r => ['No conviene bajar más', say `Tu peso no va como estaba previsto, pero con ${r.k} kcal no conviene comer menos sin la supervisión de un profesional. Es mejor moverte algo más o darle más tiempo.`],
  thin: r => ['Mejor no bajar de peso', r.aim < 0 ? 'Tu peso ya está por debajo de lo recomendado para tu altura, así que no te proponemos menos kcal. Si quieres perder más, háblalo antes con un profesional sanitario.' : 'Tu peso sube algo más de lo previsto, pero está por debajo de lo recomendado para tu altura: no hace falta comer menos.']
};
/** Lo que falta para hacerla: [título, explicación]. @type {Record<string, (r: Review) => [string, string]>} */
const DATA = {
  none: () => ['Pésate para hacer la revisión', 'Mejor por la mañana y en ayunas, para comparar bien.'],
  old: () => ['Pésate para hacer la revisión', 'Tu último pesaje es de hace más de tres días. Mejor por la mañana y en ayunas, para comparar bien.'],
  short: r => ['Falta otro pesaje', say `Hacen falta dos separados por diez días o más. Pésate otra vez a partir del ${longDay(dayPlus(r.weight.list[0].d, WEIGHT_SPAN))}.`],
  odd: r => {
    const [a, b] = [r.weight.list[0], r.weight.list[r.weight.list.length - 1]];
    return ['Un pesaje no cuadra', say `De ${kgText(a.w)} a ${kgText(b.w)} kg en ${daysBetween(a.d, b.d)} días. Si uno está mal, bórralo en Evolución del peso y vuelve.`];
  },
  days: r => ['Faltan días anotados', say `Has anotado ${r.food.logged} de los últimos 15 días. Hacen falta ${LOGGED_MIN} para saber si el cambio viene de tus kcal. Puedes anotar ahora los que recuerdes.`]
};
/** Por qué se proponen otras, según lo que se busca (bajar, mantenerse o subir): [si se pesa menos de lo previsto, si se pesa más]. */
const ADJUST = [
  ['Bajas más deprisa de lo previsto. Con unas kcal más, perderás menos músculo.', 'Has cumplido con tus kcal, pero tu peso no baja como estaba previsto: gastas algo menos de lo calculado.'],
  ['Tu peso baja sin que lo busques: gastas algo más de lo calculado.', 'Has cumplido con tus kcal, pero tu peso sube: gastas algo menos de lo calculado.'],
  ['Has llegado a tus kcal, pero tu peso no sube como estaba previsto: gastas algo más de lo calculado.', 'Subes más deprisa de lo previsto. Con unas kcal menos, ganarás menos grasa.']
];
/** De los macros, los que faltan y los que sobran («Eso sí, te faltan proteínas y te sobran grasas»), cuando las kcal sí están en su sitio. @param {Review} r */
const macroHint = r => {
  const names = [tr('hidratos'), tr('proteínas'), tr('grasas')];
  const [less, more] = [-1, 1].map(sign => listAnd(names.filter((n, i) => r.marks[i + 1] == sign)));
  return r.marks[0] || r.food.logged < LOGGED_MIN || !less && !more ? '' : less && more ? say `Eso sí, te faltan ${less} y te sobran ${more}.` : less ? say `Eso sí, te faltan ${less}.` : say `Eso sí, te sobran ${more}.`;
};
/** ¿Quiere bajar, pesando ya poco para su altura? @param {Review} r */
const tooThin = r => r.why == 'thin' && r.aim < 0;
/** El peso, en dos palabras. @param {Review} r */
const paceWord = r => {
  const v = r.weight.rate;
  if (tooThin(r))
    return 'Por debajo de lo recomendado';
  if (r.weight.why)
    return r.weight.why == 'odd' ? 'No cuadra' : r.act == 'wait' ? 'Aún es pronto' : 'Faltan pesajes';
  if (!r.side)
    return 'Según lo previsto';
  /* («Baja», suelta, es también un nivel de actividad) */
  const moves = v > 0 ? 'Sube' : trAs('peso', 'Baja');
  if (!r.aim)
    return moves;
  /* en la dirección que se busca, pero a otro ritmo; o ni eso */
  return v * r.aim >= .05 ? (v > 0 ? (r.side > 0 ? 'Sube más deprisa' : 'Sube despacio') : r.side < 0 ? 'Baja más deprisa' : 'Baja despacio') : Math.abs(v) < .05 ? (r.aim > 0 ? 'No sube' : 'No baja') : moves;
};
/** ¿Faltan días por anotar? Antes de los quince, en proporción. @param {Review} r */
const fewDays = r => r.food.logged < r.days * LOGGED_MIN / REVIEW_DAYS;
/** Las kcal y los macros, en dos palabras. @param {Review} r */
const foodWord = r => !r.food.logged ? 'Sin días anotados' : fewDays(r) ? 'Faltan días anotados' : r.marks[0] ? (r.marks[0] > 0 ? 'Por encima' : 'Por debajo') : r.marks.some(m => m) ? 'A medias' : 'Se cumplen';
/* ── lo que se ha mirado ── */
/** La cabecera de una comprobación: su marca (1, bien; 0, no; -1, aún no se sabe), su nombre y cómo ha salido. @param {number} mark @param {string} name @param {string} word */
const checkHead = (mark, name, word) => html`
  <div class="kq-head">
    <span class="kq-mark${mark > 0 ? ' ok' : mark < 0 ? ' soon' : ''}" aria-hidden="true">
      ${mark > 0 ? icon('chk', 16) : mark < 0 ? '' : '!'}
    </span>
    <h2>${name}</h2>
    <small>${word}</small>
  </div>`;
/** El peso de hoy, si aún no está apuntado. */
const weighField = () => (S.weightLog || []).some(p => p.d == dayKey(new Date())) ? '' : html`
  <div class="kq-weigh">
    <label for="kqw">Hoy pesas</label>
    <input id="kqw" type="text" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="${kgText(+S.biometrics.w)}"
        enterkeyhint="done" data-enter="kcalReviewWeigh">
    <i aria-hidden="true">kg</i>
    <button data-a="kcalReviewWeigh">Guardar</button>
  </div>`;
/** Los pesajes y, a rayas, lo previsto. @param {Review} r */
const weightChart15 = r => {
  const { list, start } = r.weight;
  const span = daysBetween(list[0].d, dayKey(new Date())) || 1;
  const goal = start + r.want * span / 7;
  const all = list.map(p => p.w).concat(start, goal);
  const low = Math.min(...all);
  const high = Math.max(...all, low + .8);
  const at = (/** @type {number} */ day, /** @type {number} */ w) => [12 + day * 296 / span, 74 - (w - low) * 52 / (high - low)];
  const dots = list.map(p => at(daysBetween(list[0].d, p.d), p.w));
  const from = at(0, start);
  const to = at(span, goal);
  const n = list.length - 1;
  /* la cifra de la punta `i`, encima o, si la línea que sale hacia `j` la taparía, debajo */
  const mark = (/** @type {number} */ i, /** @type {number} */ j, /** @type {string} */ end) => {
    const [x, y] = dots[i];
    const over = (y - dots[j][1]) * 18 > 4 * Math.abs(x - dots[j][0]);
    return html`<text x="${i ? x + 6 : x - 6}" y="${over ? y + 18 : y - 9}" text-anchor="${end}">${kgText(list[i].w)}</text>`;
  };
  return html`
    <svg class="kq-chart" viewBox="0 0 320 84" aria-hidden="true">
      <path class="kq-plan" d="M${from.join(' ')}L${to.join(' ')}"/>
      <polyline points="${dots.map(p => p.join(',')).join(' ')}"/>
      ${dots.map(p => html`<circle cx="${p[0]}" cy="${p[1]}" r="3.5"/>`)}
      ${mark(0, 1, 'start')}
      ${mark(n, n - 1, 'end')}
    </svg>
    <p class="kq-key" aria-hidden="true"><i></i>Tu peso<i class="kq-dash"></i>Lo previsto</p>`;
};
/** El peso: cuánto ha cambiado, a qué ritmo y cuál era el previsto. @param {Review} r */
const weightCheck = r => {
  const { list, why, rate } = r.weight;
  const last = list[list.length - 1];
  const few = !why && list.length < 4;
  return html`
    <div class="card">
      ${checkHead(why && r.act == 'wait' ? -1 : why || r.side || tooThin(r) ? 0 : 1, 'Tu peso', paceWord(r))}
      ${why ? (last ? html`<p class="muted kq-note">${say `El último: ${kgText(last.w)} kg, el ${longDay(last.d)}.`}</p>` : '') : html`
        <div class="kq-figs">
          <div><b>${signText(rate)} kg</b><small>por semana</small></div>
          <div><b>${signText(r.want)} kg</b><small>lo previsto por semana</small></div>
        </div>
        ${weightChart15(r)}`}
      ${few ? html`
        <p class="muted kq-note">Con pocos pesajes es solo una estimación. Pésate dos o tres veces por semana y saldrá más fina.</p>` : ''}
      ${r.act == 'data' && (why == 'none' || why == 'old') ? '' : weighField()}
    </div>`;
};
/** Las kcal de cada día, con la línea del objetivo; antes de los quince, los días que faltan, vacíos. @param {Review} r */
const dayBars = r => {
  const goal = r.k;
  const top = Math.max(goal * 1.25, ...r.food.days.map(d => d.v[0]));
  return html`
    <div class="kq-bars" role="img"
        aria-label="${say `${r.food.logged} de ${r.days} días anotados; en ${r.food.ok}, las kcal quedaron en objetivo`}">
      ${r.food.days.map(d => html`
        <span class="${d.ok ? 'ok' : ''}"><i data-style="height:${d.on ? Math.max(4, d.v[0] / top * 100) : 0}%"></i></span>`)}
      ${Array.from({ length: REVIEW_DAYS - r.days }, () => html`<span class="next"></span>`)}
      <em data-style="bottom:${goal / top * 100}%"></em>
    </div>
    <p class="kq-ends" aria-hidden="true">
      <span>${fmtDateShort(r.food.days[0].k)}</span>
      <span>${say `${r.food.logged} de ${r.days} días anotados`}</span>
      <span>${fmtDateShort(dayPlus(r.food.days[0].k, REVIEW_DAYS - 1))}</span>
    </p>`;
};
/** Un macro: la media de cada día, su objetivo y lo que falta o sobra. @param {Review} r @param {number} i @param {string} name @param {string} unit @param {string} color */
const macroLine = (r, i, name, unit, color) => {
  const gap = roundInt(Math.abs(r.food.avg[i] - r.targets[i]));
  return html`
    <li>
      <span><i class="${color}"></i>${name}</span>
      <span><b>${roundInt(r.food.avg[i])}</b> / ${roundInt(r.targets[i])}${unit}</span>
      <small class="${r.marks[i] ? 'c-wnx' : 'c-okx'}">
        ${r.marks[i] ? (r.marks[i] > 0 ? say `${gap} de más` : say `faltan ${gap}`) : 'bien'}
      </small>
    </li>`;
};
/** Las kcal y los macros de los días anotados, de media. @param {Review} r */
const foodCheck = r => html`
  <div class="card">
    ${checkHead(!r.food.logged && r.act == 'wait' ? -1 : fewDays(r) || r.marks.some(m => m) ? 0 : 1, 'Kcal y macros', foodWord(r))}
    ${dayBars(r)}
    ${r.food.logged ? html`
      <ul class="kq-macros">
        ${macroLine(r, 0, 'Kcal', '', 'bg-ac')}
        ${macroLine(r, 1, 'Hidratos', ' g', 'bg-c')}
        ${macroLine(r, 2, 'Proteínas', ' g', 'bg-p')}
        ${macroLine(r, 3, 'Grasas', ' g', 'bg-g')}
      </ul>` : ''}
  </div>`;
/* ── lo que sale ── */
/** Cómo quedan los macros con las kcal nuevas. @param {Review} r */
const newMacros = r => html`
  <div class="kq-new">
    ${[['Hidratos', 1, 'c-ctx'], ['Proteínas', 2, 'c-ptx'], ['Grasas', 3, 'c-gtx']].map(([name, i, color]) => html`
      <div>
        <small class="${color}">${name}</small>
        <b>${roundInt(r.plan[+i])} g</b>
        <small>${Math.abs(r.plan[+i] - r.targets[+i]) < 3 ? 'igual' : say `antes, ${roundInt(r.targets[+i])}`}</small>
      </div>`)}
  </div>`;
const needsBody = () => html`
  <div class="card kq-result">
    <h2>Completa tus datos</h2>
    <p>Con tu edad, tu altura y tu peso, la app calcula tus objetivos y, cada 15 días, mira si siguen siendo los que necesitas.</p>
    <button class="primary w-full" data-a="openBody">Ir a Datos biométricos</button>
  </div>`;
/** Qué hacer con las kcal, y por qué. @param {Review} r */
const resultCard = r => {
  const k = r.k;
  if (r.act == 'wait')
    return html`
      <div class="card kq-result">
        <h2>${r.days ? say `Día ${r.days + 1} de ${REVIEW_DAYS}` : 'Empieza hoy'}</h2>
        <div class="kq-days" aria-hidden="true">
          ${Array.from({ length: REVIEW_DAYS }, (_, i) => html`<i class="${i <= r.days ? 'on' : ''}"></i>`)}
        </div>
        <p>
          ${say `Tu próxima revisión será el ${longDay(dayPlus(kcalRecord().from, REVIEW_DAYS))}. Mientras, pésate dos o tres veces por semana y anota lo que comes.`}
        </p>
      </div>`;
  if (r.act == 'adjust')
    return html`
      <div class="card kq-result">
        <span class="kq-label">Propuesta</span>
        <div class="kq-kcal" role="img" aria-label="${say `De ${k} a ${r.next} kcal`}"><s>${k}</s><b>${r.next}</b><i>kcal</i></div>
        <p>${ADJUST[r.aim + 1][r.side > 0 ? 1 : 0]} ${macroHint(r)}</p>
        ${newMacros(r)}
      </div>`;
  const [title, text] = r.act == 'keep' ? KEEP[r.why](r, roundInt(Math.abs(r.food.avg[0] - k) / 10) * 10) : DATA[r.why](r);
  return html`
    <div class="card kq-result">
      <h2>${title}</h2>
      <p>${text} ${['good', 'small', 'water'].includes(r.why) ? macroHint(r) : ''}</p>
      ${r.act == 'keep' ? html`<div class="kq-kcal"><b>${k}</b><i>kcal al día, como hasta ahora</i></div>` : ''}
      ${r.why == 'none' || r.why == 'old' ? weighField() : ''}
      ${r.why == 'odd' ? html`<button class="w-full mt-8" data-a="weighReminderGo">Ir a Evolución del peso</button>` : ''}
    </div>`;
};
/** Las revisiones hechas: cómo acabó cada una. @type {Record<string, (x: KcalReviewDone) => string>} */
const DONE = {
  ok: x => say `Sin cambios: ${x.k} kcal`,
  set: x => say `De ${x.k} a ${x.n} kcal`,
  no: x => say `Seguiste con ${x.k} kcal (propuesta: ${x.n})`,
  skip: () => 'Sin hacer, por falta de datos',
  off: x => say `Ajuste quitado: de ${x.k} a ${x.n} kcal`
};
const pastReviews = () => {
  const list = kcalRecord().list.filter(x => DONE[x.a]);
  return list.length ? html`
    <div class="section-label">Revisiones anteriores</div>
    <div class="card setting-group">
      ${list.map(x => html`
        <div class="setting-row kq-past">
          <span class="setting-label pf-label">
            ${DONE[x.a](x)}
            <small>
              ${fmtDateShort(x.d, { day: 'numeric', month: 'long', year: 'numeric' })}
              ${x.a == 'skip' || x.a == 'off' ? '' : ' · ' + say `${signText(x.r)} kg por semana`}
            </small>
          </span>
        </div>`)}
    </div>` : '';
};
/* los botones de abajo; antes de tiempo no hay nada que decidir */
const reviewButtons = (/** @type {Review} */ r) => r.act == 'wait' ? '' : html`
  <div class="sticky-btn goals-actions">
    ${r.act == 'adjust' || tooThin(r) ? html`
      <button data-a="kcalReviewKeep">${say `Seguir con ${r.k} kcal`}</button>
      ${tooThin(r) ? html`<button class="primary" data-a="openMyNutrition">Cambiar de objetivo</button>` : html`<button class="primary" data-a="kcalReviewApply">${say `Cambiar a ${r.next} kcal`}</button>`}
    ` : r.act == 'keep' ? html`<button class="primary" data-a="kcalReviewKeep">${say `Seguir con ${r.k} kcal`}</button>` : html`<button data-a="kcalReviewSkip">Saltar esta revisión</button>`}
  </div>`;
const kcalReviewPage = () => {
  const r = kcalReviewNow();
  return html`
    <div id="kqp">
      ${pgHead('Revisión quincenal', pageBack)}
      ${r && r.days ? html`
        <p class="muted kq-dates">${say `Del ${longDay(r.food.days[0].k)} al ${longDay(r.food.days[r.days - 1].k)}`}</p>` : ''}
      ${r ? html`${resultCard(r)}${r.why == 'none' ? '' : weightCheck(r)}${r.days ? foodCheck(r) : ''}` : needsBody()}
      ${pastReviews()}
      ${r && spendFix() && !S.nutritionGoals.man ? html`
        <button class="kq-off" data-a="kcalReviewOffAsk">Quitar el ajuste de mis revisiones</button>` : ''}
      <p class="muted kq-foot">
        Cada revisión corrige la mitad de la diferencia, y como mucho un 10 %: en 15 días el peso también sube y baja por el agua. Es solo una propuesta: antes de cambiar lo que comes, consulta a un nutricionista o a otro profesional.
      </p>
      <div class="h-120"></div>
      ${r ? reviewButtons(r) : ''}
    </div>`;
};
/* tras apuntar el peso, la página se pinta otra vez cambiando solo lo distinto: se conserva el sitio */
const repaintReview = () => {
  const p = $('#sh .sheet');
  if (!p || !$('#kqp'))
    return;
  morph(p, kcalReviewPage());
  sheetDialog(p, 0);
};
const leaveReview = () => pageBack ? A[pageBack]() : A.closeSheet();
/** Acaba la revisión: la apunta, guarda y vuelve. @param {string} a @param {number} k @param {Review} r @param {number} [n] */
const endReview = (a, k, r, n = k) => {
  nextFortnight({ a, k, n, r: r.weight.rate });
  saveState();
  leaveReview();
  R();
  toast(say `${a == 'set' ? say `Ahora, ${n} kcal al día.` : 'Hecho.'} Próxima revisión, el ${longDay(dayPlus(dayKey(new Date()), REVIEW_DAYS))}`);
};
/* — manejadores (registro A) — */
A.openKcalReview = () => {
  pageBack = $('#mny') ? 'openMyNutrition' : '';
  fullPage(kcalReviewPage());
};
/* el peso de hoy, como en Evolución del peso (dashboard/weight, A.weightAdd): uno por día, y el del perfil pasa a ser ese */
A.kcalReviewWeigh = () => {
  const e = $('#kqw');
  const w = e ? Math.round(typedNum(e.value) * 100) / 100 : NaN;
  if (!(w >= 30 && w <= 300)) {
    toast('Escribe tu peso en kg (entre 30 y 300)');
    return;
  }
  const d = dayKey(new Date());
  S.weightLog = (S.weightLog || []).filter(p => p.d != d).concat({ d, w });
  S.biometrics.w = w;
  applyDiet();
  saveState('core');
  e.blur();
  R();
  repaintReview();
};
/* las kcal nuevas: se corrige el gasto y el plan sale de él (nutrition/diet, applyDiet); con las kcal a mano, además se cambian ellas */
A.kcalReviewApply = () => {
  const r = kcalReviewNow();
  if (!r || r.act != 'adjust')
    return repaintReview();
  const k = r.k;
  setSpendFix(r.fix);
  if (S.nutritionGoals.man)
    S.nutritionGoals.k = r.next;
  else
    applyDiet();
  return endReview('set', k, r, S.nutritionGoals.k);
};
A.kcalReviewKeep = () => {
  const r = kcalReviewNow();
  if (!r || r.act == 'wait' || r.act == 'data')
    return repaintReview();
  return endReview(r.act == 'adjust' ? 'no' : 'ok', r.k, r, r.next);
};
A.kcalReviewSkip = () => {
  const r = kcalReviewNow();
  if (!r || r.act != 'data')
    return repaintReview();
  return endReview('skip', r.k, r);
};
/* quitar lo que corrigieron las revisiones: las kcal vuelven a ser las de la fórmula */
A.kcalReviewOffAsk = () => confirmDialog('¿Quitar el ajuste?', raw(say `Tus kcal volverán a salir solo de la fórmula, con tus datos y tu objetivo. Tus revisiones siguen apuntadas.`), 'kcalReviewOff', 'Quitar');
A.kcalReviewOff = () => {
  const k = S.nutritionGoals.k;
  setSpendFix(0);
  applyDiet();
  nextFortnight({ a: 'off', k, n: S.nutritionGoals.k, r: 0 });
  saveState();
  R();
  repaintReview();
};
