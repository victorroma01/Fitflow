/* ═══ nutrition/verificar/administracion ═══
   Versión de pruebas: Administración → Productos por revisar, solo para la cuenta con rol de admin (las reglas de Firestore lo vuelven a exigir). Lo
   cuenta su README.md.
   - La lista de los productos que los usuarios han corregido o han pedido revisar, uno por producto, primero el que más lleva esperando.
   - Cada uno: lo que hay ahora, lo que propone cada usuario y, con el mismo formulario que usan ellos (v5/labelform), los valores con los que queda.
     «Verificar» lo deja así para todos y los usuarios ya no pueden cambiarlo; «Rechazar», con lo que se le quiera decir a quien lo envió.
   - También se llega desde la ficha de cualquier producto de la Librería (fvOpenFood): así la administración corrige lo que encuentra, o cambia lo que ya
     verificó o le quita la verificación.
   Define: foodHooks, LIST_EVERY, foodBox, foodPage, foodGroups, foodCount, sentOn, changesOf, isOdd, foodRow, foodsPage, loadFoodList, offPage, whoBar, baseOf, foodView, paintFood, typedRecord, finishFood, showRefuse  · acciones/registros: 11
*/
import { $, LOCALE } from '../../core/util.js';
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { A } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { toast } from '../../core/toast.js';
import { confirmDialog, fullPage, pgHead, sheet } from '../../core/ui.js';
import { waitingView } from '../../account/admin.js';
import { foodName } from '../v5/catalog.js';
import { openLibFood } from '../v5/detail.js';
import { LABEL_FIELDS, labelDoubts, packLabel, packValues, unpackLabel } from '../v5/label.js';
import { expectedText, labelFields, labelOk, startLabel, typedLabel } from '../v5/labelform.js';
import { fmtVal, st, ui } from '../v5/state.js';
import { refuseProposals, verifyProduct, waitingProposals } from './propuestas.js';
import { codeKey, verifiedOf } from './verificados.js';
/** @typedef {import('./propuestas.js').ReviewDoc} ReviewDoc */
const foodHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* cada cuánto se vuelve a pedir la lista, como mucho, al enseñar cuántos hay (ms) */
const LIST_EVERY = 2e4;
/** La lista: las propuestas que esperan y cuándo se pidieron. @type {{ st: string, err: string, docs: ReviewDoc[], at: number }} */
let foodBox = { st: 'load', err: '', docs: [], at: 0 };
/** El producto abierto: su código (c; raw, tal cual se leyó), su nombre y su marca (n, b); lo que dice la Librería (lib) y lo verificado (ver); sus
    propuestas (docs) y la que se está mirando (i); si se está escribiendo por qué se rechaza (no); lo que se va a guardar (rec), y a dónde se vuelve
    (back). @type {any} */
let foodPage = null;
/** Los productos que esperan, cada uno con sus propuestas, primero el que más lleva. */
const foodGroups = () => {
  /** @type {Map<string, ReviewDoc[]>} */
  const m = new Map();
  for (const d of foodBox.docs.slice().sort((a, b) => a.data.at - b.data.at))
    m.set(d.data.c, (m.get(d.data.c) || []).concat(d));
  return [...m.values()];
};
const foodCount = () => {
  const n = foodGroups().length;
  return n ? say `${n} por revisar` : tr('Ninguno por revisar');
};
const sentOn = (/** @type {number} */ t) => new Date(t).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
/* las claves de los valores que cambia una propuesta */
const changesOf = (/** @type {any} */ d) => LABEL_FIELDS.map(x => x[0]).filter((k, i) => d.l[i] !== d.p[i]);
/* ¿tiene algo que haya que mirar dos veces? (label.labelDoubts) */
const isOdd = (/** @type {any} */ d) => {
  const o = labelDoubts(unpackLabel(d.l), unpackLabel(d.p));
  return o.big.length > 0 || o.kcal > 0;
};
const foodRow = (/** @type {ReviewDoc[]} */ docs) => {
  const d = docs[0].data;
  const n = changesOf(d).length;
  return html`
    <button class="card fv-row" data-a="fvOpen" data-v="${d.c}">
      <span>
        <b>${d.n}</b>
        ${d.b ? html`<small>${d.b}</small>` : ''}
        <small>
          ${d.k == 'r' ? tr('Ya verificado: piden revisarlo') : n == 1 ? tr('Cambia un valor') : say `Cambian ${n} valores`} · ${docs.length > 1 ? say `${docs.length} usuarios` : d.u} · ${sentOn(d.at)}
        </small>
      </span>
      ${docs.some(x => isOdd(x.data)) ? html`<i class="status-pill wait">Mirar bien</i>` : ''}
    </button>`;
};
const foodsPage = () => {
  const L = foodGroups();
  return html`
    ${pgHead('Productos por revisar', 'openAdmin')}
    <div id="fvlist"></div>
    ${waitingView(foodBox, 'No se han podido cargar', 'openFoodReviews') || (L.length ? L.map(foodRow) : html`<p class="muted m-14-2">No hay nada por revisar.</p>`)}`;
};
/** Pide la lista y pone al día lo que se vea: ella, la entrada desde Administración y Perfil. */
const loadFoodList = async () => {
  const had = foodGroups().length;
  try {
    foodBox = { st: 'ok', err: '', docs: await waitingProposals(), at: Date.now() };
  }
  catch (e) {
    if (e.code != 'NETWORK')
      logError('administración: productos', e);
    /* con la lista ya cargada, se queda la que hay */
    if (foodBox.st != 'ok')
      foodBox = { ...foodBox, st: 'err', err: e.code || 'error' };
  }
  if ($('#fvlist'))
    sheet(foodsPage());
  const n = $('#fvn');
  if (n)
    n.textContent = foodCount();
  if (foodGroups().length != had)
    R();
};
/** La página del producto en Open Food Facts, donde suele estar la foto de su etiqueta: allí los códigos van con 13 cifras, o con 8. @param {string} code */
const offPage = code => 'https://world.openfoodfacts.org/product/' + code.padStart(code.length > 8 ? 13 : 8, '0');
/* quién lo propone, si es más de uno: se elige cuál se mira */
const whoBar = () => foodPage.docs.length < 2 ? '' : html`
  <div class="n5-seg fv-who" role="group" aria-label="Quién lo propone">
    ${foodPage.docs.map((/** @type {ReviewDoc} */ x, /** @type {number} */ i) => html`
      <button data-a="fvWho" data-i="${i}" aria-pressed="${i == foodPage.i ? 'true' : 'false'}">${x.data.u}</button>`)}
  </div>`;
