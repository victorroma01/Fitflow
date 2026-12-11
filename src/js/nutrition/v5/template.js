/* ═══ nutrition/v5/template ═══
   Nutrición V5 (solo en la versión de pruebas). Una sola plantilla de comidas, en vez de una por tipo de día (entreno o
   descanso): decisión del propietario del 11-12-2026. En Nutrición ya no sale el tipo de día por ningún lado.
   · La tarjeta «Plantilla» (templateCardV5, que rows.js pone bajo el resumen del día) sustituye a la de siempre («Plantillas ·
     día de…», nutrition/templates), que en la versión de pruebas no se enseña (css/pruebas/nutricion5). Sus dos botones son los
     de siempre, con las acciones de siempre (A.templateApply y A.templateSave), que aquí pasan a trabajar con la plantilla única.
   · Dónde se guarda: S.dayTemplate, con la cuenta (una clave propia del núcleo, que la app publicada no conoce: la conserva
     tal cual, no la cuenta en sus copias de seguridad y, entre dos dispositivos, se une aparte de las de siempre). Las de
     siempre (S.mealTemplates: t, la de los días de entreno; r, la de los de descanso) no se tocan ni se borran: la app
     publicada las sigue usando.
   · Cuál es la plantilla (templateNow): la única si tiene algo; si no, la de siempre que haya (una sola, o dos iguales). Con dos
     distintas, no se elige por nadie: la tarjeta pregunta una vez cuál se queda, y elegirla la copia a la única (se puede deshacer).
   · «Guardar día como plantilla» guarda como única las comidas del día que tienen algo; sustituye a la que hubiera y se puede
     deshacer.
   · «Aplicar plantilla» rellena las comidas vacías del día, con la comprobación de la Librería delante (reuse.guardCopy): si algo
     de lo que lleva está bloqueado, no se copia nada; sin poder comprobarlo, se copia y se apunta para después.
   Define: filled, copyOf, kcalOf, templateNow, setTemplate, templateCardV5, replace, applyNow  · acciones/registros: 1
*/
import { A } from '../../core/registry.js';
import { S, nutriDate, saveState } from '../../core/state.js';
import { dayKey, roundInt } from '../../core/util.js';
import { say } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { dayTotals, mealItems } from '../../core/calc.js';
import { mealsPart } from '../../core/parts.js';
import { R } from '../../core/render.js';
import { HELP, helpDot } from '../../core/help.js';
import { html } from '../../core/html.js';
import '../templates.js';
import { guardCopy } from './reuse.js';
/** ¿Tiene algo la plantilla `tp` (alguna comida con alimentos)? @param {any} tp */
const filled = tp => !!tp && typeof tp == 'object' && !Array.isArray(tp) && Object.keys(tp).some(i => Array.isArray(tp[i]) && tp[i].length > 0);
/** Una copia de la plantilla `tp`, con sus comidas que tienen algo (la de origen no se toca). @param {any} tp @returns {DayMeals} */
const copyOf = tp => {
  /** @type {DayMeals} */
  const o = {};
  for (const i of Object.keys(tp))
    if (Array.isArray(tp[i]) && tp[i].length)
      o[i] = tp[i].map((/** @type {any} */ x) => ({ ...x }));
  return o;
};
/** Las kcal de una plantilla, para enseñarlas. @param {any} tp */
const kcalOf = tp => roundInt(dayTotals(tp)[0]);
/** La plantilla de ahora: `tp` (o null si no hay) y `choose`, si hay que elegir antes entre las dos de siempre (una de entreno
    y otra de descanso, distintas, y ninguna única todavía).
    @returns {{ tp: DayMeals | null, choose: boolean }} */
const templateNow = () => {
  if (filled(S.dayTemplate))
    return { tp: S.dayTemplate || null, choose: false };
  const all = S.mealTemplates || {};
  const old = ['t', 'r'].filter(k => filled(all[k]));
  if (old.length == 2 && JSON.stringify(all.t) != JSON.stringify(all.r))
    return { tp: null, choose: true };
  return { tp: old.length ? all[old[0]] : null, choose: false };
};
/** Guarda `tp` como plantilla única y repinta. Devuelve cómo deshacerlo: vuelve a lo que había (otra plantilla, o ninguna).
    @param {DayMeals} tp */
const setTemplate = tp => {
  const had = Object.prototype.hasOwnProperty.call(S, 'dayTemplate');
  const before = S.dayTemplate;
  S.dayTemplate = tp;
  saveState('core');
  R();
  return () => {
    if (had)
      S.dayTemplate = before;
    else
      delete S.dayTemplate;
    saveState('core');
    R();
  };
};
/* las ayudas de los dos botones (el «?» de cada uno; core/help): las de siempre hablaban del tipo de día */
HELP.tpa = 'Rellena las comidas vacías de este día con tu plantilla. Lo que ya hayas anotado no se toca.';
HELP.tps = 'Guarda las comidas de este día como plantilla. Otro día las repites con un toque en «Aplicar plantilla».';
/** La tarjeta «Plantilla» de la pestaña Nutrición: sus dos botones y lo que hay guardado; o, con dos plantillas de antes
    distintas, cuál se queda. */
