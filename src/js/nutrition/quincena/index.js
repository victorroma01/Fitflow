/* ═══ nutrition/quincena ═══
   Versión de pruebas (pedido el 02-01-2027): la revisión quincenal. Cada 15 días, con los pesajes y lo anotado, se mira si se va hacia el objetivo y si se cumplen las
   kcal y los macros, y se proponen kcal nuevas si hacen falta; se cambian solo si la persona quiere. Lo cuenta su README.md.
   Y, desde el mismo día, el mínimo de kcal de los objetivos para perder peso: 1200 en una mujer y 1500 en un hombre.
   Aquí, lo que va siempre cargado: cuándo toca, el gasto diario con lo que corrigieron las revisiones (nutrition/diet, tdee), el mínimo (applyDiet) y lo que sale en
   Nutrición y en «Mi nutrición». Las cuentas, en calculo.js; la página, en pagina.js, que se descarga al abrirla.
   Lo guardado: S.nutritionGoals.adj (la corrección) y S.kcalReview (la quincena en marcha y las revisiones hechas).
   Define: kcalHooks, isDate, PAST, CARD_DAYS, spendKey, spendFix, setSpendFix, spendNote, withMin, liftedKcal, minNote, goalKey, savedReview, firstDay, kcalRecord, nextFortnight, kcalReviewNow, cardLine
*/
import { energyNeeds } from '../../core/calc.js';
import { html } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { lazyAction } from '../../core/lazy.js';
import { nutriDayOffset, S, saveState } from '../../core/state.js';
import { dayKey, fmtDateShort, roundInt } from '../../core/util.js';
import { DIET_TYPES, applyDiet, dietIndex } from '../diet.js';
import { REVIEW_DAYS, dayPlus, daysBetween, kcalCheck, minKcal, planSpend } from './calculo.js';
const kcalHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** ¿Es una clave de día (AAAA-MM-DD) que existe? @param {any} v */
const isDate = v => /^\d{4}-\d\d-\d\d$/.test(v) && Date.parse(v) > 0;
/* las revisiones que se guardan: las de un año */
const PAST = 24;
/* la tarjeta de Nutrición, solo si se está anotando: con menos de cinco días de la quincena, sobraría */
const CARD_DAYS = 5;
/* ── el gasto, corregido ── */
/** Con qué datos se aprendió la corrección: con otro sexo, otra altura u otra actividad, la fórmula ya da otra cosa. */
const spendKey = () => [S.biometrics.sex == 'F' ? 'F' : 'M', +S.biometrics.h || 0, S.biometrics.act == null ? 1 : +S.biometrics.act].join('|');
/** Lo que las revisiones han corregido el gasto diario de la fórmula, en kcal al día (0 si nada). */
export const spendFix = () => {
  const a = S.nutritionGoals.adj;
  return a && a.s === spendKey() && Math.abs(+a.v) <= 2000 ? +a.v : 0;
};
/** Apunta la corrección `v`; con 0, la quita. @param {number} v */
export const setSpendFix = v => {
  if (v)
    S.nutritionGoals.adj = { v: Math.round(v * 10) / 10, s: spendKey() };
  else
    delete S.nutritionGoals.adj;
};
kcalHooks.kcalSpend = (/** @type {any} */ e) => e && spendFix() ? { ...e, td: e.td + spendFix() } : e;
/** Lo que se dice junto al gasto diario si las revisiones lo han corregido (en «Mi nutrición» y en Datos biométricos, que escribe los miles de otra forma: `write`); si no, nada.
    @param {(kcal: number) => string} [write] */
export const spendNote = (write = String) => {
  const e = spendFix() ? energyNeeds(S.biometrics) : 0;
  return e ? html` ${say `Lo han ajustado tus revisiones quincenales: la fórmula da ${write(roundInt(e.td))}.`}` : '';
};
/* ── el mínimo de kcal ── */
/** El gasto del que salen las kcal del objetivo (nutrition/diet, applyDiet): `td` o, si con él quedan por debajo del mínimo, el que las deja en él. @param {number} td */
const withMin = td => planSpend(td, DIET_TYPES[dietIndex()], S.biometrics.sex);
kcalHooks.kcalPlanSpend = withMin;
/** Si el mínimo sube las kcal del objetivo, a cuántas; si no, 0 (también sin datos para calcularlas). */
const liftedKcal = () => {
  const e = energyNeeds(S.biometrics);
  const td = e ? e.td + spendFix() : 0;
  return withMin(td) > td ? roundInt(Math.min(td, minKcal(S.biometrics.sex))) : 0;
};
/** Lo que se dice en «Mi nutrición» si el mínimo ha subido las kcal: por qué no son menos. */
const minNote = () => {
  const k = S.nutritionGoals.man ? 0 : liftedKcal();
  const min = minKcal(S.biometrics.sex);
  return !k ? '' : html` ${k < min ? say `Ya gastas menos de ${min} kcal, así que no se resta nada: comer menos solo conviene con la supervisión de un profesional.` : say `Para perder peso, la app no baja de ${min} kcal: comer menos solo conviene con la supervisión de un profesional.`}`;
};
kcalHooks.kcalSpendNote = () => html`${spendNote()}${minNote()}`;
/** Al abrir la app y tras sincronizar (nutrition/diet, cleanGoals): una corrección dañada se quita; y las kcal se calculan otra vez si hay una buena o si han quedado por debajo del
    mínimo, por si las ha recalculado en un pesaje la app publicada, que no conoce ninguna de las dos cosas. @param {any} n */
