/* ═══ nutrition/v5/state ═══
   Nutrición V5 (solo en la versión de pruebas). Lo que recuerda la hoja «Añadir alimento» mientras está abierta (la pestaña, la
   comida de destino, lo buscado, la ficha abierta…), a qué comida va lo que se añade y lo que se guarda de la Librería en la
   cuenta: S.foodLib = { c: { <código físico>: { u, ok, rv, fp, at } } (la referencia y la comprobación de la etiqueta de cada
   código físico, el de la fila o el leído, con la huella de los datos que se confirmaron: catalog.confirmation), h: [{ c, n,
   u, g, at, v }] (los elegidos hace poco; v: 'g' si se eligió de una lista, 's' si se escaneó o escribió), p: [{ at, d, c, n,
   f }] (lo copiado sin poder comprobarlo en la Librería, para comprobarlo después: reuse.js), x: { <código físico>: { v: { <valor>: [el
   de la Librería, el de su etiqueta] }, at, r } } (los valores que ha corregido el usuario: fix.js, label.applyFix; y, en r, en qué va su revisión:
   nutrition/verificar/propuestas) }. Va con el resto de
   los datos privados de la cuenta (la parte core de S, en el móvil y en Firestore: users/{uid}/data/core, que solo lee y
   escribe su cuenta), nunca en Supabase. No guarda nada del catálogo ni de las búsquedas.
   Define: st, ui, bodyScroll, isOpen, LAST_ADD_MS, lastAdd, noteAdd, mealCount, mealLabel, mealOptions, mealWithCount, dayMeal, defaultMeal, setMeal, libData, HISTORY_KEEP, CONFIRM_KEEP, confirmationOf, rememberConf, rememberPick, fixesNow, fixEntry, fixOf, reviewOf, keepEntry, rememberFix, setReview, kcalNow, NUM_FORMATS, fmtNum, fmtVal, nutriScale, PATHS, ico
*/
import { S, addState, nutriDate, saveState, setAddState } from '../../core/state.js';
import { LOCALE, dayKey } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { mealName } from '../home.js';
import { html, raw } from '../../core/html.js';
import { verifiedOf } from '../verificar/verificados.js';
import { unpackLabel } from './label.js';
/** La hoja: tab ('foods' Alimentos, 'lib' Librería, 'new' Nuevo, 'dishes' Platos guardados), view ('' las pestañas, 'pick' un
    alimento de Alimentos, 'detail' una ficha de la Librería o del escáner, 'save' guardar plato, 'scan' el escáner), meal (la
    comida de destino), fq (lo buscado en Alimentos), q y cat (lo buscado y la tarjeta abierta de la Librería), res (lo
    buscado y sus resultados), br (la lista de la categoría abierta: sus páginas ya cargadas y el cursor de la siguiente), item
    (la ficha abierta), scroll (dónde estaba la lista al abrir una ficha), rows (cuántas filas enseñaba la lista de Alimentos al
    abrir uno: sheet.js la enseña por tramos), saveMeal (la comida que se guarda como plato) y busy (anotando: un segundo toque no
    anota otra vez).
    @type {Record<string, any>} */
export const st = { tab: 'foods', view: '', meal: 0, fq: '', q: '', cat: '', res: null, br: null, item: null, scroll: 0, rows: 0, saveMeal: 0, busy: false };
/** Lo que pinta: lo pone sheet.js (así los demás módulos no lo importan). paint(keep): la hoja entera (cabecera y contenido);
    con `keep`, si enseña lo mismo que antes (la misma ficha, la misma pestaña), el contenido se queda donde estaba en vez de
    volver arriba; results: solo los resultados de la Librería; reopen(tab, meal): abre otra vez la hoja en esa pestaña, sin la
    animación de abrirse (tras una acción de siempre que la cierra).
    @type {{ paint: (keep?: boolean) => void, results: () => void, reopen: (tab: string, meal: number) => void }} */