export const templateCardV5 = () => {
  const { tp, choose } = templateNow();
  const all = S.mealTemplates || {};
  return html`
    <details class="card" id="n5tpl">
      <summary>Plantilla</summary>
      ${choose ? html`
        <p class="muted template-note">
          Tenías dos plantillas: una para los días de entreno y otra para los de descanso. Ahora hay una sola. Elige cuál se queda; la otra no se borra de tu cuenta.
        </p>
        <div class="grid-2 mt-10">
          <button data-a="n5TemplateKeep" data-v="t">${say `La de entreno · ${kcalOf(all.t)} kcal`}</button>
          <button data-a="n5TemplateKeep" data-v="r">${say `La de descanso · ${kcalOf(all.r)} kcal`}</button>
        </div>
      ` : html`
        <div class="grid-2 mt-10">
          <div class="help-wrap">
            <button data-a="templateApply">Aplicar plantilla</button>
            ${helpDot('tpa', 'Qué hace «Aplicar plantilla»')}
          </div>
          <div class="help-wrap">
            <button data-a="templateSave">Guardar día como plantilla</button>
            ${helpDot('tps', 'Qué hace «Guardar día como plantilla»')}
          </div>
        </div>
        <small class="muted d-block mt-8">
          ${tp ? say `Plantilla guardada · ${kcalOf(tp)} kcal. Solo se rellenan las comidas vacías.` : 'Todavía no tienes plantilla. Rellena el día y pulsa Guardar.'}
        </small>`}
    </details>`;
};
/* con dos plantillas de antes distintas: la elegida pasa a ser la única (una copia: las dos de antes se quedan como están) */
A.n5TemplateKeep = (i, b) => {
  const k = b && b.dataset ? String(b.dataset.v || '') : '';
  const all = S.mealTemplates;
  if (!all || k != 't' && k != 'r' || !filled(all[k]) || filled(S.dayTemplate))
    return;
  toast('Plantilla elegida', setTemplate(copyOf(all[k])));
};
/** Pone `f` en el sitio de una de las acciones de siempre de la plantilla (nutrition/templates), que en la versión de pruebas
    trabaja con la plantilla única. @param {string} name @param {(...a: any[]) => any} f */
const replace = (name, f) => {
  if (typeof A[name] == 'function')
    A[name] = f;
};
/* «Guardar día como plantilla»: guarda la plantilla única */
replace('templateSave', () => {
  const k = dayKey(nutriDate());
  const m = S.meals[k] || {};
  /** @type {DayMeals} */
  const o = {};
  let n = 0;
  for (let i = 0; i < S.nutritionGoals.n; i++) {
    const l = mealItems(m, i).map((/** @type {any} */ x) => ({ ...x }));
    if (l.length) {
      o[i] = l;
      n++;
    }
  }
  if (!n) {
    toast('Añade alimentos al día antes de guardarlo');
    return;
  }
  /* sustituye a la que hubiera (la única, o la de antes que hacía de única): se puede deshacer, y se vuelve a lo que había */
  const was = !!templateNow().tp;
  const undo = setTemplate(o);
  toast('Plantilla guardada', was && undo);
});
/** Rellena con la plantilla las comidas vacías del día (lo de siempre, con la plantilla única). */
const applyNow = () => {
  const k = dayKey(nutriDate());
  const { tp } = templateNow();
  if (!tp) {
    toast('No hay plantilla guardada');
    return;
  }
  const m = S.meals[k] = S.meals[k] || {};
  let n = 0;
  for (let i = 0; i < S.nutritionGoals.n; i++)
    if (!mealItems(m, i).length && Array.isArray(tp[i]) && tp[i].length) {
      m[i] = tp[i].filter((/** @type {any} */ x) => x && typeof x.n == 'string').map((/** @type {any} */ x) => ({ ...x }));
      n++;
    }
  if (!n) {
    toast('Todas las comidas ya tienen alimentos');
    return;
  }
  saveState(mealsPart(k));
  R();
  toast(say `Plantilla aplicada a ${n}${n == 1 ? ' comida' : ' comidas'}`);
};
/* «Aplicar plantilla»: lo que iría a las comidas vacías del día se comprueba antes en la Librería (reuse.js) */
replace('templateApply', () => {
  const { tp, choose } = templateNow();
  if (choose) {
    toast('Elige antes cuál de tus dos plantillas se queda');
    return Promise.resolve();
  }
  const k = dayKey(nutriDate());
  const m = S.meals[k] || {};
  /** @type {any[]} */
  const items = [];
  if (tp)
    for (let i = 0; i < (+(S.nutritionGoals && S.nutritionGoals.n) || 0); i++)
      if (!mealItems(m, i).length && Array.isArray(tp[i]))
        items.push(...tp[i]);
  return guardCopy(items, applyNow);
});
