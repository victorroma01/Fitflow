/* ═══ nutrition/v5/sheet ═══
   Nutrición V5 (solo en la versión de pruebas). La hoja «Añadir alimento» del diseño V5: tirador, «Añadir a» (la comida de
   destino, entre las del usuario, y el día si no es hoy) y cuatro pestañas, Alimentos | Librería | Nuevo | Platos guardados,
   con la cabecera fija y el contenido que se desplaza. Es la hoja de siempre (core/ui sheet): su fondo, «Cerrar», «atrás»,
   deslizar para cerrar y el foco funcionan igual.
   Alimentos usa lo de siempre (nutrition/add y nutrition/templates): los habituales y la comida de ayer con un toque, la lista
   con sus grupos y su buscador, «Mis alimentos» con su borrado, los gramos y «Añadir», que guardan y cierran como siempre. Aquí
   solo cambia cómo se ven y que, al elegir un alimento, la hoja no se cambia por la de antes (los envoltorios del final: fuera
   de esta hoja, cada acción hace lo de siempre). Nuevo es el formulario de siempre, que además dice qué falta o qué no vale.
   Define: N5_TABS, TITLES, lastView, shell, closeBtn, dayNote, destRow, head, foodsTab, pickView, NEW_FIELDS, newTab, body, focusKey, refocus, after, keepFoodQuery, paint, paintBody, openSheet  · acciones/registros: 6
*/
import { S, addState, nutriDate, nutriDayOffset, saveState, setAddState } from '../../core/state.js';
import { $, clampNum, fmtDate, typedNum } from '../../core/util.js';
import { A, C, U } from '../../core/registry.js';
import { sheet } from '../../core/ui.js';
import { applyStyles } from '../../core/dynstyle.js';
import { html, raw } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { habitsCard } from '../templates.js';
import { ADD_HOOKS, groupNames } from '../add.js';
import { bodyScroll, defaultMeal, fmtVal, ico, isOpen, mealLabel, mealOptions, noteAdd, nutriScale, setMeal, st, ui } from './state.js';
import { libraryAbort, libraryDetail, libraryTab } from './library.js';
import { warmLibrary } from './api.js';
import { dishesTab, prepareSave, saveView } from './dishes.js';
import { scanStart, scanStop, scanView } from './scan.js';
/** Las pestañas, en el orden del diseño. */
const N5_TABS = [['foods', 'Alimentos'], ['lib', 'Librería'], ['new', 'Nuevo'], ['dishes', 'Platos guardados']];
/** El nombre de la hoja para los lectores de pantalla, según lo que enseña. */
const TITLES = { '': 'Añadir alimento', pick: 'Añadir alimento', detail: 'Ficha del producto', save: 'Guardar plato', scan: 'Escanear código' };
/* lo que enseñaba la hoja la última vez que se pintó (al cambiar, el foco va al principio de lo nuevo) */
let lastView = '';
/* la hoja: su título (oculto), el tirador, la cabecera y el contenido; los rellena paint */
const shell = () => html`
  <h2 id="n5t" class="visually-hidden">Añadir alimento</h2>
  <button class="n5-handle" data-a="closeSheet" aria-label="Cerrar panel"></button>
  <div class="n5-head"></div>
  <div class="n5-body" id="n5body"></div>`;
const closeBtn = () => html`<button class="n5-close" data-a="closeSheet" aria-label="Cerrar">${ico('close', 20, 2)}</button>`;
/* el día al que se añade, si no es hoy (el que enseña Nutrición, como al añadir desde una comida) */
const dayNote = () => nutriDayOffset ? html`<span class="n5-day">${fmtDate(nutriDate(), { day: 'numeric', month: 'short' })}</span>` : '';
/* «Añadir a [comida]», el día si no es hoy y «Cerrar» */
const destRow = () => html`
  <div class="n5-dest">
    <label for="n5meal">Añadir a</label>
    <select id="n5meal" data-c="n5Meal">${raw(mealOptions(st.meal))}</select>
    ${dayNote()}
    ${closeBtn()}
  </div>`;