export const ui = { paint: () => {
  }, results: () => {
  }, reopen: () => {
  } };
/** Dónde está el contenido de la hoja (lo que se desplaza: la cabecera no se mueve); con `y`, lo lleva ahí. Devuelve dónde
    estaba. @param {number} [y] */
export const bodyScroll = y => {
  const b = document.getElementById('n5body');
  const was = b ? b.scrollTop : 0;
  if (b && y != null)
    b.scrollTop = y;
  return was;
};
/** ¿Está abierta la hoja V5? (sheet.js la abre; una acción de siempre que la cierra, o que pone otra, la quita) */
export const isOpen = () => !!document.querySelector('#sh .n5-sheet');
/** Durante cuánto se sigue proponiendo la comida de lo último añadido (ms). */
const LAST_ADD_MS = 30 * 6e4;
/* la comida y el día de lo último añadido desde la hoja, y cuándo (solo en memoria: al recargar, se olvida) */
let lastAdd = { meal: -1, day: '', at: 0 };
/** Apunta a qué comida se acaba de añadir algo (o de guardar un plato). @param {number} meal */
export const noteAdd = meal => {
  lastAdd = { meal, day: dayKey(nutriDate()), at: Date.now() };
};
/** Cuántas comidas tiene el día (los objetivos de Nutrición). */
export const mealCount = () => Math.max(1, Math.min(12, Math.round(+(S.nutritionGoals && S.nutritionGoals.n) || 1)));
/** El nombre de la comida `i` (Desayuno, Comida…). @param {number} i */
export const mealLabel = i => mealName(i, mealCount());
/** Las opciones de un selector de comida, con `sel` elegida; con `counts`, cuántos alimentos lleva cada una.
    @param {number} sel @param {boolean} [counts] */
export const mealOptions = (sel, counts) => Array.from({ length: mealCount() }, (_, i) => {
  /* cuántos alimentos lleva cada comida solo se mira si se van a enseñar */
  const label = counts ? mealWithCount(mealLabel(i), dayMeal(i).length) : mealLabel(i);
  return html`<option value="${raw(i)}"${raw(i == sel ? ' selected' : '')}>${label}</option>`;
}).join('');
/* «Comida · 2 alimentos» (o «vacía») */
const mealWithCount = (/** @type {string} */ name, /** @type {number} */ n) => name + ' · ' + (n ? n + ' ' + tr(n == 1 ? 'alimento' : 'alimentos') : tr('vacía'));
/** Los alimentos anotados en la comida `i` del día que enseña Nutrición. @param {number} i */
export const dayMeal = i => {
  const l = (S.meals[dayKey(nutriDate())] || {})[i];
  return Array.isArray(l) ? l.filter(x => x && typeof x.n == 'string') : [];
};
/** A qué comida va lo que se añade al abrir la hoja sin una comida elegida (desde el botón +): la de lo último que se añadió
    desde la hoja si fue hace menos de 30 minutos en este mismo día (se sigue con esa comida); si no, la primera del día que
    aún está vacía; si ninguna lo está, la última. Se ve y se cambia en «Añadir a» antes de añadir nada. */
export const defaultMeal = () => {
  const n = mealCount();
  if (lastAdd.meal >= 0 && lastAdd.meal < n && lastAdd.day == dayKey(nutriDate()) && Date.now() - lastAdd.at < LAST_ADD_MS)
    return lastAdd.meal;
  for (let i = 0; i < n; i++)
    if (!dayMeal(i).length)
      return i;
  return n - 1;
};
/** Elige la comida de destino: la de la hoja y la de addState, que usan las acciones de siempre (añadir un alimento de la
    lista, un habitual, la comida de ayer, un plato). @param {number} i */
