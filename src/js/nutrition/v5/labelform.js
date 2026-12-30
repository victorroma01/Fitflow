/* ═══ nutrition/v5/labelform ═══
   Nutrición V5 (solo en la versión de pruebas). El formulario con los valores de una etiqueta. Es el mismo para quien corrige un producto o pide que se
   revise (./fix) y para la administración, que lo verifica (nutrition/verificar/administracion). En la pantalla solo hay uno a la vez.
   · Se sale ya relleno: solo hay que cambiar lo que no coincida. Un campo vacío es «sin dato»; admite la coma y el punto.
   · Hay que decir si son por 100 g o por 100 ml.
   · Lo que no cuadra (label.labelProblem) se dice debajo de su campo, que queda a la vista también con el teclado abierto.
   Define: form, fieldText, startLabel, labelFields, typedLabel, expectedText, problemText, showProblem, labelOk  · acciones/registros: 2
*/
import { LANG, typedNum } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { A, U } from '../../core/registry.js';
import { html } from '../../core/html.js';
import { LABEL_FIELDS, energyFrom, labelProblem } from './label.js';
import { fmtNum } from './state.js';
/** Lo que se va escribiendo (edit), cómo estaba al empezar (was) y a qué se refieren: 'g', 'ml' o '' (sin decir).
    @type {{ edit: Record<string, string>, was: Record<string, string>, unit: string }} */
let form = { edit: {}, was: {}, unit: '' };
/** Un valor, como se escribe en su campo: entero, con la coma o el punto del idioma, y vacío sin dato. @param {number | null} v */
const fieldText = v => v == null ? '' : LANG == 'en' ? String(v) : String(v).replace('.', ',');
/** Empieza con esos valores (por clave; null, sin dato) y esa referencia. @param {Record<string, any>} n @param {string} unit */
export const startLabel = (n, unit) => {
  const edit = Object.fromEntries(LABEL_FIELDS.map(([key]) => [key, fieldText(n[key])]));
  form = { edit, was: { ...edit }, unit };
};
/** Los campos. `enter`: la acción de la tecla de «listo»; `notes`: lo que se dice debajo del nombre de un valor. @param {string} enter
    @param {Record<string, any>} [notes] */
export const labelFields = (enter, notes = {}) => html`
  <div class="n5-seg" id="lfunit" role="group" aria-label="A qué se refieren los valores de la etiqueta">
    <button data-a="labelUnit" data-v="g" aria-pressed="${form.unit == 'g' ? 'true' : 'false'}">Por 100 g</button>
    <button data-a="labelUnit" data-v="ml" aria-pressed="${form.unit == 'ml' ? 'true' : 'false'}">Por 100 ml</button>
  </div>
  <p class="n5-msg n5-err" id="lfask" role="alert" hidden>Elige si los valores de la etiqueta son por 100 g o por 100 ml.</p>
  <table class="n5-table">
    <tbody>
      ${LABEL_FIELDS.map(([key, name, unit]) => html`
        <tr class="${key == 'sat' || key == 'sugar' ? 'n5-sub-row' : ''}">
          <th scope="row"><label for="n5f-${key}">${tr(name)}</label>${notes[key] ? html`<small>${notes[key]}</small>` : ''}</th>
          <td>
            <input id="n5f-${key}" type="text" inputmode="decimal" autocomplete="off" maxlength="8" value="${form.edit[key]}"
                data-u="labelType" data-i="${key}" data-enter="${enter}">
            <span>${unit}</span>
          </td>
        </tr>`)}
      <tr id="n5fixmsg" hidden><td colspan="2"><p class="n5-msg n5-err" role="alert"></p></td></tr>
    </tbody>
  </table>`;
/** Lo escrito, sobre los valores con los que se empezó (`n`): los ocho, por clave (v), las claves que ha cambiado (touched), solo esas con su valor
    (label) y la referencia (unit). @param {Record<string, any>} n */