/* la cabecera fija: en las pestañas, «Añadir a» y las pestañas; en una ficha, «Añadir a» y «Volver»; al guardar un plato y en el
   escáner, su título y «Cerrar» */
const head = () => {
  if (st.view == 'save' || st.view == 'scan')
    return html`
      <div class="n5-titlebar"><h3 class="n5-title">${st.view == 'save' ? 'Guardar plato' : 'Escanear código'}</h3>${closeBtn()}</div>`;
  if (st.view == 'pick')
    return html`${destRow()}<button class="n5-back" data-back data-a="n5PickBack">${ico('back', 18)}<span>Volver</span></button>`;
  if (st.view == 'detail')
    return html`
      ${destRow()}
      <button class="n5-back" data-back data-a="n5Back">
        ${ico('back', 18)}
        <span>${st.item && st.item.from == 'scan' ? 'Escanear otro' : 'Volver'}</span>
      </button>`;
  return html`
    ${destRow()}
    <div class="n5-tabs" role="tablist" aria-label="Qué añadir">
      ${N5_TABS.map(t => html`
        <button role="tab" aria-selected="${st.tab == t[0] ? 'true' : 'false'}" aria-controls="n5body" class="${st.tab == t[0] ? 'on' : ''}"
            data-a="n5Tab" data-v="${t[0]}">${t[1]}</button>`)}
    </div>`;
};
/* Alimentos: los habituales (y la comida de ayer), el buscador, los grupos y la lista (la de siempre: la pinta U.foodSearch) */
const foodsTab = () => {
  const cat = addState && addState.cat >= 0 ? addState.cat : -1;
  return html`
    ${raw(habitsCard(st.meal))}
    <div class="n5-search">
      ${ico('search', 18)}
      <input type="search" enterkeyhint="search" autocomplete="off" placeholder="Buscar alimento" aria-label="Buscar alimento"
          data-u="foodSearch" value="${st.fq}">
    </div>
    <div class="food-groups" role="group" aria-label="Grupos de alimentos">
      ${[-1].concat(groupNames().map((x, i) => i)).map(i => html`
        <button class="chip${cat == i ? ' on' : ''}" data-a="foodGroup" data-i="${i}">${i < 0 ? 'Todos' : groupNames()[i]}</button>`)}
    </div>
    <div id="rs" class="n5-foods"></div>`;
};
/* un alimento de la lista: su nombre, su Nutri-Score, los gramos (#gr) y lo que lleva (#pv), y «Añadir» (A.addFood) */
const pickView = () => {
  const f = addState && addState.pick;
  if (!f)
    return '';
  return html`
    <h2 class="n5-title n5-food-name">${f.n}</h2>
    ${nutriScale(f.ns)}
    <label class="n5-field" for="gr">Gramos</label>
    <input id="gr" type="text" inputmode="decimal" autocomplete="off" value="${st.grams}" data-u="n5Grams" data-enter="n5AddFood">
    <div id="pv" class="n5-card n5-preview" aria-live="polite"></div>
    <button class="primary w-full" data-a="n5AddFood">${say `Añadir a ${mealLabel(st.meal)}`}</button>`;
};
/* el formulario de siempre (nutrition/add): nombre y, por 100 g, kcal (de 0 a 900) y el resto (de 0 a 100 g) */
const NEW_FIELDS = [['Kcal', 'k', 900], ['Hidratos g', 'c', 100], ['Proteínas g', 'p', 100], ['Grasas g', 'f', 100], ['Fibra g', 'fi', 100], ['Sal g', 's', 100]];
const newTab = () => html`
  <p class="n5-note">Se guarda en «Mis alimentos», solo en tu cuenta. Los valores van por 100 g; lo que dejes vacío cuenta como 0.</p>
  <label class="n5-field" for="n0">Nombre</label>
  <input id="n0" maxlength="80" autocomplete="off">
  ${NEW_FIELDS.map(x => html`
    <label class="n5-field" for="n_${x[1]}">${raw(x[0])} (por 100 g)</label>
    <input id="n_${x[1]}" type="text" inputmode="decimal" autocomplete="off" data-enter="n5NewSave">`)}
  <p id="n5newmsg" class="n5-msg n5-err" role="alert" hidden></p>
  <button class="primary w-full" data-a="n5NewSave">Guardar alimento</button>`;
