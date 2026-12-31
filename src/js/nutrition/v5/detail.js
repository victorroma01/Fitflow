/* ═══ nutrition/v5/detail ═══
   Nutrición V5 (solo en la versión de pruebas). La ficha de un producto de la Librería (de una lista, de los elegidos hace poco, de
   Open Food Facts o del escáner) y anotarlo en la comida de destino.
   · Abrir (openFood): la de una fila, con su código exacto (get_food_v1); la del escáner, la del código escrito y la que llega de
     fuera, con lookup_food_v1, que resuelve los códigos alternativos (un UPC-E, también por su UPC-A). Del servidor o, solo para
     consultarla, la guardada de las últimas 24 h. Una ficha en hold no llega (el servidor no la manda): se dice que está bloqueada
     (sus datos tienen problemas o no es un alimento) y crearlo a mano no copia nada de ella.
   · Anotar (anexo 9A, §5): la primera vez, el usuario confirma que los valores de la ficha son los de su etiqueta y dice si son
     por 100 g o por 100 ml (los indicios de la fuente solo se enseñan: no eligen nada). Si algún valor no coincide, lo corrige ahí mismo
     (./fix, desde el 30-12-2026); si no sabe la referencia, se le ofrece crearlo a mano. Lo confirmado se recuerda para ese código físico y esos datos (catalog.confirmedFor); review y un
     grupo con conflicto piden comprobarlo cada vez; hold no se anota nunca.
   · Antes de anotar, la ficha se pide otra vez por el mismo camino, salvo si la enseñada llegó del servidor hace menos de FRESH_OK
     (2 minutos, desde el 05-12-2026: abrirla y anotarla seguido ya no son dos consultas) y desde entonces no ha llegado una
     versión del catálogo más nueva (07-12-2026); si ha cambiado, se enseña la nueva y no se anota.
   Define: FRESH_OK, detailCtl, detailAbort, applyConfirmation, openFood, openLibFood, nutrientCell, nutrientTable, valuesNotice, detailHead, valuesCard, basisCard, whyNotYet, addPart, detailBlock, qtyPreview, libraryDetail, paintNote, scanText, libScanFound  · acciones/registros: 7
*/
import { LANG, dayKey } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { A, C, U } from '../../core/registry.js';
import { mealList, nutriDate, saveState } from '../../core/state.js';
import { mealsPart } from '../../core/parts.js';
import { R } from '../../core/render.js';
import { isOffline } from '../../core/platform.js';
import { html } from '../../core/html.js';
import { isAdmin } from '../../cloud/session.js';
import { categoryName } from './categories.js';
import { MINERALS, QTY_MAX, QTY_MIN, VITAMINS, checkNeeded, cleanCode, confirmation, confirmedFor, foodName, hintUnit, nutrients, perAmount, registerBlock, snapshot, upcA, validQty } from './catalog.js';
import { catalogVersion } from './cache.js';
import { getFood, lookupFood } from './api.js';
import { fixCard, foodNow, valuesNote } from './fix.js';
import { LABEL_FIELDS, energyOdd, noValues } from './label.js';
import { attributionLine, errorBlock, errorText } from './messages.js';
import { bodyScroll, confirmationOf, fmtNum, fmtVal, mealLabel, noteAdd, nutriScale, rememberPick, st, ui } from './state.js';
/** Una ficha que llegó del servidor hace menos que esto (ms) vale para anotar sin volver a pedirla. */
const FRESH_OK = 12e4;
/* la ficha que se está pidiendo (una a la vez) */
/** @type {AbortController | null} */
let detailCtl = null;
/** Cancela la ficha que se está pidiendo (al salir de ella, al abrir otra y al cerrar la hoja). */
export const detailAbort = () => {
  if (detailCtl)
    detailCtl.abort();
  detailCtl = null;
};
/** Lo que confirmó el usuario de ese código para esta ficha (catalog.confirmedFor): la unidad, si la comprobación ya está hecha,
    la que confirmó la última vez (known) y si su confirmación ya no vale porque la ficha ha cambiado (reconfirm).
    Con un producto verificado no hay nada que confirmar. Es al llegar una ficha: lo que acabara de corregir (typed) era de la de antes.
    @param {any} it @param {any} food */
