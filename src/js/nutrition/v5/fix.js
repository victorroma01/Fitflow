/* ═══ nutrition/v5/fix ═══
   Nutrición V5 (solo en la versión de pruebas). Los valores de un producto de la Librería que no son los de su etiqueta (desde el 30-12-2026).
   · El usuario cambia los que no coinciden (./labelform) y le valen en su cuenta desde ese momento: no hay que crear otro producto. La Librería no cambia.
   · A la vez se envía a revisar (nutrition/verificar/propuestas). Cuando la administración lo verifica, sale así para todos.
   · Un producto ya verificado no se puede corregir: solo pedir que se revise otra vez, con el mismo formulario. Sus valores no cambian hasta entonces.
     La administración, desde su ficha, lo verifica directamente (nutrition/verificar/administracion).
   · Lo que no puede ser no se guarda (label.labelProblem). Lo que es raro (un cambio muy grande, unas kcal que no son las que salen) se pregunta antes.
   · Lo corregido se guarda en la cuenta por código, con lo que decía entonces la Librería (./state, fixOf). Si después la Librería cambia uno de esos
     valores, manda el suyo (label.applyFix), y la ficha pide que se revise. Lo ya anotado no cambia nunca.
   Define: foodNow, fixCard, cut, day, reviewNote, fixNote, valuesNote, paintValues, typedNow, doubtLines, saveFix, paintNow  · acciones/registros: 5
*/
import { LOCALE } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { A } from '../../core/registry.js';
import { dialog } from '../../core/ui.js';
import { html } from '../../core/html.js';
import { isAdmin } from '../../cloud/session.js';
import { dropProposal, queueProposal } from '../verificar/propuestas.js';
import { codeKey, withVerified } from '../verificar/verificados.js';
import { confirmation, foodName, nutrients } from './catalog.js';
import { applyFix, fixFrom, LABEL_FIELDS, labelDoubts, noValues, packLabel } from './label.js';
import { expectedText, labelFields, labelOk, startLabel, typedLabel } from './labelform.js';
import { fixOf, fmtVal, rememberConf, rememberFix, reviewOf, st, ui } from './state.js';
/** Una ficha, como la tiene el usuario: con lo verificado o, si no lo está, con lo que ha corregido él. @param {any} f */
export const foodNow = f => withVerified(f) || applyFix(f, fixOf(f.scanned));
/** La tarjeta de los valores, para cambiarlos (o ponerlos, si no tiene ninguno) o, en un producto verificado, para pedir que se revise. @param {any} f  foodNow */
export const fixCard = f => {
  const none = noValues(nutrients(f));
  return html`
    <div class="n5-card n5-fix" id="n5fix">
      <b>${f.ver ? 'Pedir una revisión' : none ? 'Poner los valores' : 'Corregir los valores'}</b>
      <p class="n5-note">
        ${f.ver ? 'Pon los valores de tu etiqueta. Los comprobaremos y, si han cambiado, los pondremos al día para todos.' : none ? 'Copia los de tu etiqueta. Te valen desde ahora y los revisamos: cuando estén verificados, saldrán así para todos.' : 'Cambia los que no coincidan con tu etiqueta. Te valen desde ahora y los revisamos: cuando estén verificados, saldrán así para todos.'}
      </p>
      ${labelFields('n5FixSave')}
      <button class="primary w-full" data-a="n5FixSave">${f.ver ? 'Enviar' : 'Guardar'}</button>
      <button class="w-full" data-a="n5FixCancel">Cancelar</button>
      ${f.fixed.length ? html`<button class="n5-link" data-a="n5FixUndo">Volver a los valores de la Librería</button>` : ''}
      <button class="n5-link" data-a="n5Manual">¿Es otro producto? Crearlo a mano</button>
    </div>`;
};
/* como mucho `n` letras, sin partir un emoji por la mitad: la nube no admite medio */
const cut = (/** @type {any} */ s, /** @type {number} */ n) => String(s || '').slice(0, n).replace(/[\ud800-\udbff]$/, '');
const day = (/** @type {number} */ t) => new Date(t).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
/** En qué va su revisión. @param {any} r  reviewOf @param {boolean} ver */
const reviewNote = (r, ver) => {
  if (!r)
    return ver ? '' : tr('Es solo para tu cuenta.');
  if (r.s == 'q' && r.w)
    return tr('Ya tienes diez en revisión: se enviará cuando revisemos alguna.');
  if (r.s == 'q')
    return ver ? tr('Tu petición se enviará al volver la conexión.') : tr('Se enviará a revisar al volver la conexión.');
  if (r.s == 'p')
    return ver ? tr('Has pedido que lo revisemos: te avisaremos.') : tr('Lo estamos revisando: cuando esté verificado, saldrá así para todos.');
  const why = r.m ? ' «' + r.m + '»' : '';
  return (ver ? tr('Lo hemos revisado y sigue igual.') : tr('Lo hemos revisado y no lo hemos podido verificar: es solo para tu cuenta.')) + why;
};
/** Los valores que ya llegan corregidos de la Librería (README, «Valores corregidos»): desde cuándo y, si son los de una web, de cuál. De una ficha que se ha
    revisado y estaba bien (6) no hay nada que decir, y de una sin valores (8) o con los de referencia (9) ya lo dice su cabecera (detail.valuesNotice).
    @param {any} f */
