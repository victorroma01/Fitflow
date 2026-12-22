/* ═══ nutrition/v5/recent ═══
   Nutrición V5 (solo en la versión de pruebas). «Elegidos hace poco», en la pestaña Librería: los últimos alimentos anotados de ella
   (S.foodLib.h: state.js), que abren su ficha con un toque. Van con la cuenta y se ponen al día una vez por versión del catálogo:
   los nombres de ahora y fuera los que se han bloqueado (freshHistory); lo anotado no se toca.
   Define: historyOf, historyVia, freshening, freshTried, freshHistory, historyList, renderHistory  · acciones/registros: 1
*/
import { LANG } from '../../core/util.js';
import { A } from '../../core/registry.js';
import { saveState } from '../../core/state.js';
import { isOffline } from '../../core/platform.js';
import { html } from '../../core/html.js';
import { signedIn } from '../../cloud/session.js';
import { cleanCode, foodLabel, listCode, screenText } from './catalog.js';
import { catalogListeners, catalogVersion } from './cache.js';
import { BATCH_MAX, lookupFoods } from './api.js';
import { openFood } from './detail.js';
import { fmtNum, ico, libData } from './state.js';
/** Los elegidos hace poco que se pueden abrir (S.foodLib.h: los 8 últimos). */
const historyOf = () => libData().h.filter(x => x && typeof x.c == 'string' && typeof x.n == 'string' && historyVia(x)).slice(0, 8);
/** Por dónde se vuelve a abrir uno: 'get' si se eligió de una lista (su código exacto), 'scan' si se leyó o se escribió (o es de
    antes de la v2, que los abría todos así); '' si su código no vale para ninguno. @param {any} x */
const historyVia = x => x.v == 'g' ? listCode(x.c) && 'get' : cleanCode(x.c) == x.c ? 'scan' : listCode(x.c) ? 'get' : '';
/* poniendo al día los elegidos hace poco (para no pedirlo dos veces a la vez) y cuándo se pidió por última vez sin saber la
   versión (si el servidor aún no la da, o no contesta, no se repite en cada repintado: una vez cada 10 minutos como mucho) */
let freshening = false;
let freshTried = 0;
/** Pone al día los elegidos hace poco (S.foodLib.h) cuando cambia el catálogo: si la versión con la que se pusieron al día por
    última vez (S.foodLib.r) no es `rev` (0: la primera vez, aún sin saber la de ahora), una llamada a lookup_foods_v1 con sus códigos
    (sin caché; trae la versión). Los que se pueden anotar, con el nombre y la marca de ahora; los que ahora están bloqueados, fuera
    de la lista (es solo un atajo: lo anotado no se toca); los que ya no están, como estaban. Sin sesión, sin conexión, sin nada
    que poner al día o con el límite encima, nada (se intentará con la próxima versión que llegue). @param {number} rev */
const freshHistory = async (rev) => {
  const d = libData();
  if (freshening || !signedIn() || isOffline() || rev && d.r === rev || !rev && (d.r || Date.now() - freshTried < 6e5))
    return;
  const codes = [...new Set(d.h.filter(x => x && listCode(x.c)).map(x => x.c))].slice(0, BATCH_MAX);
  if (!codes.length) {
    if (rev) {
      d.r = rev;
      saveState('core');
    }
    return;
  }
  if (!rev)
    freshTried = Date.now();
  freshening = true;
  let found;
  try {
    found = await lookupFoods(codes, { fresh: true });
  }
  catch (e) {
    return;
  }
  finally {
    freshening = false;
  }
  const now = catalogVersion() || rev;
  d.h = d.h.flatMap(x => {
    const v = x && found.get(x.c);
    if (!v)
      return [x];
    if (v.status == 'hold')
      return [];
    return v.status == 'pass' || v.status == 'review' ? [Object.assign({}, x, { n: foodLabel(v, LANG) })] : [x];
  });
  if (now)
    d.r = now;
  saveState('core');
  renderHistory();
};
catalogListeners.push(rev => {
  freshHistory(rev);
});
/** Los elegidos hace poco: abren su ficha, que se pide al servidor. Van en su hueco (#n5hist: library.js, resultsHtml). */
export const historyList = () => {
  freshHistory(0);
  const h = historyOf();
  return h.length ? html`
    <h3 class="n5-sub">Elegidos hace poco</h3>
    <div class="n5-list">
      ${h.map((x, i) => html`
        <button class="n5-row" data-a="n5History" data-i="${i}">
          <span class="n5-row-main"><b>${screenText(x.n, 90).t || x.c}</b><small>${fmtNum(x.g)} ${x.u == 'ml' ? 'ml' : 'g'}</small></span>
          ${ico('next', 16)}
        </button>`)}
    </div>` : '';
};
/** Pinta solo los elegidos hace poco, si se están viendo (al ponerlos al día: freshHistory). Lo demás de la hoja no se toca: ni lo
    escrito, ni por dónde va, ni el foco (antes se pintaba la hoja entera y volvía arriba). Si el foco estaba en uno de ellos, pasa
    al que ahora ocupa su sitio o, si ya no hay, a la hoja. */
const renderHistory = () => {
  const e = document.getElementById('n5hist');
  if (!e)
    return;
  const a = document.activeElement;
  const at = a instanceof HTMLElement && e.contains(a) ? a.dataset.i : null;
  e.innerHTML = historyList();
  if (at == null)
    return;
  const to = e.querySelector('.n5-row[data-i="' + CSS.escape(at) + '"]') || e.closest('.n5-sheet');
  if (to instanceof HTMLElement)
    to.focus({ preventScroll: true });
};
/* — manejadores (registros A / C / U) — */
A.n5History = i => {
  const x = historyOf()[i];
  if (x)
    openFood(x.c, 'history', historyVia(x));
};