const applyConfirmation = (it, food) => {
  const f = foodNow(food);
  const conf = confirmationOf(f.scanned);
  const c = confirmedFor(f, conf);
  it.u = c.u;
  it.checked = c.checked;
  it.known = c.u && conf && conf.u == c.u ? c.u : '';
  it.reconfirm = c.stale;
  it.unsure = it.typed = false;
};
/** Abre la ficha del código `code` (de una lista, de los elegidos hace poco o del escáner: `from`), que se pide por `via`:
    'get' (get_food_v1, el código exacto de una fila) o 'scan' (lookup_food_v1, un código leído o escrito). Del servidor, o de la
    caché de las últimas 24 h solo para consultarla. Con `alt` (solo el escáner: el otro código de un UPC-E, libScanFound), si
    `code` no está, se prueba con `alt` y, si está, la ficha queda abierta con él (y con él se vuelve a pedir antes de anotar).
    `shown` es el código que se enseña si no está ninguno (el leído). @param {string} code @param {string} from @param {string} via
    @param {string} [alt] @param {string} [shown] */
export const openFood = async (code, from, via, alt = '', shown = '') => {
  if (st.view == '')
    st.scroll = bodyScroll();
  detailAbort();
  const ctl = detailCtl = new AbortController();
  const it = st.item = { code, alt, shown: shown || code, from, via, state: 'loading', r: null, err: '', u: '', checked: false, qty: '100', unsure: false, known: '', reconfirm: false, note: '', edit: false, typed: false };
  st.view = 'detail';
  ui.paint();
  try {
    let r = await (via == 'scan' ? lookupFood(code, { signal: ctl.signal }) : getFood(code, { signal: ctl.signal }));
    if (st.item !== it || detailCtl !== ctl)
      return;
    if (r.status == 'not_found' && via == 'scan' && alt && alt != code) {
      const r2 = await lookupFood(alt, { signal: ctl.signal });
      if (st.item !== it || detailCtl !== ctl)
        return;
      if (r2.status != 'not_found') {
        r = r2;
        it.code = alt;
      }
    }
    it.r = r;
    it.state = 'done';
    if (r.food)
      applyConfirmation(it, r.food);
  }
  catch (e) {
    if (e == 'aborted' || st.item !== it)
      return;
    it.state = 'error';
    it.err = e;
  }
  ui.paint();
};
/** Abre la ficha de la Librería de un producto que llega de fuera (off.js: un resultado de Open Food Facts; reuse.js: lo de «Mis
    alimentos» con código) con su código tal cual, por el camino del escáner (lookup_food_v1, que resuelve sus variantes): el mismo
    con el que se acaba de comprobar, así que la ficha es la de esa comprobación, y con él se vuelve a pedir antes de anotarla. La
    hoja de V5 ya tiene que estar abierta en la pestaña Librería (off.js la abre). @param {string} code */
export const openLibFood = code => {
  openFood(code, 'off', 'scan');
};
/** Un valor de la tabla. El que ha corregido el usuario (`fixed`), resaltado y con el de la Librería (`was`) tachado delante. @param {string} now
    @param {boolean} fixed @param {string} was */
const nutrientCell = (now, fixed, was) => !fixed ? now : html`
  ${was ? html`<s><span class="visually-hidden">Antes:</span> ${was}</s>` : ''} <b class="n5-fixed">${now}</b>`;
/** La tabla de los valores por 100 (de la referencia). Si la Librería no tenía ninguno, no hay nada que tachar. @param {any} it @param {any} f
    @param {Record<string, any>} n */
