/* ═══ nutrition/verificar ═══
   Versión de pruebas (pedido el 30-12-2026): los valores de un producto que corrige un usuario los verifica la administración. Lo cuenta su README.md.
   Aquí, cuándo se habla con la nube: tras sincronizar y al volver la conexión se envía lo que falte, se mira si se ha resuelto alguna propuesta y se
   traen los productos verificados; la administración, cuántos esperan. Todo, de vez en cuando.
   Define: foodNews, COUNT_EVERY, countedAt, tellNews, repaintFoods, afterwards
*/
import { say } from '../../core/i18n.js';
import { logError } from '../../core/errors.js';
import { toast } from '../../core/toast.js';
import { afterSync } from '../../cloud/hooks.js';
import { isAdmin } from '../../cloud/session.js';
import { isOpen, ui } from '../v5/state.js';
import { checkProposals, flushProposals } from './propuestas.js';
import { refreshVerified } from './verificados.js';
import './administracion.js';
import '../../i18n/en-verificar.js';
const foodNews = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* cada cuánto mira la administración, como mucho, cuántos esperan */
const COUNT_EVERY = 6e5;
let countedAt = 0;
/** Lo que se dice al saber qué ha pasado con sus propuestas. @param {{ n: string, ok: boolean, m: string }[]} L */
const tellNews = L => {
  if (L.length > 1)
    toast(say `Hemos revisado ${L.length} productos que corregiste`);
  else if (L.length)
    toast(L[0].ok ? say `Verificado: «${L[0].n}» ya sale así para todos` : say `Hemos revisado «${L[0].n}» y no lo hemos podido verificar`);
};
/* con algo nuevo, se pinta otra vez lo que se está viendo de la Librería, salvo que se esté escribiendo: se cerraría el teclado */
const repaintFoods = () => {
  if (isOpen() && !/^(INPUT|TEXTAREA)$/.test(document.activeElement ? document.activeElement.tagName : ''))
    ui.paint(true);
};
const afterwards = async () => {
  try {
    const sent = await flushProposals();
    const news = await checkProposals();
    tellNews(news);
    if (await refreshVerified() || sent || news.length)
      repaintFoods();
    if (isAdmin() && Date.now() - countedAt > COUNT_EVERY) {
      countedAt = Date.now();
      await foodNews.loadFoods();
    }
  }
  catch (e) {
    if (e.code != 'NETWORK')
      logError('verificar', e);
  }
};
afterSync.push(afterwards);
window.addEventListener('online', afterwards);