/* la propuesta que se está mirando, si hay; lo que hay ahora para todos, y los valores con los que se empieza: [propuesta, ahora, valores] */
const baseOf = () => {
  const p = foodPage;
  const d = p.docs[p.i] && p.docs[p.i].data;
  const now = unpackLabel(p.ver || p.lib);
  return [d, now, d ? unpackLabel(d.p) : now];
};
const foodView = () => {
  const p = foodPage;
  const [d, now, v] = baseOf();
  /* debajo de cada valor que cambia, el que hay ahora */
  const notes = Object.fromEntries(LABEL_FIELDS.filter(([k]) => now[k] !== v[k]).map(([k, , unit]) => [k, p.ver ? say `Ahora: ${fmtVal(now[k], unit)}` : say `Librería: ${fmtVal(now[k], unit)}`]));
  const odd = labelDoubts(now, v);
  return html`
    ${pgHead(html`${p.n}`, p.back)}
    <p class="n5-food-meta">${p.b ? html`<span>${p.b}</span>` : ''}<span>${say `Código ${p.c}`}</span></p>
    <p class="n5-note fv-off"><a href="${offPage(p.c)}" target="_blank" rel="noopener">Ver su etiqueta en Open Food Facts</a></p>
    ${whoBar()}
    <div class="n5-card n5-fix" id="fvone">
      <b>${d ? say `Lo que propone ${d.u}` : p.ver ? tr('Lo que está verificado') : tr('Lo que dice la Librería')}</b>
      <p class="n5-note">Compáralo con la etiqueta y cambia lo que haga falta: así saldrá para todos.</p>
      ${d && odd.kcal ? html`<p class="n5-msg n5-warn">${expectedText(v)}</p>` : d && odd.big.length ? html`<p class="n5-msg n5-warn">Algún valor cambia mucho: compruébalo bien.</p>` : ''}
      ${labelFields('fvSave', notes)}
      <button class="primary w-full" data-a="fvSave">Verificar</button>
      ${!p.docs.length ? '' : p.no ? html`
        <label class="fv-why" for="fvwhy">Qué le decimos (opcional)</label>
        <textarea id="fvwhy" rows="3" maxlength="300"></textarea>
        <button class="w-full" data-a="fvRefuse">Rechazar y avisar</button>
      ` : html`<button class="w-full" data-a="fvNo">Rechazar</button>`}
      ${p.ver ? html`<button class="n5-link" data-a="fvDropAsk">Quitar la verificación</button>` : ''}
    </div>`;
};
/* abre el producto, con sus valores en el formulario */
const paintFood = () => {
  const [d, , v] = baseOf();
  startLabel(v, d ? d.g : foodPage.ver ? foodPage.ver[8] == 2 ? 'ml' : 'g' : '');
  fullPage(foodView());
};
/* lo escrito, si puede ser: [los ocho valores, la referencia, cuándo] */
const typedRecord = () => {
  const x = typedLabel(baseOf()[2]);
  return labelOk(x) ? packValues(x.v).concat(x.unit == 'ml' ? 2 : 1, Date.now()) : null;
};
/* hace `work`, dice cómo ha ido y vuelve a donde se estaba */
const finishFood = async (/** @type {() => Promise<any>} */ work, /** @type {string} */ done) => {
  const p = foodPage;
  if (!p || p.busy)
    return;
  p.busy = true;
  try {
    await work();
  }
  catch (e) {
    p.busy = false;
    if (e.code != 'NETWORK')
      logError('administración: revisar un producto', e);
    toast(e.code == 'NETWORK' ? tr('Sin conexión: prueba otra vez') : tr('No se ha podido guardar: prueba otra vez'));
    return;
  }
  foodBox.docs = foodBox.docs.filter(d => !p.docs.some((/** @type {ReviewDoc} */ x) => x.id == d.id));
  toast(done);
  R();
  if (foodPage === p && $('#fvone'))
    A[p.back]();
};
/* al abrirse el teclado, el navegador solo se ocupa de que se vea lo que se escribe: el botón de «Rechazar y avisar», debajo, quedaba tapado */
const showRefuse = () => {
  const e = document.activeElement;
  if (e && e.id == 'fvwhy')
    $('[data-a=fvRefuse]').scrollIntoView({ block: 'nearest' });
};
if (window.visualViewport)
  window.visualViewport.addEventListener('resize', showRefuse);