const nutrientTable = (it, f, n) => {
  const was = f.fixed.length ? nutrients(it.r.food) : n;
  const bare = noValues(was);
  return html`
    <table class="n5-table">
      <tbody>
        ${LABEL_FIELDS.map(([key, name, unit]) => html`
          <tr class="${key == 'sat' || key == 'sugar' ? 'n5-sub-row' : ''}">
            <th scope="row">${tr(name)}</th>
            <td>${nutrientCell(fmtVal(n[key], unit), f.fixed.includes(key), bare ? '' : fmtVal(was[key], unit))}</td>
          </tr>`)}
      </tbody>
    </table>`;
};
/** Lo que hay que saber de los valores de una ficha antes de anotarla: [su etiqueta, lo que se dice debajo, si hay algo que decir]. Si no hay ninguno; si son los de
    referencia de ese alimento (`fix` 9); si sus kcal no son las que salen de sus datos; o si la Librería tiene alguna alerta. En lo que ha corregido el usuario, y en
    lo que se ha revisado y estaba bien (`fix` 6), ya no se miran; y en lo verificado no hay nada que decir. @param {any} f  foodNow @param {Record<string, any>} n  sus valores @returns {string[]} */
const valuesNotice = (f, n) => {
  if (f.ver)
    return [tr('Verificado'), ''];
  if (noValues(n))
    return [tr('Sin valores'), tr('La Librería no tiene los valores de este producto. Pon los de tu etiqueta: te valen desde ahora y los revisamos.')];
  if (f.fix == 9 && !f.fixed.length)
    return [tr('Valores de referencia'), tr('La Librería no tenía los valores de este producto: son los de referencia de ese alimento. Si tu etiqueta los trae, corrígelos.')];
  const odd = f.fixed.length || f.fix == 6 ? null : energyOdd(n, f.cat);
  if (odd != null)
    return [tr('Revisar con la etiqueta'), say `Con sus grasas, hidratos y proteínas saldrían unas ${fmtNum(odd, 0)} kcal, y pone ${fmtNum(n.kcal, 0)}. Compara los valores con tu etiqueta y corrige el que falle.`];
  return f.status == 'review' ? [tr('Revisar con la etiqueta'), tr('Esta ficha tiene alguna alerta en sus datos: compara los valores con la etiqueta antes de anotarla.')] : [tr('Sin alertas detectadas'), ''];
};
/** La cabecera de una ficha: nombre, marca, código (el leído y el de la ficha, si no son el mismo) y sus etiquetas: cómo están sus valores (valuesNotice),
    categoría, España y si lo que se ve es de antes. @param {any} r @param {any} f */
const detailHead = (r, f) => {
  const [tag, notice] = valuesNotice(f, nutrients(f));
  return html`
    <h2 class="n5-title n5-food-name">${foodName(f, LANG)}</h2>
    <p class="n5-food-meta">
      ${f.brand ? html`<span>${f.brand}</span>` : ''}
      <span>${f.scanned != f.code ? say `Código leído ${f.scanned} · ficha ${f.code}` : say `Código ${f.code}`}</span>
    </p>
    <div class="n5-tags">
      <span class="n5-tag${f.ver ? ' n5-tag-ok' : notice ? ' n5-tag-warn' : ''}">${tag}</span>
      ${f.cat ? html`<span class="n5-tag">${categoryName(f.cat)}</span>` : ''}
      ${f.es ? html`<span class="n5-tag">España</span>` : ''}
      ${r.stale ? html`<span class="n5-tag n5-tag-warn">Sin conexión: datos guardados</span>` : ''}
    </div>
    ${f.ns ? nutriScale(f.ns) : html`<p class="n5-note">Sin Nutri-Score en la Librería.</p>`}
    ${notice ? html`<p class="n5-msg n5-warn">${notice}</p>` : ''}
    ${f.flag ? html`
      <p class="n5-msg n5-warn">
        Este producto comparte ficha con otros códigos que no coinciden del todo: compara los valores con tu envase.
      </p>` : ''}`;
};
/** Sus valores por 100 (de la referencia elegida, si ya se sabe), con el botón para corregirlos, y, plegadas, las vitaminas y los minerales que tiene.
    @param {any} it @param {any} f */