export const typedLabel = n => {
  /** @type {Record<string, number | null>} */
  const label = {};
  for (const [key] of LABEL_FIELDS) {
    const t = form.edit[key].trim();
    if (t !== form.was[key])
      label[key] = t === '' ? null : typedNum(t);
  }
  /** @type {Record<string, number | null>} */
  const v = Object.fromEntries(LABEL_FIELDS.map(([key]) => [key, key in label ? label[key] : n[key]]));
  return { v, label, touched: Object.keys(label), unit: form.unit };
};
/** Que las kcal no son las que salen; si son más del doble, lo normal es que sean los kJ. @param {Record<string, any>} v */
export const expectedText = v => {
  const kcal = energyFrom(v);
  const [out, put] = [fmtNum(kcal, 0), fmtNum(v.kcal)];
  return v.kcal > 2 * kcal + 20 ? say `Con esas grasas, hidratos y proteínas salen unas ${out} kcal, y pone ${put}. ¿Son los kJ?` : say `Con esas grasas, hidratos y proteínas salen unas ${out} kcal, y pone ${put}. Compruébalo en la etiqueta.`;
};
/** @param {string} key @param {string} why @param {Record<string, any>} v */
const problemText = (key, why, v) => {
  const field = /** @type {[string, string, string, number]} */ (LABEL_FIELDS.find(x => x[0] == key));
  if (why == 'range')
    return say `${tr(field[1])}: escribe un número de 0 a ${field[3]}.`;
  if (why == 'energy')
    return expectedText(v);
  return tr(why == 'sum' ? 'Hidratos, proteínas y grasas no pueden sumar más de 100 g por 100 g.' : key == 'sat' || key == 'fat' ? 'Las grasas saturadas no pueden ser más que las grasas.' : 'Los azúcares no pueden ser más que los hidratos de carbono.');
};
/* al abrirse el teclado, el navegador solo se ocupa de que se vea el campo: lo que se dice de él, justo debajo, podía quedar tapado */
const showProblem = () => {
  const line = document.getElementById('n5fixmsg');
  if (line && !line.hidden && /** @type {HTMLElement} */ (line.previousElementSibling).contains(document.activeElement))
    line.scrollIntoView({ block: 'nearest' });
};
if (window.visualViewport)
  window.visualViewport.addEventListener('resize', showProblem);
/** ¿Puede ser lo escrito (`x`: typedLabel)? Si no, dice por qué justo debajo de su campo y lleva a él, lo más arriba que se pueda: el teclado tapa lo de
    abajo. Lo primero, que se haya dicho si es por 100 g o por 100 ml. @param {ReturnType<typeof typedLabel>} x */
export const labelOk = x => {
  const bad = x.unit ? labelProblem(x.v, x.touched, x.unit) : null;
  const line = /** @type {HTMLElement} */ (document.getElementById('n5fixmsg'));
  /** @type {HTMLElement} */ (document.getElementById('lfask')).hidden = !!x.unit;
  line.hidden = !bad;
  if (!x.unit)
    /** @type {HTMLElement} */ (document.getElementById('lfunit')).scrollIntoView({ block: 'center' });
  if (!bad)
    return !!x.unit;
  const e = /** @type {HTMLElement} */ (document.getElementById('n5f-' + bad[0]));
  /** @type {HTMLElement} */ (line.querySelector('p')).textContent = problemText(bad[0], bad[1], x.v);
  const row = /** @type {HTMLElement} */ (e.closest('tr'));
  row.after(line);
  /* primero se coloca y después se entra: el iPhone sube la pantalla según dónde está el campo al entrar */
  row.scrollIntoView({ block: 'start' });
  e.focus();
  showProblem();
  return false;
};
/* — manejadores (registros A / C / U) — */
/* lo escrito se guarda al momento: no se pierde si la hoja se vuelve a pintar entretanto (al cambiar de comida) */
U.labelType = () => {
  for (const [key] of LABEL_FIELDS)
    form.edit[key] = String(/** @type {HTMLInputElement} */ (document.getElementById('n5f-' + key)).value);
};
A.labelUnit = (i, b) => {
  form.unit = b.dataset.v;
  document.querySelectorAll('#lfunit button').forEach(x => x.setAttribute('aria-pressed', x == b ? 'true' : 'false'));
  /** @type {HTMLElement} */ (document.getElementById('lfask')).hidden = true;
};