export const setMeal = i => {
  st.meal = Math.max(0, Math.min(mealCount() - 1, Math.round(+i) || 0));
  if (addState)
    addState.m = st.meal;
  else
    setAddState({ m: st.meal, tab: 0 });
};
/** S.foodLib, creado si aún no está (o si lo guardado no tiene su forma). */
export const libData = () => {
  /** @type {any} */
  const d = S.foodLib && typeof S.foodLib == 'object' && !Array.isArray(S.foodLib) ? S.foodLib : {};
  if (!d.c || typeof d.c != 'object' || Array.isArray(d.c))
    d.c = {};
  if (!Array.isArray(d.h))
    d.h = [];
  S.foodLib = d;
  return d;
};
/** Cuántos elegidos y cuántos códigos se guardan como mucho. */
const HISTORY_KEEP = 30;
const CONFIRM_KEEP = 300;
/** Lo que confirmó el usuario de ese código físico, o null. @param {string} code */
export const confirmationOf = code => {
  const d = S.foodLib && S.foodLib.c;
  const c = d && typeof d == 'object' && Object.prototype.hasOwnProperty.call(d, code) ? d[code] : null;
  return c && typeof c == 'object' ? c : null;
};
/** Apunta lo que ha confirmado de ese código (catalog.confirmation). Por encima del tope, fuera las más antiguas (por su `at`, no por el orden de las
    claves: un código de 8 cifras sin ceros delante es una clave numérica, y JavaScript las pone siempre primero). @param {string} code  el código físico
    @param {Record<string, any>} conf */
export const rememberConf = (code, conf) => {
  const { c } = libData();
  c[code] = conf;
  const ks = Object.keys(c);
  if (ks.length > CONFIRM_KEEP)
    ks.sort((a, b) => (+(c[a] && c[a].at) || 0) - (+(c[b] && c[b].at) || 0)).slice(0, ks.length - CONFIRM_KEEP).forEach(k => delete c[k]);
};
/** Apunta lo anotado: la confirmación de su código y, el primero, en los elegidos hace poco (sin repetirse).
    @param {string} code  el código físico (el de la fila, o el leído)
    @param {Record<string, any>} conf
    @param {{ n: string, u: string, g: number, v: string }} pick */
export const rememberPick = (code, conf, pick) => {
  rememberConf(code, conf);
  const d = libData();
  d.h = [{ c: code, n: pick.n, u: pick.u, g: pick.g, at: conf.at, v: pick.v }].concat(d.h.filter((/** @type {any} */ x) => x && x.c != code)).slice(0, HISTORY_KEEP);
};
/** Lo que hay de cada código que ha corregido o ha pedido revisar: { <código>: { v, at, r } }. @returns {Record<string, any>} */
export const fixesNow = () => {
  const x = S.foodLib && S.foodLib.x;
  return x && typeof x == 'object' && !Array.isArray(x) ? x : {};
};
const fixEntry = (/** @type {string} */ code) => {
  const x = fixesNow();
  return Object.prototype.hasOwnProperty.call(x, code) && x[code] && typeof x[code] == 'object' ? x[code] : null;
};
/** Los valores que ha corregido el usuario en ese código físico (label.applyFix), o null. @param {string} code */
export const fixOf = code => {
  const x = fixEntry(code);
  return x && x.v && typeof x.v == 'object' ? x.v : null;
};
/** En qué va la revisión de ese código (nutrition/verificar/propuestas), o null si no hay ninguna. @param {string} code */
export const reviewOf = code => {
  const x = fixEntry(code);
  return x && x.r && typeof x.r == 'object' ? x.r : null;
};
/* guarda lo de ese código o, sin nada, lo quita. Por encima del tope, fuera las más antiguas */
const keepEntry = (/** @type {string} */ code, /** @type {any} */ entry) => {
  const d = libData();
  const x = fixesNow();
  delete x[code];
  if (entry)
    x[code] = { ...entry, at: Date.now() };
  const ks = Object.keys(x).sort((a, b) => (+(x[b] && x[b].at) || 0) - (+(x[a] && x[a].at) || 0));
  ks.slice(CONFIRM_KEEP).forEach(k => delete x[k]);
  d.x = x;
  saveState('core');
};
/** Guarda lo que ha corregido en ese código (`fix`: label.fixFrom) o, con null, lo quita, con su revisión. @param {string} code
    @param {Record<string, (number | null)[]> | null} fix */