const valuesCard = (it, f) => {
  const n = nutrients(f);
  const u = it.u;
  const per = !u ? 'referencia pendiente de confirmar' : f.basis ? say `por 100 ${u}` : say `por 100 ${u}, según tu etiqueta`;
  /** las vitaminas y los minerales que tiene: [grupo ('vit' o 'min'), [campo, nombre, unidad]] @type {[string, string[]][]} */
  const micro = VITAMINS.map(v => /** @type {[string, string[]]} */ (['vit', v])).concat(MINERALS.map(v => /** @type {[string, string[]]} */ (['min', v]))).filter(([g, v]) => n[g][v[0]] != null);
  const unknown = VITAMINS.length + MINERALS.length - micro.length;
  return html`
    <div class="n5-card" id="n5vals">
      <div class="n5-card-head">
        <span><b>Valores nutricionales</b><small>${per}</small></span>
        <button class="n5-edit" data-a="n5Fix">${isAdmin() ? 'Verificar' : f.ver ? 'Pedir revisión' : 'Corregir'}</button>
      </div>
      ${nutrientTable(it, f, n)}
      ${valuesNote(f)}
      ${micro.length ? html`
        <details class="n5-micro">
          <summary>${say `Vitaminas y minerales (${micro.length})`}</summary>
          <table class="n5-table">
            <tbody>${micro.map(([g, v]) => html`<tr><th scope="row">${tr(v[1])}</th><td>${fmtVal(n[g][v[0]], v[2])}</td></tr>`)}</tbody>
          </table>
        </details>` : ''}
      <small class="n5-legend">${say `«—» es sin dato (no es cero). Sin dato de ${unknown} de las 28 vitaminas y minerales.`}</small>
    </div>`;
};
/** La referencia que hay que confirmar con la etiqueta (por 100 g o por 100 ml), con los indicios de la fuente, que no eligen
    nada, y lo que se confirmó la última vez. «No lo sé» lleva a crear el alimento a mano. @param {any} it @param {any} f */
const basisCard = (it, f) => {
  const hint = hintUnit(f);
  return html`
    <div class="n5-card n5-basis">
      <b>Referencia nutricional pendiente de confirmar</b>
      <p class="n5-note">
        ${hint == 'g' ? 'Indicios de referencia en g; comprueba la etiqueta.' : hint == 'ml' ? 'Indicios de referencia en ml; comprueba la etiqueta.' : 'La Librería no sabe si estos valores son por 100 g o por 100 ml.'} Mira la etiqueta de tu envase: ¿a qué se refieren sus valores?
      </p>
      ${it.known ? html`
        <p class="n5-note">
          ${it.known == 'ml' ? 'La última vez confirmaste que los valores de tu etiqueta son por 100 ml.' : 'La última vez confirmaste que los valores de tu etiqueta son por 100 g.'}
        </p>` : ''}
      ${it.reconfirm ? html`
        <p class="n5-msg n5-warn">
          Los datos de esta ficha han cambiado desde tu última confirmación: vuelve a comprobarlos con tu etiqueta.
        </p>` : ''}
      <div class="n5-seg" role="group" aria-label="Referencia de los valores de la etiqueta">
        <button data-a="n5Unit" data-v="g" aria-pressed="${it.u == 'g' && !it.unsure ? 'true' : 'false'}">Por 100 g</button>
        <button data-a="n5Unit" data-v="ml" aria-pressed="${it.u == 'ml' && !it.unsure ? 'true' : 'false'}">Por 100 ml</button>
        <button data-a="n5Unit" data-v="?" aria-pressed="${it.unsure ? 'true' : 'false'}">No lo sé</button>
      </div>
      ${it.unsure ? html`
        <p class="n5-msg n5-warn">
          Sin la referencia no se puede calcular ni anotar desde la Librería. Puedes crear el alimento a mano con los valores de tu etiqueta.
        </p>
        <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>` : ''}
    </div>`;
};
/** Qué falta para poder añadirla ('' si nada): la referencia, la comprobación, la cantidad o la conexión. `block`:
    catalog.registerBlock. @param {string} block @param {number} qty */
