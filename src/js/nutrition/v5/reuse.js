/* ═══ nutrition/v5/reuse ═══
   Nutrición V5 (solo en la versión de pruebas). Que un producto bloqueado en la Librería (hold: sus datos tienen problemas o
   no es un alimento, como la comida de mascotas o un aceite esencial) no vuelva a anotarse como alimento por otro camino.
   · Copiar lo ya anotado: «Repetir comida de ayer» y «Aplicar plantilla» (nutrition/templates) y añadir un plato guardado
     (dishes.js, con nutrition/add) copian lo anotado tal cual, sin pasar por la Librería. Antes, aquí se pregunta al servidor
     por todos los productos de la Librería que van en la copia en una sola llamada (lookup_foods_v1, sin caché, con su código:
     src 'off' y c, de catalog.snapshot): si alguno está en hold, no se copia nada y se dice cuál (para quitarlo del plato o de
     la plantilla y añadir lo demás). Si todo está bien, la acción de siempre lo copia, y lo copiado de la Librería lleva el
     nombre y la marca de ahora (relabel); lo guardado en el origen no se toca.
   · Sin poder comprobarlo (sin conexión, el límite de consultas, el cupo del día, la Librería sin contestar…), desde el
     04-12-2026 (decisión 7 del propietario) se copia igual y se apunta para comprobarlo después: S.foodLib.p, con el día al
     que se copió, los códigos y sus nombres (va con la cuenta, como el resto de S.foodLib; nunca en Supabase). Se comprueba al
     volver la conexión, al volver a la app y al enseñarse Nutrición, una vez por minuto como mucho (checkPending). Si todo
     está bien, se olvida; si algo está bloqueado, Nutrición lo dice en ese día, con «Quitar de este día» (quita de ese día lo
     anotado de la Librería con esos códigos, y se puede deshacer) y «Dejarlo». Mientras no se ha comprobado, también lo dice.
   · Lo buscado en internet en Open Food Facts (off.js) o guardado en «Mis alimentos» con su código de barras: antes de
     añadirlo, se mira su código tal cual en la Librería (lookup_food_v1, sin caché, que prueba sus variantes); si está en hold,
     no se añade (ni pasa a «Mis alimentos»), y no se repite su nombre; si no se puede mirar, tampoco, y se pide repetirlo. Si
     está en la Librería, se abre su ficha para anotarlo desde allí (libHooks, que pone off.js). Si no está, se añade con su
     texto sin lo que es claramente un dato de contacto o personal (una copia: lo guardado no se toca); sin un nombre que valga,
     «Nuevo».
   Sin sesión (sin cuenta, la Librería no contesta) todo sigue como siempre: no hay con qué comprobarlo. Los habituales no
   llevan código y no se pueden comprobar.
   Define: COPY_MAX, PEND_MAX, PEND_DAYS, PEND_EVERY, libCodes, heldOf, labelsOf, copyDayItems, relabel, libHooks, names, refuse, pendList, savePend, later, checking, pendTry, checkPending, pendSoon, pendingView, guardCopy, wrap  · acciones/registros: 2
*/
import { A } from '../../core/registry.js';
import { addState, mealList, S, nutriDate, saveState } from '../../core/state.js';
import { dayKey, LANG } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { mealItems } from '../../core/calc.js';
import { mealsPart } from '../../core/parts.js';
import { R } from '../../core/render.js';
import { isOffline } from '../../core/platform.js';
import { html } from '../../core/html.js';
import { account, signedIn } from '../../cloud/session.js';
import { dayType } from '../templates.js';
import '../add.js';
import { foodLabel, listCode, offCode, screenText, usableName } from './catalog.js';
import { lookupFood, lookupFoods } from './api.js';
import { isOpen, libData, noteAdd } from './state.js';
/** Cuántos productos distintos de la Librería se comprueban como mucho en una copia (el límite propio de la API es de 45
    consultas por minuto: api.js). Con más, no se copia y se dice. */
const COPY_MAX = 30;
/** Lo apuntado para comprobar después: cuántas copias se guardan como mucho, de cuántos días como mucho, y cada cuánto se
    vuelve a intentar comprobarlo (ms). */
const PEND_MAX = 20;
const PEND_DAYS = 30;
const PEND_EVERY = 6e4;
/** Los códigos (sin repetir) de lo que viene de la Librería entre `items` (lo anotado: catalog.snapshot). @param {any[]} items */
const libCodes = items => [...new Set(items.filter(x => x && x.src == 'off').map(x => listCode(x.c)).filter(Boolean))];
/** Lo que es ahora en la Librería cada uno de `codes` (COPY_MAX como mucho): una sola llamada (lookup_foods_v1, sin caché; antes
    era una get_food_v1 por código), { held, found }: los que están en hold y todo lo que contestó (para poner al día los nombres
    de lo copiado). Lanza el error de la API si no se puede comprobar. @param {string[]} codes */
