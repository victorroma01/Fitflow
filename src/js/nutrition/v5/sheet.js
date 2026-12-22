/* ═══ nutrition/v5/sheet ═══
   Nutrición V5 (solo en la versión de pruebas). La hoja «Añadir alimento» del diseño V5: tirador, «Añadir a» (la comida de
   destino, entre las del usuario, y el día si no es hoy) y cuatro pestañas, Alimentos | Librería | Nuevo | Platos guardados,
   con la cabecera fija y el contenido que se desplaza. Es la hoja de siempre (core/ui sheet): su fondo, «Cerrar», «atrás»,
   deslizar para cerrar y el foco funcionan igual.
   Alimentos usa lo de siempre (nutrition/add y nutrition/templates): los habituales y la comida de ayer con un toque, la lista
   con sus grupos y su buscador, «Mis alimentos» con su borrado, los gramos y «Añadir», que guardan y cierran como siempre. Aquí
   solo cambia cómo se ven, que la lista se enseña por tramos (FOODS_FIRST: medir sus casi 500 filas era casi todo lo que tardaba
   en abrirse la hoja) y que, al elegir un alimento, la hoja no se cambia por la de antes (los envoltorios del final: fuera de
   esta hoja, cada acción hace lo de siempre). Nuevo es el formulario de siempre, que además dice qué falta o qué no vale.
   Define: N5_TABS, TITLES, lastView, FOODS_FIRST, FOODS_STEP, FOOD_ROW_MIN, foodsAll, foodsShown, foodsNext, foodsTrimmed, foodRows, trimFoods, moreFoods, shell, closeBtn, dayNote, destRow, head, foodsTab, pickView, NEW_FIELDS, newTab, body, focusKey, refocus, after, keepFoodQuery, paint, paintBody, openSheet  · acciones/registros: 6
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
import { libraryAbort, libraryTab } from './library.js';
import { libraryDetail } from './detail.js';
import { warmLibrary } from './request.js';
import { dishesTab, prepareSave, saveView } from './dishes.js';
import { scanStart, scanStop, scanView } from './scan.js';
/** Las pestañas, en el orden del diseño. */
const N5_TABS = [['foods', 'Alimentos'], ['lib', 'Librería'], ['new', 'Nuevo'], ['dishes', 'Platos guardados']];
/** El nombre de la hoja para los lectores de pantalla, según lo que enseña. */
const TITLES = { '': 'Añadir alimento', pick: 'Añadir alimento', detail: 'Ficha del producto', save: 'Guardar plato', scan: 'Escanear código' };
/* lo que enseñaba la hoja la última vez que se pintó (al cambiar, el foco va al principio de lo nuevo) */
let lastView = '';
/** La lista de Alimentos (la de siempre, nutrition/add: unas 500 filas) se enseña por tramos: de entrada, sus FOODS_FIRST
    primeras filas (o las que hagan falta para llenar dos pantallas, si la pantalla es muy alta: FOOD_ROW_MIN es lo mínimo que
    mide una fila) y, al acercarse al final de lo que se ve (o al llegar a él con el teclado), FOODS_STEP más cada vez. Las demás
    están en la página (se buscan y se cuentan igual), pero sin enseñarse no se miden ni se pintan, que era casi todo lo que
    tardaba en abrirse la hoja. */
const FOODS_FIRST = 60;
const FOODS_STEP = 60;
const FOOD_ROW_MIN = 40;
/* cuántas filas tiene la lista que hay pintada y cuántas enseña, y cuántas tiene que enseñar la próxima que se pinte (0: las
   primeras; al volver de la ficha de un alimento, las que había, para que la lista quede donde estaba) */
let foodsAll = 0;
let foodsShown = 0;
let foodsNext = 0;
/* la primera fila de cada lista ya recortada: una acción de siempre que al final no vuelve a pintar la lista no la recorta otra vez */
/** @type {WeakSet<Element>} */
const foodsTrimmed = new WeakSet();
/** Las filas de la lista de Alimentos de esta hoja. @returns {HTMLElement[]} */
const foodRows = () => {
  const rs = document.querySelector('#sh .n5-sheet #rs');
  return rs ? /** @type {HTMLElement[]} */ (Array.from(rs.children)).filter(e => e.classList.contains('item')) : [];
};
/** De la lista recién pintada, deja a la vista las primeras filas: las de entrada o, si son más, `min` o las que pida foodsNext.
    @param {number} [min] */