const whyNotYet = (block, qty) => block == 'unit' ? 'Elige a qué se refieren los valores de tu etiqueta.' : block == 'check' ? 'Marca que has comprobado los valores con la etiqueta.' : block == 'mismatch' ? 'Esa no es la referencia de este producto.' : isNaN(qty) ? say `Escribe una cantidad entre ${fmtNum(QTY_MIN)} y ${fmtNum(QTY_MAX, 0)}.` : isOffline() ? 'Sin conexión: para anotarlo hay que comprobar la ficha con el servidor.' : '';
/** Lo de anotarla: la comprobación de la etiqueta, si hace falta (con los valores recién corregidos, no: los acaba de mirar en ella), la cantidad con lo
    que lleva, «Añadir» y qué falta.
    @param {any} it @param {any} f */
const addPart = (it, f) => {
  const block = registerBlock(f, it.u, it.checked);
  const why = whyNotYet(block, validQty(it.qty));
  return html`
    ${checkNeeded(f) && !it.typed ? html`
      <label class="n5-check">
        <input type="checkbox" id="n5chk" data-c="n5Check"${it.checked ? ' checked' : ''}>
        <span>He comprobado en la etiqueta que estos valores coinciden</span>
      </label>
      <button class="n5-link" data-a="n5Fix">Algún valor de mi etiqueta es distinto: corregirlo</button>` : ''}
    <label class="n5-field" for="n5qty">${it.u == 'ml' ? 'Cantidad (ml)' : it.u == 'g' ? 'Cantidad (g)' : 'Cantidad'}</label>
    <input id="n5qty" type="text" inputmode="decimal" autocomplete="off" value="${it.qty}" data-u="n5Qty"${it.u ? '' : ' disabled'}>
    <div id="n5pv" class="n5-card n5-preview" aria-live="polite">${qtyPreview(it)}</div>
    <button class="primary w-full" id="n5add" data-a="n5Add"${block || why ? ' disabled' : ''}>
      ${say `Añadir a ${mealLabel(st.meal)}`}
    </button>
    ${why ? html`<p class="n5-note" id="n5why">${why}</p>` : ''}`;
};
/** La ficha de un producto que se puede anotar: su cabecera, sus valores, la referencia si hay que confirmarla (al corregir los valores ya se dice) y lo
    de anotarla (con «No lo sé», no), con el aviso de «Añadir» (it.note) si lo hay. Mientras se corrigen sus valores, solo eso; y si no tiene ninguno, solo
    el botón para ponerlos. @param {any} it */
const detailBlock = it => {
  const f = foodNow(it.r.food);
  if (it.edit)
    return html`${detailHead(it.r, f)}${fixCard(f)}`;
  if (noValues(nutrients(f)))
    return html`${detailHead(it.r, f)}<button class="primary w-full" data-a="n5Fix">Poner los valores</button>${attributionLine()}`;
  return html`
    ${detailHead(it.r, f)}
    ${valuesCard(it, f)}
    ${f.basis == 0 && !it.typed ? basisCard(it, f) : ''}
    ${it.unsure ? '' : addPart(it, f)}
    ${it.note ? html`<p class="n5-msg n5-warn" id="n5note" role="alert">${it.note}</p>` : ''}
    ${attributionLine()}
    ${f.ver ? '' : html`<p class="n5-note">La Librería revisa sus datos con reglas automáticas, no etiqueta a etiqueta.</p>`}`;
};
/** Lo que lleva la cantidad escrita: kcal, hidratos, proteínas y grasas (y fibra y sal), con «—» si no hay dato. @param {any} it */
const qtyPreview = it => {
  if (!it.r || !it.r.food || !it.u)
    return html`<p class="n5-note">Elige la referencia para calcular la cantidad.</p>`;
  const qty = validQty(it.qty);
  if (isNaN(qty))
    return html`<p class="n5-note">${say `Escribe una cantidad entre ${fmtNum(QTY_MIN)} y ${fmtNum(QTY_MAX, 0)}.`}</p>`;
  const n = nutrients(foodNow(it.r.food));
  const v = k => perAmount(n[k], qty);
  const missing = ['kcal', 'carbs', 'protein', 'fat'].filter(k => n[k] == null);
  return html`
    <div class="n5-pv-kcal">${fmtVal(v('kcal'), 'kcal')}</div>
    <div class="n5-pv-macros">
      <span class="c-ctx">${say `Hidratos ${fmtVal(v('carbs'), 'g')}`}</span>
      <span class="c-ptx">${say `Proteínas ${fmtVal(v('protein'), 'g')}`}</span>
      <span class="c-gtx">${say `Grasas ${fmtVal(v('fat'), 'g')}`}</span>
    </div>
    <small class="n5-note">${say `Fibra ${fmtVal(v('fiber'), 'g')} · Sal ${fmtVal(v('salt'), 'g')}`}</small>
    ${missing.length ? html`<p class="n5-msg n5-warn">Faltan datos de este producto: los totales del día quedarán incompletos.</p>` : ''}`;
};
/** La ficha abierta (st.item): cargando, error, no está, hold o el producto. Su «Volver» (o «Escanear otro») va en la cabecera
    fija de la hoja (sheet.js). */