const heldOf = async (codes) => {
  const found = await lookupFoods(codes, { fresh: true });
  return { held: new Set(codes.filter(c => (found.get(c) || {}).status == 'hold')), found };
};
/** El nombre con el que se anota ahora cada código que está en la Librería y se puede anotar: «nombre (marca)» depurados, como
    los de una ficha (catalog.foodLabel). @param {Map<string, any>} found */
const labelsOf = found => {
  /** @type {Map<string, string>} */
  const l = new Map();
  for (const [c, v] of found)
    if (v && (v.status == 'pass' || v.status == 'review'))
      l.set(c, foodLabel(v, LANG == 'en' ? 'en' : 'es'));
  return l;
};
/** Lo anotado ese día (todas sus comidas), para saber después qué es nuevo. @param {string} d */
const copyDayItems = d => Object.values(S.meals[d] || {}).flatMap(l => Array.isArray(l) ? l : []);
/** Tras copiar a ese día: lo copiado de la Librería (lo que no estaba antes, con src 'off' y su código) lleva el nombre y la marca de
    ahora, no los que se guardaron al anotarlo la primera vez. Lo de antes de la copia y lo guardado en la plantilla, el plato o el día
    de origen no se toca. @param {string} d @param {Set<any>} before @param {Map<string, string>} labels */
const relabel = (d, before, labels) => {
  let n = 0;
  for (const x of copyDayItems(d))
    if (x && !before.has(x) && x.src == 'off' && labels.has(listCode(x.c)) && x.n != labels.get(listCode(x.c))) {
      x.n = labels.get(listCode(x.c));
      n++;
    }
  if (n) {
    saveState(mealsPart(d));
    R();
  }
};
/** Para abrir en la hoja de V5 la ficha de la Librería de un producto, o el formulario «Nuevo» vacío (off.js los pone: este módulo
    no importa la hoja, que lo importa a él). */
export const libHooks = {
  /** @type {((code: string, meal: number) => void) | null} */
  open: null,
  /** @type {((meal: number) => void) | null} */
  manual: null,
};
/** Los nombres de lo bloqueado, para decirlo: dos como mucho y cuántos más. @param {any[]} items @param {Set<string>} held */
const names = (items, held) => {
  const l = [...new Set(items.filter(x => x && x.src == 'off' && held.has(x.c)).map(x => screenText(String(x.n), 90).t || String(x.c)))];
  return l.slice(0, 2).join(', ') + (l.length > 2 ? say ` y ${l.length - 2} más` : '');
};
/** No se copia nada: por qué. @param {string} why */
const refuse = why => toast(why);
/** Lo copiado sin comprobar (S.foodLib.p), sin lo que no tiene su forma ni lo de más de PEND_DAYS días: [{ at (cuándo), d (el
    día al que se copió), c (los códigos de la Librería), n (sus nombres, por código) y, ya comprobado y con algo bloqueado,
    f (los códigos bloqueados) }]. No crea S.foodLib: se llama al pintar. */
const pendList = () => {
  const p = S.foodLib && Array.isArray(S.foodLib.p) ? S.foodLib.p : [];
  const min = Date.now() - PEND_DAYS * 864e5;
  return p.filter((/** @type {any} */ e) => e && typeof e == 'object' && typeof e.d == 'string' && Array.isArray(e.c) && e.c.length > 0 && +e.at > min);
};
/** Guarda lo apuntado (con la cuenta, como el resto de S.foodLib). @param {any[]} l */
const savePend = l => {
  const d = libData();
  if (l.length)
    d.p = l.slice(-PEND_MAX);
  else
    delete d.p;
  saveState('core');
};
/** Copia sin haberlo podido comprobar (go, la acción de siempre), lo apunta para comprobarlo después y dice por qué.
    @param {any[]} items @param {string[]} codes @param {() => void} go @param {string} why */
const later = (items, codes, go, why) => {
  /** @type {Record<string, string>} */
  const n = {};
  for (const x of items)
    if (x && x.src == 'off' && listCode(x.c) && !n[listCode(x.c)])
      n[listCode(x.c)] = String(x.n);
  savePend(pendList().concat([{ at: Date.now(), d: dayKey(nutriDate()), c: codes, n }]));
  go();
  toast(why);
};
/* comprobando lo apuntado, y cuándo se intentó por última vez */
let checking = false;
let pendTry = 0;
/** Comprueba lo apuntado (todo junto, COPY_MAX códigos como mucho cada vez): lo que está bien se olvida; lo que lleva algo
    bloqueado se queda con lo bloqueado (f), para que Nutrición lo diga. Sin sesión, sin conexión o si no se puede, se queda
    como estaba para la próxima vez. */