const trimFoods = (min = 0) => {
  const rows = foodRows();
  if (rows.length && foodsTrimmed.has(rows[0]))
    return;
  if (rows.length)
    foodsTrimmed.add(rows[0]);
  foodsAll = rows.length;
  foodsShown = Math.min(rows.length, Math.max(FOODS_FIRST, 2 * Math.ceil(window.innerHeight / FOOD_ROW_MIN), min, foodsNext));
  foodsNext = 0;
  for (let i = foodsShown; i < rows.length; i++)
    rows[i].hidden = true;
};
/** Enseña el tramo siguiente, si queda. */
const moreFoods = () => {
  if (foodsShown >= foodsAll)
    return;
  const rows = foodRows();
  const to = Math.min(rows.length, foodsShown + FOODS_STEP);
  for (let i = foodsShown; i < to; i++)
    rows[i].hidden = false;
  foodsShown = Math.max(foodsShown, to);
};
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
/* Alimentos: los habituales (y la comida de ayer) en su hueco (#n5hab: al cambiar la comida de destino solo se pintan ellos), el
   buscador, los grupos y la lista (la de siempre: la pinta U.foodSearch) */
const foodsTab = () => {
  const cat = addState && addState.cat >= 0 ? addState.cat : -1;
  const groups = groupNames();
  return html`
    <div id="n5hab">${raw(habitsCard(st.meal))}</div>
    <div class="n5-search">
      ${ico('search', 18)}
      <input type="search" enterkeyhint="search" autocomplete="off" placeholder="Buscar alimento" aria-label="Buscar alimento"
          data-u="foodSearch" value="${st.fq}">
    </div>
    <div class="food-groups" role="group" aria-label="Grupos de alimentos">
      ${[-1].concat(groups.map((x, i) => i)).map(i => html`
        <button class="chip${cat == i ? ' on' : ''}" data-a="foodGroup" data-i="${i}">${i < 0 ? 'Todos' : groups[i]}</button>`)}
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
/** Pinta la hoja entera (cabecera y contenido). Con `keep`, si enseña lo mismo que antes (la misma ficha, la misma pestaña), el
    contenido se queda donde estaba (al elegir la referencia de una ficha o marcar su comprobación, que están a media página, no
    vuelve arriba); si no, arriba. @param {boolean} [keep] */
const paint = (keep = false) => {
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
  const y = keep && !changed ? b.scrollTop : 0;
  b.innerHTML = body();
  b.scrollTop = y;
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
/** Pinta solo el contenido (al cambiar la comida de destino: el selector sigue con el foco). En Alimentos, de la comida solo
    dependen los habituales y «Repetir comida de ayer»: se pintan ellos, y la lista y lo buscado se quedan como están. */
const paintBody = () => {
  const b = document.getElementById('n5body');
  if (!b)
    return;
  const hab = st.view == '' && st.tab == 'foods' ? document.getElementById('n5hab') : null;
  if (hab) {
    hab.innerHTML = habitsCard(st.meal);
    applyStyles(hab);
    return;
  }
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
  Object.assign(st, { tab: N5_TABS.some(t => t[0] == tab) ? tab : 'foods', view, fq: '', q: '', cat: '', res: null, br: null, item: null, scroll: 0, rows: 0, busy: false, grams: '100' });
  foodsNext = 0;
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
  foodsNext = st.rows || 0;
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
  st.rows = foodsShown;
  st.grams = '100';
  st.view = 'pick';
  paint();
  return true;
};
/* la lista de Alimentos la pinta lo de siempre (nutrition/add) al buscar (U.foodSearch, también desde aquí: after), al elegir un
   grupo (A.foodGroup) y al borrar un alimento propio (A.ownFoodDelete): en esta hoja, tras cada una, se queda con su primer
   tramo; al borrar (`keep`), con las filas que se estaban enseñando, para que la lista siga donde estaba */
for (const [reg, name, keep] of /** @type {[Record<string, any>, string, boolean][]} */ ([[U, 'foodSearch', false], [A, 'foodGroup', false], [A, 'ownFoodDelete', true]])) {
  const orig = reg[name];
  if (typeof orig == 'function')
    reg[name] = (/** @type {any[]} */ ...a) => {
      const min = keep && isOpen() ? foodsShown : 0;
      const r = orig(...a);
      if (isOpen())
        trimFoods(min);
      return r;
    };
}
/* el tramo siguiente: al acercarse al final de lo que se enseña (a menos de dos pantallas) y al llegar con el foco a su última
   fila (las que no se enseñan no lo reciben: sin esto, el tabulador saltaría de ahí al final de la hoja) */
document.addEventListener('scroll', e => {
  const b = /** @type {HTMLElement | null} */ (e.target instanceof HTMLElement ? e.target : null);
  if (b && b.id == 'n5body' && st.view == '' && st.tab == 'foods' && b.scrollHeight - b.scrollTop - b.clientHeight < 2 * b.clientHeight)
    moreFoods();
}, { capture: true, passive: true });
document.addEventListener('focusin', e => {
  const row = e.target instanceof Element ? e.target.closest('#sh .n5-sheet #rs > .item') : null;
  const next = row && row.nextElementSibling;
  if (next instanceof HTMLElement && next.hidden)
    moreFoods();
});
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