/* el contenido, según lo que se enseña */
const body = () => st.view == 'pick' ? pickView() : st.view == 'detail' ? libraryDetail() : st.view == 'save' ? saveView() : st.view == 'scan' ? scanView() : st.tab == 'lib' ? libraryTab() : st.tab == 'new' ? newTab() : st.tab == 'dishes' ? dishesTab() : foodsTab();
/* lo que tenía el foco dentro de la hoja, para devolvérselo al que lo sustituye al volver a pintar */
const focusKey = () => {
  const a = /** @type {HTMLElement | null} */ (document.activeElement);
  if (!a || !a.closest || !a.closest('#sh .n5-sheet'))
    return '';
  if (a.id)
    return '#' + CSS.escape(a.id);
  const d = a.dataset || {};
  return d.a ? '[data-a="' + CSS.escape(d.a) + '"]' + (d.v != null ? '[data-v="' + CSS.escape(d.v) + '"]' : '') + (d.i != null ? '[data-i="' + CSS.escape(d.i) + '"]' : '') : '#n5body';
};
/** @param {string} k */
const refocus = k => {
  const s = /** @type {HTMLElement | null} */ (document.querySelector('#sh .n5-sheet'));
  if (!s || !k)
    return;
  const e = /** @type {HTMLElement | null} */ (s.querySelector(k));
  if (e && e.id != 'n5body')
    e.focus({ preventScroll: true });
  else
    s.focus({ preventScroll: true });
};
/* lo que hay que hacer al pintar: la lista de Alimentos, lo que llevan los gramos escritos y la cámara del escáner; y, con la
   Librería o el escáner a la vista, despertar la API si lleva un rato sin consultas (api.js: warmLibrary) */
const after = () => {
  if (st.view == '' && st.tab == 'lib' || st.view == 'scan')
    warmLibrary();
  if (st.view == '' && st.tab == 'foods')
    U.foodSearch(st.fq);
  if (st.view == 'pick')
    U.n5Grams(st.grams);
  if (st.view == 'scan')
    scanStart();
};
/* lo buscado en Alimentos, que se recuerda al cambiar de pestaña o de comida (el buscador es el de siempre: U.foodSearch) */
const keepFoodQuery = () => {
  const e = /** @type {HTMLInputElement | null} */ (document.querySelector('#n5body input[data-u="foodSearch"]'));
  if (e)
    st.fq = e.value.slice(0, 80);
};
/** Pinta la hoja entera (cabecera y contenido). */
const paint = () => {
  const s = /** @type {HTMLElement | null} */ (document.querySelector('#sh .n5-sheet'));
  if (!s)
    return;
  keepFoodQuery();
  const changed = st.view != lastView;
  lastView = st.view;
  const k = changed ? '' : focusKey();
  scanStop();
  const t = s.querySelector('#n5t');
  if (t)
    t.textContent = tr(TITLES[ /** @type {keyof TITLES} */(st.view)] || TITLES['']);
  s.setAttribute('aria-labelledby', 'n5t');
  /** @type {HTMLElement} */ (s.querySelector('.n5-head')).innerHTML = head();
  const b = /** @type {HTMLElement} */ (s.querySelector('#n5body'));
  b.innerHTML = body();
  b.scrollTop = 0;
  applyStyles(s);
  after();
  if (changed) {
    /* al pasar a otra cosa (una ficha, el escáner…), el foco va a su «Volver» o a la hoja: no se queda en lo que ya no está */
    const back = /** @type {HTMLElement | null} */ (s.querySelector('[data-back]'));
    if (s.contains(document.activeElement) || document.activeElement == document.body)
      (back || s).focus({ preventScroll: true });
  }
  else
    refocus(k);
};
ui.paint = paint;
/** Pinta solo el contenido (al cambiar la comida de destino: el selector sigue con el foco). */
const paintBody = () => {
  const b = document.getElementById('n5body');
  if (!b)
    return;
  const y = b.scrollTop;
  keepFoodQuery();
  scanStop();
  b.innerHTML = body();
  applyStyles(b);
  after();
  b.scrollTop = y;
};
/** Abre la hoja en la pestaña `tab` (o en `view`: 'save', 'scan'), para la comida `meal` (sin ella, la que propone
    state.defaultMeal). Con `still`, sin la animación de abrirse (al volver a abrirla justo después de que una acción de siempre
    la cerrara). @param {string} tab @param {number | null} [meal] @param {string} [view] @param {boolean} [still] */
