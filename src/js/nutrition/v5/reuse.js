/* ═══ nutrition/v5/reuse ═══
   Nutrición V5 (solo en la versión de pruebas). Que un producto bloqueado en la Librería (hold: sus datos tienen problemas o
   no es un alimento, como la comida de mascotas o un aceite esencial) no vuelva a anotarse como alimento por otro camino.
   · Copiar lo ya anotado: «Repetir comida de ayer» y «Aplicar plantilla» (nutrition/templates) y añadir un plato guardado
     (dishes.js, con nutrition/add) copian lo anotado tal cual, sin pasar por la Librería. Antes, aquí se pide al servidor la
     ficha de cada producto de la Librería que va en la copia (get_food_v1, sin caché, con su código: src 'off' y c, de
     catalog.snapshot): si alguno está en hold, no se copia nada y se dice cuál (para quitarlo del plato o de la plantilla y
     añadir lo demás); si no se puede comprobar (sin conexión, el límite de consultas…), tampoco, y se pide repetirlo después.
     Si todo está bien, la acción de siempre lo copia como siempre.
   · Lo buscado en internet con el buscador de antes (Open Food Facts) o guardado en «Mis alimentos» con su código de barras:
     antes de añadirlo, se mira su código en la Librería (lookup_food_v1, sin caché); si está en hold, no se añade (ni pasa a
     «Mis alimentos»). Si no está en la Librería, se añade como siempre: la Librería no puede juzgarlo.
   Sin sesión (sin cuenta, la Librería no contesta) todo sigue como siempre: no hay con qué comprobarlo. Los habituales no
   llevan código y no se pueden comprobar.
   Define: COPY_MAX, libCodes, heldOf, names, refuse, guardCopy, wrap
*/
import { A } from '../../core/registry.js';
import { addState, S, nutriDate } from '../../core/state.js';
import { dayKey } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { mealItems } from '../../core/calc.js';
import { signedIn } from '../../cloud/session.js';
import { dayType } from '../templates.js';
import '../add.js';
import { cleanCode, listCode } from './catalog.js';
import { getFood, lookupFood } from './api.js';
import { isOpen, noteAdd } from './state.js';
/** Cuántos productos distintos de la Librería se comprueban como mucho en una copia (el límite propio de la API es de 45
    consultas por minuto: api.js). Con más, no se copia y se dice. */
const COPY_MAX = 30;
/** Los códigos (sin repetir) de lo que viene de la Librería entre `items` (lo anotado: catalog.snapshot). @param {any[]} items */
const libCodes = items => [...new Set(items.filter(x => x && x.src == 'off').map(x => listCode(x.c)).filter(Boolean))];
/** Los códigos que ahora están en hold, de los de `codes` (get_food_v1 sin caché, de cuatro en cuatro). Lanza el error de la
    API si alguno no se puede comprobar. @param {string[]} codes */
const heldOf = async (codes) => {
  /** @type {Set<string>} */
  const held = new Set();
  for (let i = 0; i < codes.length; i += 4)
    await Promise.all(codes.slice(i, i + 4).map(async (c) => {
      const r = await getFood(c, { fresh: true });
      if (r.status == 'hold')
        held.add(c);
    }));
  return held;
};
/** Los nombres de lo bloqueado, para decirlo: dos como mucho y cuántos más. @param {any[]} items @param {Set<string>} held */
const names = (items, held) => {
  const l = [...new Set(items.filter(x => x && x.src == 'off' && held.has(x.c)).map(x => String(x.n)))];
  return l.slice(0, 2).join(', ') + (l.length > 2 ? say ` y ${l.length - 2} más` : '');
};
/** No se copia nada: por qué. @param {string} why */
const refuse = why => toast(why);
/** Antes de copiar `items` (lo anotado de otro día, de una plantilla o de un plato), comprueba en la Librería lo que viene de
    ella; si todo está bien (o no hay nada de la Librería, o no hay sesión), hace `go` (la acción de siempre). Si la hoja que la
    pedía se cierra mientras tanto, no hace nada. @param {any[]} items @param {() => void} go @param {boolean} [sheet] */
export const guardCopy = async (items, go, sheet = false) => {
  const codes = libCodes(items);
  if (!codes.length || !signedIn())
    return go();
  if (codes.length > COPY_MAX)
    return refuse(say `Lleva ${codes.length} productos de la Librería y se comprueban ${COPY_MAX} como mucho: añádelos por partes.`);
  toast(tr('Comprobando en la Librería…'));
  let held;
  try {
    held = await heldOf(codes);
  }
  catch (e) {
    return refuse(tr('No se ha podido comprobar en la Librería lo que vas a copiar. Inténtalo de nuevo con conexión.'));
  }
  if (sheet && !isOpen())
    return;
  if (held.size)
    return refuse(say `No se ha copiado nada: ${names(items, held)} ya no se puede anotar desde la Librería (está bloqueado).`);
  go();
};
/* las acciones de siempre que copian lo anotado, con la comprobación delante */
/** @param {string} name @param {(orig: (...a: any[]) => any) => (...a: any[]) => any} f */
const wrap = (name, f) => {
  const orig = A[name];
  if (typeof orig == 'function')
    A[name] = f(orig);
};
/* «Repetir comida de ayer» (la hoja «Añadir alimento»): la comida de ayer que va a la de destino */
wrap('copyYesterday', orig => () => {
  if (!addState)
    return Promise.resolve();
  const m = addState.m;
  const ys = (S.meals[dayKey(nutriDate(-1))] || {})[m] || [];
  return guardCopy(ys, () => {
    orig();
    if (!isOpen())
      noteAdd(m);
  }, true);
});
/* «Aplicar plantilla» (la pestaña Nutrición): lo de la plantilla que iría a las comidas vacías del día */
wrap('templateApply', orig => () => {
  const k = dayKey(nutriDate());
  const tp = (S.mealTemplates || {})[dayType(k)];
  const m = S.meals[k] || {};
  /** @type {any[]} */
  const items = [];
  if (tp)
    for (let i = 0; i < (+(S.nutritionGoals && S.nutritionGoals.n) || 0); i++)
      if (!mealItems(m, i).length && Array.isArray(tp[i]))
        items.push(...tp[i]);
  return guardCopy(items, orig);
});
/* añadir lo buscado en internet (el buscador de antes) o un alimento de «Mis alimentos» con su código de barras: si su código
   está en hold en la Librería, no se añade; la acción de siempre no espera, así que devuelve la promesa para quien la espere */
wrap('addFood', orig => async () => {
  const f = addState && addState.pick;
  const ean = f && f.ean ? cleanCode(String(f.ean)) : '';
  if (!ean || !signedIn())
    return orig();
  let r;
  try {
    r = await lookupFood(ean, { fresh: true });
  }
  catch (e) {
    return refuse(tr('No se ha podido comprobar este producto en la Librería. Inténtalo dentro de un momento.'));
  }
  if (!addState || addState.pick !== f)
    return;
  if (r.status == 'hold')
    return refuse(say `No se puede añadir ${f.n}: en la Librería está bloqueado (sus datos tienen problemas o no es un alimento).`);
  return orig();
});