export const rememberFix = (code, fix) => keepEntry(code, fix && { v: fix });
/** Guarda en qué va la revisión de ese código o, con null, la quita (lo corregido se queda). @param {string} code @param {any} r */
export const setReview = (code, r) => {
  const v = fixOf(code);
  keepEntry(code, r || v ? { ...(v ? { v } : {}), ...(r ? { r } : {}) } : null);
};
/** Las kcal de una fila de una lista de la Librería: las verificadas (nutrition/verificar) o, si no lo está, las que haya corregido el usuario, si las de la
    Librería siguen siendo las de entonces. @param {{ code: string, kcal: number | null }} row */
export const kcalNow = row => {
  const r = verifiedOf(row.code);
  if (r)
    return unpackLabel(r).kcal;
  const k = (fixOf(row.code) || {}).kcal;
  return Array.isArray(k) && k[0] === (row.kcal == null ? null : Math.round(row.kcal * 10)) ? k[1] == null ? null : k[1] / 10 : row.kcal;
};
/* un formateador de números por cada tope de decimales, creado la primera vez que hace falta: toLocaleString crea uno en cada
   llamada, y una ficha o una lista piden decenas de números cada vez que se pintan */
/** @type {Map<number, Intl.NumberFormat>} */
const NUM_FORMATS = new Map();
/** Un número para enseñarlo, en el formato del idioma de la app: con `d` decimales como mucho (1 si no se dice).
    @param {number} v @param {number} [d] */
export const fmtNum = (v, d = 1) => {
  let f = NUM_FORMATS.get(d);
  if (!f)
    NUM_FORMATS.set(d, f = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: d }));
  return f.format(+v || 0);
};
/** Un valor con su unidad, para enseñarlo: redondeado solo aquí (las kcal sin decimales; lo grande, sin decimales; lo pequeño,
    con uno o dos); sin dato, «—» (no es cero). @param {number | null | undefined} v @param {string} u */
export const fmtVal = (v, u) => v == null || !isFinite(v) ? '—' : fmtNum(v, u == 'kcal' || v >= 100 ? 0 : v >= 1 ? 1 : 2) + ' ' + u;
/** El Nutri-Score con sus cinco letras y la de `v` destacada (como en la ficha de siempre: nutrition/add), o '' si no lo hay.
    @param {any} v */
export const nutriScale = v => ['a', 'b', 'c', 'd', 'e'].includes(v) ? html`
  <div class="nutri-score-scale" role="img" aria-label="${say `Nutri-Score ${v.toUpperCase()}`}">
    <span>Nutri-Score</span>
    ${['a', 'b', 'c', 'd', 'e'].map(x => html`<i class="ns-${x}${x == v ? ' on' : ''}">${x.toUpperCase()}</i>`)}
  </div>` : '';
/* los iconos del diseño V5 (los de su prototipo): más, marcador, escáner, lupa y las flechas */
const PATHS = { plus: '<path d="M12 4v16M4 12h16"/>', bookmark: '<path d="M6 3h12v18l-6-5-6 5Z" fill="currentColor" stroke="none"/>', scan: '<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5M6 7v10M9 7v10M12 7v10M16 7v10M18 7v10"/>', search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>', next: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>' };
/** Un icono del diseño V5, de `s` px y trazo `w`. @param {keyof PATHS} n @param {number} s @param {number} [w] */
export const ico = (n, s, w = 1.8) => html`
  <svg viewBox="0 0 24 24" width="${raw(s)}" height="${raw(s)}" fill="none" stroke="currentColor" stroke-width="${raw(w)}"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${raw(PATHS[n])}</svg>`;