export const openSheet = (tab, meal = null, view = '', still = false) => {
  libraryAbort();
  scanStop();
  Object.assign(st, { tab: N5_TABS.some(t => t[0] == tab) ? tab : 'foods', view, fq: '', q: '', cat: '', res: null, br: null, item: null, scroll: 0, busy: false, grams: '100' });
  setAddState({ m: 0, tab: 0 });
  setMeal(meal == null ? defaultMeal() : meal);
  if (view == 'save')
    prepareSave(meal);
  lastView = view;
  sheet(shell());
  const p = $('#sh .sheet');
  const bd = $('#sh .backdrop');
  if (p)
    p.classList.add('n5-sheet');
  if (bd)
    bd.classList.add('n5-backdrop');
  if (still) {
    if (p)
      p.classList.add('n5-still');
    if (bd)
      bd.classList.add('n5-still');
  }
  paint();
};
ui.reopen = (tab, meal) => openSheet(tab, meal, '', true);
/* — manejadores (registros A / C / U) — */
A.n5Tab = (i, b) => {
  const t = b.dataset.v;
  if (!N5_TABS.some(x => x[0] == t))
    return;
  st.tab = t;
  st.view = '';
  st.item = null;
  if (addState)
    addState.pick = null;
  paint();
};
C.n5Meal = e => {
  setMeal(+e.value);
  paintBody();
};
A.n5PickBack = () => {
  if (addState)
    addState.pick = null;
  st.view = '';
  paint();
  bodyScroll(st.scroll);
};
/* Nuevo: lo mismo que «Guardar alimento» de siempre (nutrition/add, A.newFoodSave), pero dice qué falta o qué no vale en vez de
   no hacer nada o guardar un 0; al guardarlo, se ve en Alimentos */
A.n5NewSave = () => {
  const msg = $('#n5newmsg');
  /** @param {string} t @param {string} id */
  const fail = (t, id) => {
    if (msg) {
      msg.textContent = t;
      msg.hidden = false;
    }
    const e = $('#' + id);
    if (e)
      e.focus();
  };
  const n = String(($('#n0') || {}).value || '').trim().slice(0, 80);
  if (!n)
    return fail(tr('Escribe el nombre del alimento.'), 'n0');
  const v = [];
  for (const [label, id, max] of NEW_FIELDS) {
    const raw0 = String(($('#n_' + id) || {}).value || '').trim();
    const x = raw0 === '' ? 0 : typedNum(raw0);
    if (!(x >= 0 && x <= +max))
      return fail(say `${tr(String(label))}: escribe un número de 0 a ${max}.`, 'n_' + id);
    v.push(x);
  }
  if (v[1] + v[2] + v[3] > 100.5)
    return fail(tr('Hidratos, proteínas y grasas no pueden sumar más de 100 g por 100 g.'), 'n_c');
  S.myFoods = S.myFoods || [];
  S.myFoods.push({ n, b: v.map(x => clampNum(x, 0, 900, 0)) });
  saveState('core');
  toast(say `Guardado en Mis alimentos: ${n}`);
  st.tab = 'foods';
  st.fq = n;
  if (addState)
    addState.cat = -1;
  paint();
};
/* — lo de siempre de «Añadir alimento», en esta hoja —
   Elegir un alimento de la lista (A.pickFood, nutrition/add) pinta su ficha aquí, por su enganche (ADD_HOOKS.pick); los gramos
   y «Añadir» son los de siempre (A.addFood lee #gr y addState.pick, lo pone en los habituales y cierra la hoja), y aquí se
   dice a qué comida ha ido. */
