/* ═══ library/ficha ═══
   Versión de pruebas (pedido el 30-12-2026): la ficha de un ejercicio, una sola. Hasta entonces eran dos pantallas, con un botón de la una a la otra y el
   nombre, la imagen y los músculos en las dos: «Cómo se hace» (library/howto), al tocar la imagen, y la ficha (library/browse). Lo cuenta su README.md.
   - De arriba abajo: el ejercicio en movimiento, su nombre y sus etiquetas, sus músculos, cómo se hace, el consejo y tu mejor marca. En la Librería, además,
     «+ Al día», las variantes y, en uno propio, «Renombrar» y «Eliminar».
   - Los músculos, en pequeño y a la izquierda, con sus nombres al lado. El mapa grande de la ficha ya no sale: el propietario prefirió dejarlo así, sin que
     se amplíe al tocarlo (30-12-2026).
   - Al tocar la imagen de un ejercicio en el entreno o en Overview sale en una ventana de abajo; desde una lista de la Librería, en su página.
   La abren, por los parches (pruebas/parches/25-ficha.json), A.exerciseHowTo, A.exerciseDetail y A.exerciseDetailByName. La app publicada sigue con las dos.
   Define: fichaHooks, muscleNames, fichaMuscles, fichaBest, ifEditable, fichaVariants, fichaBody, fichaNav
*/
import { commas, html, raw } from '../../core/html.js';
import { sheet, sheetToTop } from '../../core/ui.js';
import { roundInt } from '../../core/util.js';
import { groupLabel, groupOf } from '../../data/library.js';
import { exMusclesSmall } from '../../extras/anatomy.js';
import { exMotion, exPicture } from '../../extras/pictures.js';
import { toDisplayWeight, weightUnit } from '../../profile/units.js';
import { bestOf } from '../../workout/finish.js';
import { customTools, isCustomExercise } from '../custom.js';
import { exHow, exTip, stillFigures, withExInfo } from '../howto.js';
import { exAll, exByName, exMuscles, exRowHtml, liveName } from '../model.js';
const fichaHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** Los músculos de `e`, principales o secundarios (`k`: 'p' o 's'), con el color que llevan en el mapa. '' si no los hay. */
const muscleNames = (e, k, label, cls) => exMuscles(e, k).length ? html`
  <p class="howto-muscles"><i class="${cls}"></i><b>${label}</b> ${commas(exMuscles(e, k))}</p>` : '';
/* el mapa, en pequeño, y a su lado los nombres */
const fichaMuscles = e => {
  const names = muscleNames(e, 'p', 'Principal', 'bg-grad-red') + muscleNames(e, 's', 'Secundario', 'bg-grad-amber');
  const small = names && exMusclesSmall(e.n);
  return small ? html`<div class="howto-head">${small}<div class="fx-1 minw-0">${raw(names)}</div></div>` : '';
};
const fichaBest = n => {
  const pr = bestOf(n);
  return pr ? html`
    <h3 class="section-label">Tu mejor marca</h3>
    <p class="howto-text">
      ${toDisplayWeight(pr.w)} ${weightUnit()} × ${raw(pr.r)} · 1RM estimado ${roundInt(toDisplayWeight(pr.e))} ${weightUnit()}
    </p>` : '';
};
/* «+ Al día», si el plan se puede cambiar (programs/fijos) */
const ifEditable = b => fichaHooks.addButton ? fichaHooks.addButton(b) : b;
/* los demás del mismo grupo y tipo */
const fichaVariants = e => {
  const l = e.t == 'Otros' ? [] : exAll().map((x, i) => ({ e: x, i })).filter(o => o.e !== e && o.e.t == e.t && groupOf(o.e) == groupOf(e));
  return l.length ? html`
    <h3 class="section-label">Variantes (${l.length})</h3>
    ${l.map(o => exRowHtml(o, ifEditable(html`<button data-a="libraryAddToDay" data-i="${o.i}">+ Al día</button>`)))}` : '';
};
/** Lo que lleva la ficha de `e`. `i`: su índice en la Librería, si se abre desde ella; null, en el entreno. Uno propio, que no tiene figura ni músculos,
    empieza por su nombre, con su icono al lado, y no dice cómo se hace: no está en el catálogo. @param {any} e @param {number | null} i */
const fichaBody = (e, i) => {
  const motion = exMotion(e.n, stillFigures());
  const how = exHow(e.n);
  const tags = [groupLabel(groupOf(e)), e.q, e.t && e.t != 'Otros' ? e.t : ''].filter(Boolean);
  return html`
    ${raw(motion)}
    <div class="ficha-head">
      <div class="fx-1 minw-0">
        <h2 class="ficha-name">${e.n}</h2>
        <div class="exchips">${tags.map(x => html`<span class="tag fs-12 p-4-9">${x}</span>`)}</div>
      </div>
      ${motion ? '' : html`<span class="anatomy-box w-72 h-72 fx-none">${raw(exPicture(e.n, 72))}</span>`}
    </div>
    ${fichaMuscles(e)}
    <div class="ficha-rest">
      ${how ? html`<h3 class="section-label">Cómo se hace</h3><p class="howto-text">${how}</p>` : ''}
      <h3 class="section-label">Consejo</h3>
      <p class="howto-text">${exTip(e.n)}</p>
      ${fichaBest(e.n)}
      ${i == null ? '' : raw(fichaVariants(e) + (isCustomExercise(e.n) ? customTools(i) : ''))}
    </div>`;
};
/* en la Librería, arriba: volver a la lista, el nombre en pequeño cuando el grande ya ha pasado (profile/cristal) y «+ Al día» */
const fichaNav = (e, i) => html`
  <div class="row cr-top">
    <button data-a="libraryBack" aria-label="Volver" class="bd-0 bg-none fs-24 p-6-10">←</button>
    ${fichaHooks.rowTitle ? fichaHooks.rowTitle(html`${e.n}`) : ''}
    ${ifEditable(html`<button class="primary p-9-14" data-a="libraryAddToDay" data-i="${i}">+ Al día</button>`)}
  </div>`;
/** Abre la ficha de un ejercicio: el de índice `i` de la Librería, en su página; sin él, el que se llama `n`, en una ventana de abajo (en el entreno). El
    que ya no está en la Librería, porque era el mismo que otro, enseña la del que queda (data/aliases, EX_RETIRED).
    @param {string} n @param {number} [i] */
fichaHooks.ficha = (n, i) => {
  const lib = i != null;
  const e = lib ? exAll()[i] : exByName(liveName(n));
  if (e)
    withExInfo(() => {
      sheet((lib ? fichaNav(e, i) : '') + fichaBody(e, lib ? i : null) + (lib ? '<div class="h-20"></div>' : ''));
      sheetToTop();
    });
};
