/* ═══ nutrition/v5/fix ═══
   Nutrición V5 (solo en la versión de pruebas; pedido el 30-12-2026). Corregir un producto de la Librería: si está, pero algún valor no es el de su etiqueta, se
   cambia ese valor en su ficha. Hasta entonces había que crear el alimento entero a mano.
   · La tarjeta de los valores se cambia por sus campos, con lo que ya hay: se escribe solo en los que no coinciden. Uno vacío es «sin dato», no un cero.
   · Lo corregido va con la cuenta, para ese código (state.js, rememberFix): sale así cada vez que se abre su ficha o se anota, y sus kcal, en las listas. La
     Librería no cambia: es la misma para todos, y la app solo la lee.
   · Quien corrige tiene la etiqueta delante: la comprobación queda hecha.
   · Si después la Librería cambia uno de esos valores, manda el suyo (catalog.applyFix), y la ficha pide que se revise.
   Define: foodNow, fieldText, fixCard, PROBLEMS, showProblem, fixProblem, paintValues  · acciones/registros: 5
*/
import { LANG, typedNum } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { A, U } from '../../core/registry.js';
import { html } from '../../core/html.js';
import { applyFix, fixFrom, LABEL_FIELDS, labelProblem, nutrients } from './catalog.js';
import { fixOf, rememberFix, st, ui } from './state.js';
/** La ficha abierta, como la tiene el usuario: con lo que ha corregido. @param {any} it */
export const foodNow = it => applyFix(it.r.food, fixOf(it.r.food.scanned));
/** Un valor, como se escribe en su campo: entero, con la coma o el punto del idioma, y vacío sin dato. @param {number | null} v */
const fieldText = v => v == null ? '' : LANG == 'en' ? String(v) : String(v).replace('.', ',');
/** La tarjeta de los valores, para cambiarlos. @param {any} it */
export const fixCard = it => html`
  <div class="n5-card n5-fix" id="n5fix">
    <b>Corregir los valores</b>
    <p class="n5-note">
      Cambia solo los que no coincidan con tu etiqueta, por 100 g o por 100 ml. Se guarda en tu cuenta para la próxima vez.
    </p>
    <table class="n5-table">
      <tbody>
        ${LABEL_FIELDS.map(([key, name, unit]) => html`
          <tr class="${key == 'sat' || key == 'sugar' ? 'n5-sub-row' : ''}">
            <th scope="row"><label for="n5f-${key}">${tr(name)}</label></th>
            <td>
              <input id="n5f-${key}" type="text" inputmode="decimal" autocomplete="off" maxlength="8" value="${it.edit[key]}"
                  data-u="n5FixType" data-i="${key}" data-enter="n5FixSave">
              <span>${unit}</span>
            </td>
          </tr>`)}
        <tr id="n5fixmsg" hidden><td colspan="2"><p class="n5-msg n5-err" role="alert"></p></td></tr>
      </tbody>
    </table>
    <button class="primary w-full" data-a="n5FixSave">Guardar</button>
    <button class="w-full" data-a="n5FixCancel">Cancelar</button>
    ${foodNow(it).fixed.length ? html`<button class="n5-link" data-a="n5FixUndo">Volver a los valores de la Librería</button>` : ''}
    <button class="n5-link" data-a="n5Manual">¿Es otro producto? Crearlo a mano</button>
  </div>`;
/* lo que se dice de unos valores que no cuadran (catalog.labelProblem) */
const PROBLEMS = { sat: 'Las grasas saturadas no pueden ser más que las grasas.', sugar: 'Los azúcares no pueden ser más que los hidratos de carbono.', sum: 'Hidratos, proteínas y grasas no pueden sumar más de 100 g por 100 g.' };
/* al abrirse el teclado, el navegador solo se ocupa de que se vea el campo: lo que se dice de él, justo debajo, podía quedar tapado */
const showProblem = () => {
  const line = document.getElementById('n5fixmsg');
  if (line && !line.hidden && /** @type {HTMLElement} */ (line.previousElementSibling).contains(document.activeElement))
    line.scrollIntoView({ block: 'nearest' });
};
if (window.visualViewport)
  window.visualViewport.addEventListener('resize', showProblem);
/** Lo dice justo debajo de su campo, y lleva a él, lo más arriba que se pueda: el teclado tapa lo de abajo. @param {string} key @param {string} why */
const fixProblem = (key, why) => {
  const field = LABEL_FIELDS.find(x => x[0] == key);
  const e = document.getElementById('n5f-' + key);
  const line = document.getElementById('n5fixmsg');
  if (!field || !e || !line)
    return;
  /** @type {HTMLElement} */ (line.querySelector('p')).textContent = why == 'range' ? say `${tr(field[1])}: escribe un número de 0 a ${field[3]}.` : tr(PROBLEMS[why == 'sum' ? 'sum' : key == 'sat' || key == 'fat' ? 'sat' : 'sugar']);
  line.hidden = false;
  const row = /** @type {HTMLElement} */ (e.closest('tr'));
  row.after(line);
  /* primero se coloca y después se entra: el iPhone sube la pantalla según dónde está el campo al entrar */
  row.scrollIntoView({ block: 'start' });
  e.focus({ preventScroll: true });
  showProblem();
};
/** Pinta la ficha y lleva a la tarjeta de los valores, o a la de cambiarlos: una sustituye a la otra y no miden lo mismo. */
const paintValues = () => {
  ui.paint(true);
  const c = document.getElementById('n5fix') || document.getElementById('n5vals');
  if (c)
    c.scrollIntoView({ block: 'start' });
};
/* — manejadores (registros A / C / U) — */
A.n5Fix = () => {
  const it = st.item;
  if (!it || !it.r || !it.r.food)
    return;
  const n = nutrients(foodNow(it));
  /* lo que se va escribiendo, y cómo estaba al empezar: lo que no se toca se queda como está */
  it.edit = Object.fromEntries(LABEL_FIELDS.map(([key]) => [key, fieldText(n[key])]));
  it.was = { ...it.edit };
  paintValues();
};
/* lo escrito, a it.edit: no se pierde si la hoja se vuelve a pintar entretanto (al cambiar de comida) */
U.n5FixType = () => {
  const it = st.item;
  if (it && it.edit)
    for (const [key] of LABEL_FIELDS)
      it.edit[key] = String(/** @type {HTMLInputElement} */ (document.getElementById('n5f-' + key)).value);
};
A.n5FixSave = () => {
  const it = st.item;
  if (!it || !it.edit)
    return;
  const f = it.r.food;
  const now = foodNow(it);
  const n = nutrients(now);
  /** @type {Record<string, number | null>} */
  const label = {};
  for (const [key] of LABEL_FIELDS) {
    const t = it.edit[key].trim();
    if (t !== it.was[key])
      label[key] = t === '' ? null : typedNum(t);
  }
  const touched = Object.keys(label);
  const bad = labelProblem({ ...n, ...label }, touched);
  if (bad) {
    fixProblem(...bad);
    return;
  }
  if (touched.length) {
    rememberFix(f.scanned, fixFrom(f, now, label));
    it.typed = true;
    it.checked = !!it.u;
    it.note = '';
    toast(tr('Guardado: este producto saldrá así a partir de ahora'));
  }
  it.edit = null;
  paintValues();
};
A.n5FixCancel = () => {
  if (st.item)
    st.item.edit = null;
  paintValues();
};
A.n5FixUndo = () => {
  const it = st.item;
  if (!it || !it.r || !it.r.food)
    return;
  rememberFix(it.r.food.scanned, null);
  it.edit = null;
  it.typed = it.checked = false;
  paintValues();
};