ADD_HOOKS.pick = () => {
  if (!isOpen() || !addState || !addState.pick)
    return false;
  st.scroll = bodyScroll();
  st.grams = '100';
  st.view = 'pick';
  paint();
  return true;
};
/* lo que llevan los gramos escritos: kcal y macros con sus colores; si la cantidad no vale, cuánto se añadiría (lo de siempre:
   100 g, nutrition/add typedGrams) */
U.n5Grams = v => {
  st.grams = String(v == null ? '' : v).slice(0, 12);
  const e = $('#pv');
  const f = addState && addState.pick;
  if (!e || !f || !Array.isArray(f.b))
    return;
  const typed = typedNum(v);
  const g = clampNum(typed, 0.1, 5000, 100);
  const t = [0, 1, 2, 3, 4, 5].map(j => (+f.b[j] || 0) * g / 100);
  e.innerHTML = html`
    <div class="n5-pv-kcal">${fmtVal(t[0], 'kcal')}</div>
    <div class="n5-pv-macros">
      <span class="c-ctx">${say `Hidratos ${fmtVal(t[1], 'g')}`}</span>
      <span class="c-ptx">${say `Proteínas ${fmtVal(t[2], 'g')}`}</span>
      <span class="c-gtx">${say `Grasas ${fmtVal(t[3], 'g')}`}</span>
    </div>
    <small class="n5-note">${say `Fibra ${fmtVal(t[4], 'g')} · Sal ${fmtVal(t[5], 'g')}`}</small>
    ${g !== typed ? html`<p class="n5-msg n5-warn">${say `Escribe de 0,1 a 5000 g. Si no, se añaden ${fmtVal(g, 'g')}.`}</p>` : ''}`;
};
/* «Añadir»: lo de siempre (que antes mira su código en la Librería si lo tiene: reuse.js) y, si se ha añadido (la hoja se ha
   cerrado), a qué comida */
A.n5AddFood = async () => {
  const f = addState && addState.pick;
  const m = st.meal;
  await A.addFood();
  if (f && !isOpen()) {
    noteAdd(m);
    /* con el nombre con el que se ha anotado (reuse.js puede haber quitado de él un dato de contacto: entonces lo anotado es una
       copia, y lo guardado en «Mis alimentos» no se toca) */
    toast(say `Añadido a ${mealLabel(m)}: ${tr((addState && addState.pick || f).n)}`);
  }
};
/* un habitual o la comida de ayer (habitsCard, nutrition/templates), con un toque: lo hace su acción de siempre, que lo añade a
   addState.m y cierra la hoja; aquí, antes de ella, se apunta la comida y, después, se dice a cuál ha ido */
document.addEventListener('click', e => {
  const b = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-a="frequentAdd"],[data-a="copyYesterday"]') : null);
  if (!b || !b.closest('#sh .n5-sheet'))
    return;
  const m = st.meal;
  const name = b.dataset.a == 'frequentAdd' ? String(b.dataset.n || '') : '';
  queueMicrotask(() => {
    if (isOpen())
      return;
    noteAdd(m);
    if (name)
      toast(say `Añadido a ${mealLabel(m)}: ${tr(name)}`);
  });
}, true);