kcalHooks.kcalClean = n => {
  const a = n.adj;
  if (a != null && (typeof a != 'object' || typeof a.s != 'string' || !(Math.abs(+a.v) <= 2000)))
    delete n.adj;
  if (S.biometrics && (spendFix() || n.k < liftedKcal()))
    applyDiet();
};
/* ── la quincena en marcha ── */
/** El objetivo de ahora: si cambia, la quincena empieza otra vez. */
const goalKey = () => S.nutritionGoals.man ? 'm' + S.nutritionGoals.k : 'p' + dietIndex() + '|' + spendKey();
/** Lo guardado, si vale (unos datos dañados no pueden romper Nutrición). @returns {KcalReview | null} */
const savedReview = () => {
  const r = S.kcalReview;
  if (!r || typeof r != 'object' || !isDate(r.from) || typeof r.sig != 'string')
    return null;
  const list = (Array.isArray(r.list) ? r.list : []).filter(x => x && isDate(x.d) && typeof x.a == 'string' && +x.k > 0).map(x => ({ d: x.d, a: x.a, k: +x.k, n: +x.n || 0, r: +x.r || 0 }));
  return { from: r.from, since: isDate(r.since) ? r.since : '', sig: r.sig, list };
};
/** El primer día con algo anotado (una comida o un pesaje), o hoy si no hay nada. @param {string} today */
const firstDay = today => Object.keys(S.meals).concat((S.weightLog || []).map(p => p.d)).filter(d => isDate(d) && d <= today).sort()[0] || today;
/** La quincena en marcha. La primera vez empieza el primer día con algo anotado, así que con 15 días de historial ya se puede hacer (y si es de hace menos de un mes, se entiende
    que ese día se empezó también con el objetivo); y si el objetivo ha cambiado desde la última vez que se miró, aquí o en otro móvil, empieza hoy. @returns {KcalReview} */
export const kcalRecord = () => {
  const today = dayKey(new Date());
  const r = savedReview();
  const sig = goalKey();
  if (r && r.sig == sig && r.from <= today)
    return r;
  const from = r ? today : firstDay(today);
  const now = { from, since: daysBetween(from, today) < 30 ? from : '', sig, list: r ? r.list : [] };
  S.kcalReview = now;
  saveState('core');
  return now;
};
/** Acaba la revisión: la apunta y empieza otra quincena, con el objetivo que haya quedado. @param {{ a: string, k: number, n: number, r: number }} done */
export const nextFortnight = done => {
  const today = dayKey(new Date());
  const r = savedReview();
  S.kcalReview = { from: today, since: r ? r.since : '', sig: goalKey(), list: [{ d: today, ...done, r: Math.round(done.r * 100) / 100 }, ...(r ? r.list : [])].slice(0, PAST) };
};
/** La revisión con los datos de ahora (calculo.js), o null si falta la edad, la altura o el peso. */
export const kcalReviewNow = () => {
  const bio = S.biometrics;
  const e = energyNeeds(bio);
  if (!e)
    return null;
  const r = kcalRecord();
  return kcalCheck({
    today: dayKey(new Date()), from: r.from, first: r.since == r.from, meals: S.meals, weights: S.weightLog || [], goals: S.nutritionGoals, diet: DIET_TYPES[dietIndex()],
    spend: { bm: e.bm, base: e.td, td: e.td + spendFix() }, w: +bio.w, h: +bio.h, sex: bio.sex
  });
};
/* ── en Nutrición y en «Mi nutrición» ── */
/** Lo que dice la tarjeta, según lo que haya salido. @param {string} act @param {string} why */
const cardLine = (act, why) => act == 'adjust' ? 'Tus kcal necesitan un ajuste' : act == 'keep' ? 'Ya puedes ver cómo vas' : why == 'days' ? 'Faltan días anotados' : 'Pésate para hacerla';
kcalHooks.kcalReviewCard = () => {
  if (nutriDayOffset || !energyNeeds(S.biometrics) || daysBetween(kcalRecord().from, dayKey(new Date())) < REVIEW_DAYS)
    return '';
  const r = kcalReviewNow();
  return r && r.food.logged >= CARD_DAYS ? html`
    <div class="card weigh-banner">
      <span class="weigh-icon">${icon('tgt', 24)}</span>
      <span><b>Revisión quincenal</b><small>${cardLine(r.act, r.why)}</small></span>
      <button class="primary" data-a="openKcalReview" aria-label="Ver la revisión quincenal">Ver</button>
    </div>` : '';
};
kcalHooks.kcalReviewRow = () => {
  if (!energyNeeds(S.biometrics))
    return '';
  const next = dayPlus(kcalRecord().from, REVIEW_DAYS);
  const due = next <= dayKey(new Date());
  return html`
    <button class="goals-row kq-row" data-a="openKcalReview">
      <span>Revisión quincenal</span>
      <span class="goals-value"><b class="${due ? 'c-at' : ''}">${due ? 'Ya toca' : fmtDateShort(next)}</b>${icon('chr', 16)}</span>
    </button>`;
};
lazyAction('quincena', () => import('./pagina.js'), ['openKcalReview']);