export const libraryDetail = () => {
  const it = st.item;
  if (!it)
    return '';
  if (it.state == 'loading')
    return html`<p class="n5-note n5-loading">Abriendo la ficha…</p>`;
  if (it.state == 'error')
    return errorBlock(it.err, 'n5DetailRetry');
  const r = it.r;
  if (r.status == 'not_found')
    return html`
      <h2 class="n5-title">No está en la Librería</h2>
      <p class="n5-note">
        ${say `El código ${it.shown || it.code} no está en el catálogo. Puedes crear el alimento a mano con los valores de su etiqueta.`}
      </p>
      <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>`;
  /* hold: sin la ficha (el servidor no la manda) y sin nada que la desbloquee; crearlo a mano no copia nada de ella */
  if (r.status == 'hold')
    return html`
      <h2 class="n5-title">No se puede anotar desde la Librería</h2>
      <p class="n5-msg n5-err">
        ${say `La ficha del código ${r.scanned} está bloqueada: sus datos tienen problemas o el producto no es un alimento.`}
      </p>
      <p class="n5-note">Si es un alimento y tienes el envase, puedes crearlo a mano con los valores de su etiqueta.</p>
      <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>`;
  return detailBlock(it);
};
/** Pinta la ficha con su aviso de «Añadir» (it.note, que va debajo del botón): se queda donde estaba (antes volvía arriba y el
    aviso quedaba fuera de la vista) y, si aun así el aviso no se ve entero (la ficha nueva puede medir más), se lleva a la vista. */
const paintNote = () => {
  ui.paint(true);
  const n = document.getElementById('n5note');
  if (n)
    n.scrollIntoView({ block: 'nearest' });
};
/** Lo que dice el escáner al leer algo que no se busca. @param {string} t */
const scanText = t => {
  const e = document.getElementById('f2sm');
  if (e)
    e.textContent = tr(t);
};
/** El código que lee la cámara (o se escribe): si vale, su ficha. Un UPC-E (la cámara dice su formato) se busca por su UPC-A y,
    si no está, por sus 8 cifras: así no se confunde con un EAN-8 de otro producto con las mismas cifras. Unas 8 cifras escritas
    (o leídas sin formato) se buscan como están y, si no están y son un UPC-E válido, por su UPC-A (catalog.upcA).
    @param {string} code @param {string} [format] */