const checkPending = async () => {
  if (checking || !signedIn() || isOffline())
    return;
  const todo = pendList().filter((/** @type {any} */ e) => !e.f);
  if (!todo.length)
    return;
  /** @type {string[]} */
  const codes = [...new Set(todo.flatMap((/** @type {any} */ e) => e.c.map(String)))].slice(0, COPY_MAX);
  const who = account && account.uid;
  checking = true;
  pendTry = Date.now();
  let held;
  try {
    held = (await heldOf(codes)).held;
  }
  catch (e) {
    return;
  }
  finally {
    checking = false;
  }
  if (!account || account.uid != who)
    return;
  let found = 0;
  let done = 0;
  const next = pendList().flatMap((/** @type {any} */ e) => {
    if (e.f || !e.c.every((/** @type {string} */ c) => codes.includes(String(c))))
      return [e];
    const f = e.c.filter((/** @type {string} */ c) => held.has(String(c)));
    if (!f.length) {
      done++;
      return [];
    }
    found++;
    return [Object.assign({}, e, { f })];
  });
  if (!found && !done)
    return;
  savePend(next);
  R();
  if (found)
    toast(tr('Lo que copiaste sin comprobar lleva algo bloqueado en la Librería: míralo en Nutrición.'));
};
/** Si hay algo sin comprobar y hace PEND_EVERY que no se intenta, lo intenta en un momento. */
const pendSoon = () => {
  if (Date.now() - pendTry >= PEND_EVERY && pendList().some((/** @type {any} */ e) => !e.f))
    setTimeout(checkPending, 1500);
};
/* al volver la conexión, en seguida; al volver a la app, como mucho una vez por minuto */
window.addEventListener('online', () => {
  pendTry = 0;
  pendSoon();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState == 'visible')
    pendSoon();
});
/** Bajo el resumen del día que se ve (rows.js): lo copiado a ese día con algo bloqueado, con «Quitar de este día» y
    «Dejarlo», y lo que aún no se ha podido comprobar. */
export const pendingView = () => {
  const d = dayKey(nutriDate());
  const l = pendList().filter((/** @type {any} */ e) => e.d == d);
  if (!l.length)
    return '';
  pendSoon();
  const found = l.filter((/** @type {any} */ e) => Array.isArray(e.f) && e.f.length);
  /** @type {string[]} */
  const ns = [...new Set(found.flatMap((/** @type {any} */ e) => e.f.map((/** @type {string} */ c) => screenText(String(e.n && e.n[c] || ''), 90).t || String(c))))];
  const who = ns.slice(0, 2).join(', ') + (ns.length > 2 ? say ` y ${ns.length - 2} más` : '');
  return html`
    ${found.length ? html`
      <div class="n5-msg n5-warn n5-pend" id="n5pendwarn" role="alert">
        <p>${say `${who}: lo copiaste sin comprobar y en la Librería está bloqueado (sus datos tienen problemas o no es un alimento).`}</p>
        <div class="n5-pend-acts">
          <button data-a="n5PendRemove">Quitar de este día</button>
          <button data-a="n5PendKeep">Dejarlo</button>
        </div>
      </div>` : ''}
    ${l.length > found.length ? html`
      <p class="n5-partial" id="n5pend" role="note">Lo copiado sin comprobar se comprobará en la Librería en cuanto se pueda.</p>` : ''}`;
};
/* quitar de ese día lo bloqueado de lo copiado sin comprobar (lo anotado de la Librería con esos códigos), con deshacer */
A.n5PendRemove = () => {
  const d = dayKey(nutriDate());
  const l = pendList();
  const mine = l.filter((/** @type {any} */ e) => e.d == d && Array.isArray(e.f) && e.f.length);
  const held = new Set(mine.flatMap((/** @type {any} */ e) => e.f.map(String)));
  const day = S.meals[d] || {};
  /** @type {[string, number, any][]} */
  const gone = [];
  for (const i of Object.keys(day)) {
    const list = day[i];
    if (Array.isArray(list))
      for (let j = list.length - 1; j >= 0; j--)
        if (list[j] && list[j].src == 'off' && held.has(listCode(list[j].c)))
          gone.push([i, j, list.splice(j, 1)[0]]);
  }
  savePend(l.filter((/** @type {any} */ e) => !mine.includes(e)));
  if (gone.length)
    saveState(mealsPart(d));
  R();
  if (!gone.length)
    return toast(tr('Ya no estaba anotado en este día.'));
  const ns = [...new Set(gone.map(g => String(g[2].n)))];
  toast(say `Quitado: ${ns.slice(0, 2).join(', ') + (ns.length > 2 ? say ` y ${ns.length - 2} más` : '')}`, () => {
    for (const [i, j, it] of gone.slice().reverse()) {
      const list = mealList(d, +i);
      list.splice(Math.min(j, list.length), 0, it);
    }
    saveState(mealsPart(d));
    R();
  });
};
/* dejarlo: se olvida el aviso de ese día, sin tocar lo anotado */
A.n5PendKeep = () => {
  const d = dayKey(nutriDate());
  savePend(pendList().filter((/** @type {any} */ e) => !(e.d == d && Array.isArray(e.f) && e.f.length)));
  R();
};
/** Antes de copiar `items` (lo anotado de otro día, de una plantilla o de un plato), comprueba en la Librería lo que viene de
    ella; si todo está bien (o no hay nada de la Librería, o no hay sesión), hace `go` (la acción de siempre). Si la hoja que la
    pedía se cierra mientras tanto, no hace nada. @param {any[]} items @param {() => void} go @param {boolean} [sheet] */