const fixNote = f => {
  const at = Date.parse(f.fixAt + 'T12:00');
  if ([0, 6, 8, 9].includes(f.fix) || !at)
    return '';
  const site = /^https:\/\/(?:www\.)?([^/]+)\//.exec(f.fixSrc);
  return html`
    <small class="n5-legend">
      ${site ? say `Valores de la web ${site[1]}, comprobados el ${day(at)}.` : say `Valores corregidos por StrataFit el ${day(at)}: en la Librería había un error.`}
    </small>`;
};
/** Lo que se dice debajo de los valores: si están verificados o corregidos, por él o en la Librería, y en qué va su revisión. @param {any} f  foodNow */
export const valuesNote = f => {
  const r = reviewOf(f.scanned);
  if (f.ver)
    return html`<small class="n5-legend">${say `Valores verificados por StrataFit el ${day(f.ver)}.`} ${reviewNote(r, true)}</small>`;
  return f.fixed.length ? html`<small class="n5-legend">Lo resaltado lo has corregido tú. ${reviewNote(r, false)}</small>` : fixNote(f);
};
/** Pinta la ficha y lleva a la tarjeta de los valores, o a la de cambiarlos: una sustituye a la otra y no miden lo mismo. */
const paintValues = () => {
  ui.paint(true);
  const c = document.getElementById('n5fix') || document.getElementById('n5vals');
  if (c)
    c.scrollIntoView({ block: 'start' });
};
/* lo que se va a guardar, mientras se pregunta si es así */
/** @type {ReturnType<typeof typedLabel> | null} */
let typedNow = null;
/** Lo que hay que mirar dos veces antes de guardarlo (label.labelDoubts), una línea por cosa. @param {any} f @param {Record<string, any>} v */
const doubtLines = (f, v) => {
  const was = nutrients(f);
  const d = labelDoubts(was, v);
  return LABEL_FIELDS.filter(x => d.big.includes(x[0])).map(([k, name, unit]) => html`
    <span>${say `${tr(name)}: de ${fmtVal(was[k], unit)} a ${fmtVal(v[k], unit)}.`}</span>
  `).concat(d.kcal ? html`<span>${expectedText(v)}</span>` : []);
};
/** Guarda lo escrito y lo envía a revisar; en un producto verificado, solo lo envía. */
const saveFix = () => {
  const it = st.item;
  const x = typedNow;
  typedNow = null;
  if (!it || !it.edit || !x)
    return;
  const f = it.r.food;
  const now = foodNow(f);
  const label = packLabel(applyFix(f, fixFrom(f, now, x.label)));
  const d = { c: codeKey(f.scanned), n: cut(foodName(f, 'es'), 120), b: cut(f.brand, 60), g: x.unit, l: packLabel(now), p: label, k: now.ver ? 'r' : 'c' };
  if (now.ver) {
    queueProposal(f.scanned, d).then(() => paintNow(it));
    toast(tr('Gracias: lo revisaremos'));
  }
  else {
    const fix = fixFrom(f, now, x.label);
    it.u = x.unit;
    it.unsure = false;
    it.typed = it.checked = true;
    it.note = '';
    if (x.touched.length) {
      /* ha mirado la etiqueta: la próxima vez no hay que decir otra vez a qué se refiere */
      rememberConf(f.scanned, confirmation(x.unit, true, f.fp, Date.now()));
      if (fix) {
        rememberFix(f.scanned, fix);
        queueProposal(f.scanned, { ...d, l: packLabel(f) }).then(() => paintNow(it));
        toast(tr('Guardado: te sale así desde ahora, y lo revisaremos'));
      }
      else
        dropProposal(f.scanned).then(() => rememberFix(f.scanned, null));
    }
  }
  it.edit = false;
  paintValues();
};
/* al saber si se ha enviado, lo que dice debajo de los valores, sin mover nada */
const paintNow = (/** @type {any} */ it) => {
  if (st.item === it && !it.edit)
    ui.paint(true);
};
/* — manejadores (registros A / C / U) — */
A.n5Fix = () => {
  const it = st.item;
  if (!it || !it.r || !it.r.food)
    return;
  const f = foodNow(it.r.food);
  if (isAdmin()) {
    A.fvOpenFood(it.r.food);
    return;
  }
  startLabel(nutrients(f), it.u);
  it.edit = true;
  paintValues();
};
A.n5FixSave = () => {
  const it = st.item;
  if (!it || !it.edit)
    return;
  const f = foodNow(it.r.food);
  const x = typedLabel(nutrients(f));
  if (!x.touched.length && (f.ver || x.unit)) {
    /* no ha cambiado nada: no hay nada que guardar ni que revisar */
    if (!f.ver)
      it.u = x.unit;
    it.edit = false;
    paintValues();
    return;
  }
  if (!labelOk(x))
    return;
  typedNow = x;
  const L = doubtLines(it.r.food, x.v);
  if (!L.length) {
    saveFix();
    return;
  }
  if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
  dialog('¿Es lo que pone en tu etiqueta?', html`<span class="n5-doubts">${L}</span>`, [['Revisar', 'doNothing', ''], ['Sí, es así', 'n5FixSure', 'primary']]);
};
A.n5FixSure = saveFix;
A.n5FixCancel = () => {
  if (st.item)
    st.item.edit = false;
  paintValues();
};
A.n5FixUndo = async () => {
  const it = st.item;
  if (!it || !it.r || !it.r.food)
    return;
  const code = it.r.food.scanned;
  it.edit = it.typed = it.checked = false;
  await dropProposal(code);
  rememberFix(code, null);
  paintValues();
};