export const libScanFound = (code, format) => {
  if (format == 'upc_e') {
    const raw = String(code == null ? '' : code);
    const a = upcA(raw);
    if (!a) {
      scanText('Ese código UPC-E no se ha leído bien. Prueba otra vez o escríbelo.');
      return;
    }
    openFood(a, 'scan', 'scan', raw, raw);
    return;
  }
  const c = cleanCode(code);
  if (!c) {
    scanText('El código debe tener 8, 12, 13 o 14 cifras.');
    return;
  }
  openFood(c, 'scan', 'scan', c.length == 8 ? upcA(c) : '');
};
/* — manejadores (registros A / C / U) — */
A.n5Back = () => {
  const from = st.item && st.item.from;
  detailAbort();
  st.item = null;
  if (from == 'scan') {
    A.n5Scan();
    return;
  }
  st.view = '';
  ui.paint();
  bodyScroll(st.scroll);
};
A.n5DetailRetry = () => {
  const it = st.item;
  if (it)
    openFood(it.code, it.from, it.via, it.alt, it.shown);
};
A.n5Unit = (i, b) => {
  const it = st.item;
  if (!it || !it.r || !it.r.food)
    return;
  const v = b.dataset.v;
  it.unsure = v == '?';
  it.u = v == 'g' || v == 'ml' ? v : '';
  it.checked = false;
  it.note = '';
  ui.paint(true);
};
C.n5Check = e => {
  if (st.item) {
    st.item.checked = !!e.checked;
    ui.paint(true);
  }
};
U.n5Qty = v => {
  const it = st.item;
  if (!it)
    return;
  it.qty = String(v).slice(0, 12);
  const pv = document.getElementById('n5pv');
  if (pv)
    pv.innerHTML = qtyPreview(it);
  const btn = /** @type {HTMLButtonElement | null} */ (document.getElementById('n5add'));
  if (btn && it.r && it.r.food)
    btn.disabled = !!registerBlock(foodNow(it.r.food), it.u, it.checked) || isNaN(validQty(it.qty)) || isOffline();
};
A.n5Manual = () => {
  detailAbort();
  st.item = null;
  st.view = '';
  st.tab = 'new';
  ui.paint();
};
/* anotar: comprobado todo, con la ficha recién pedida al servidor por el mismo camino por el que se abrió (get_food_v1 o
   lookup_food_v1), una sola vez aunque se toque dos */
A.n5Add = async () => {
  const it = st.item;
  if (!it || !it.r || !it.r.food || st.busy)
    return;
  const qty = validQty(it.qty);
  if (registerBlock(foodNow(it.r.food), it.u, it.checked) || isNaN(qty))
    return;
  st.busy = true;
  const btn = /** @type {HTMLButtonElement | null} */ (document.getElementById('n5add'));
  if (btn)
    btn.disabled = true;
  try {
    /* antes de anotar, la ficha otra vez del servidor (no de la caché), salvo si la enseñada llegó de él hace menos de FRESH_OK
       y desde entonces no ha llegado una versión del catálogo más nueva: si ha cambiado (sus datos, su calidad o su referencia),
       se enseña la nueva, la confirmación ya no vale y no se anota */
    const recent = !it.r.stale && Date.now() - (it.r.at || 0) < FRESH_OK && (it.r.rev || 0) >= catalogVersion();
    const r = recent ? it.r : await (it.via == 'scan' ? lookupFood(it.code, { fresh: true }) : getFood(it.code, { fresh: true }));
    if (st.item !== it)
      return;
    if (!r.food || r.food.fp != it.r.food.fp || r.food.code != it.r.food.code) {
      it.r = r;
      it.note = 'La ficha ha cambiado en el servidor: revísala antes de anotarla.';
      if (r.food)
        applyConfirmation(it, r.food);
      paintNote();
      return;
    }
    const f = foodNow(r.food);
    const now = Date.now();
    const item = snapshot(f, it.u, qty, LANG, now);
    const k = dayKey(nutriDate());
    mealList(k, st.meal).push(/** @type {FoodItem} */ ( /** @type {any} */(item)));
    rememberPick(f.scanned, confirmation(it.u, it.checked, f.fp, now), { n: item.n, u: it.u, g: qty, v: it.via == 'scan' ? 's' : 'g' });
    noteAdd(st.meal);
    saveState(mealsPart(k), 'core');
    R();
    toast(say `Añadido a ${mealLabel(st.meal)}: ${item.n}`);
    const from = it.from;
    st.item = null;
    if (from == 'scan') {
      A.n5Scan();
      return;
    }
    st.view = '';
    ui.paint();
    bodyScroll(st.scroll);
  }
  catch (e) {
    if (st.item === it) {
      it.note = errorText(e);
      paintNote();
    }
  }
  finally {
    st.busy = false;
  }
};