export const guardCopy = async (items, go, sheet = false) => {
  const codes = libCodes(items);
  if (!codes.length || !signedIn())
    return go();
  if (codes.length > COPY_MAX)
    return refuse(say `Lleva ${codes.length} productos de la Librería y se comprueban ${COPY_MAX} como mucho: añádelos por partes.`);
  /* sin conexión: se copia y se comprueba al volver (decisión 7) */
  if (isOffline())
    return later(items, codes, go, tr('Copiado sin conexión: se comprobará en la Librería cuando vuelva.'));
  toast(tr('Comprobando en la Librería…'));
  let held;
  let found;
  try {
    ({ held, found } = await heldOf(codes));
  }
  catch (e) {
    /* de otra cuenta (se cambió mientras tanto), o la hoja que lo pedía ya está cerrada: nada */
    if (e == 'aborted' || sheet && !isOpen())
      return;
    return later(items, codes, go, e == 'daily' ? tr('Copiado sin comprobar: has llegado al límite de consultas de hoy de la Librería. Se comprobará mañana.')
      : e == 'global' ? tr('Copiado sin comprobar: la Librería ha llegado hoy a su límite de consultas. Se comprobará mañana.')
        : e == 'offline' ? tr('Copiado sin conexión: se comprobará en la Librería cuando vuelva.') : tr('Copiado sin comprobar: la Librería no ha contestado. Se comprobará más tarde.'));
  }
  if (sheet && !isOpen())
    return;
  if (held.size)
    return refuse(say `No se ha copiado nada: ${names(items, held)} ya no se puede anotar desde la Librería (está bloqueado).`);
  const d = dayKey(nutriDate());
  const before = new Set(copyDayItems(d));
  const done = /** @type {any} */ (go());
  if (done && typeof done.then == 'function')
    await done;
  relabel(d, before, labelsOf(found));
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
/* añadir lo buscado en internet en Open Food Facts (el buscador de antes) o un alimento de «Mis alimentos» con su código de barras: si su código
   está en hold en la Librería, no se añade; la acción de siempre no espera, así que devuelve la promesa para quien la espere */
wrap('addFood', orig => async () => {
  const f = addState && addState.pick;
  /* el código tal cual llega (de 1 a 64 cifras): el servidor prueba él y sus variantes. Antes se dejaba pasar sin comprobar uno
     que no fuera de 8, 12, 13 o 14 cifras */
  const ean = f && f.ean ? offCode(f.ean) : '';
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
  /* sin su nombre: el de fuera puede ser justo lo que se retiró de la Librería */
  if (r.status == 'hold')
    return refuse(tr('No se puede añadir: en la Librería este producto está bloqueado (sus datos tienen problemas o no es un alimento).'));
  /* está en la Librería: se anota desde su ficha, con su nombre y su marca depurados, la referencia y su estado de calidad, no con
     lo que trae Open Food Facts o lo guardado de él */
  if (r.food && libHooks.open) {
    toast(tr('Este producto está en la Librería: anótalo desde su ficha.'));
    return libHooks.open(ean, addState.m);
  }
  /* no está: su texto, sin lo que es claramente un dato de contacto o personal; sin un nombre que valga, a mano */
  const t = screenText(f.n, 90).t;
  if (!usableName(t)) {
    refuse(tr('Este producto no tiene un nombre que se pueda usar: créalo a mano en «Nuevo».'));
    if (libHooks.manual)
      libHooks.manual(addState.m);
    return;
  }
  /* una copia: lo elegido de «Mis alimentos» es lo guardado, y eso no se cambia solo */
  if (t != f.n)
    addState.pick = Object.assign({}, f, { n: t });
  return orig();
});