/** La entrada desde la página de Administración (account/admin la pide aquí). */
foodHooks.adminFoods = () => {
  if (Date.now() - foodBox.at > LIST_EVERY)
    loadFoodList();
  return html`
    <button class="card link-card" data-a="openFoodReviews">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"
          stroke-linejoin="round" aria-hidden="true">
        <path d="M4 7V6a2 2 0 0 1 2-2h1M17 4h1a2 2 0 0 1 2 2v1M20 17v1a2 2 0 0 1-2 2h-1M7 20H6a2 2 0 0 1-2-2v-1M8.2 12.2l2.6 2.6 5-5.4"></path>
      </svg>
      <span><b>Productos por revisar</b><br><small id="fvn">${foodCount()}</small></span>
    </button>`;
};
/** Lo que dice de ellos la fila de Administración en Perfil (system/contacto, adminNote), o ''. */
foodHooks.adminFoodsNote = () => {
  const n = foodGroups().length;
  return n ? say `${n}${n == 1 ? ' producto por revisar' : ' productos por revisar'}` : '';
};
/** Trae las que esperan (./index, tras sincronizar). */
foodHooks.loadFoods = loadFoodList;
/* — manejadores (registros A / C / U) — */
A.openFoodReviews = () => {
  if (foodBox.st == 'err')
    foodBox.st = 'load';
  fullPage(foodsPage());
  loadFoodList();
};
A.fvOpen = (i, b) => {
  const docs = foodGroups().find(L => L[0].data.c == b.dataset.v);
  if (!docs)
    return;
  const d = docs[0].data;
  foodPage = { c: d.c, raw: d.c, n: d.n, b: d.b, lib: d.l, ver: verifiedOf(d.c), docs, i: 0, no: false, back: 'openFoodReviews' };
  paintFood();
};
/** Un producto de la Librería, desde su ficha. */
A.fvOpenFood = (/** @type {any} */ f) => {
  const c = codeKey(f.scanned);
  foodPage = { c, raw: f.scanned, n: foodName(f, 'es'), b: f.brand, lib: packLabel(f), ver: verifiedOf(c), docs: foodGroups().find(L => L[0].data.c == c) || [], i: 0, no: false, back: 'fvBackToFood' };
  paintFood();
};
/* de vuelta a la ficha del producto, que se pide otra vez */
A.fvBackToFood = () => {
  const { raw } = foodPage;
  foodPage = null;
  ui.reopen('lib', st.meal);
  openLibFood(raw);
};
A.fvWho = i => {
  foodPage.i = i;
  paintFood();
};
A.fvNo = () => {
  foodPage.no = true;
  sheet(foodView());
  $('#fvwhy').focus();
  showRefuse();
};
A.fvRefuse = () => {
  const why = $('#fvwhy').value;
  finishFood(() => refuseProposals(foodPage.docs, why), tr('Rechazado: se lo diremos'));
};
A.fvSave = () => {
  const rec = typedRecord();
  if (!rec)
    return;
  foodPage.rec = rec;
  confirmDialog('Verificar el producto', 'Saldrá con estos valores para todos, y los usuarios ya no podrán cambiarlos.', 'fvSure', 'Verificar');
};
A.fvSure = () => finishFood(() => verifyProduct(foodPage.c, foodPage.rec, foodPage.docs), tr('Verificado: ya sale así para todos'));
A.fvDropAsk = () => confirmDialog('Quitar la verificación', 'Volverá a salir con los valores de la Librería, y los usuarios podrán corregirlo.', 'fvDrop', 'Quitar');
A.fvDrop = () => finishFood(() => verifyProduct(foodPage.c, null, []), tr('Ya no está verificado'));
