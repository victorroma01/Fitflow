/* ═══ nutrition/v5/off ═══
   Nutrición V5 (solo en la versión de pruebas). El buscador de Open Food Facts (el de antes, que sigue como respaldo por la
   decisión 8 del 04-12-2026) con lo que pidió el propietario el 06-12-2026, tras la depuración de privacidad de la Librería:
   · Cada resultado guarda su código tal cual llega (el de siempre lo recorta a 14 cifras), y todos se miran en la Librería en una
     sola llamada (lookup_foods_v1: una consulta por cada 10 códigos; lo comprobado se recuerda 10 minutos para enseñarlo):
     - bloqueado (en cualquiera de las variantes de su código): no se enseña, y se dice cuántos;
     - en la Librería: se enseña con su nombre y su marca depurados (sin marca si allí no la tiene: no se toma la de Open Food
       Facts) y, al tocarlo, se abre su ficha de la Librería, con su referencia, su comprobación y su estado de calidad;
     - no está: el texto de Open Food Facts sin lo que es claramente un dato de contacto o personal (catalog.screenText); si no
       queda un nombre que valga, se dice y se ofrece el formulario «Nuevo», vacío.
   · Sin sesión, o con la sesión caducada (api.sessionOk), no se puede comprobar: se enseña el texto limpio, se dice que no se
     ha podido comprobar y se ofrece volver a entrar (desde el 07-12-2026; antes se enseñaba sin decirlo). Si la Librería no
     contesta (sin conexión con ella, el límite de consultas…), también, y se dice que no se ha podido comprobar: al añadirlo,
     reuse.js lo mira otra vez sin caché y, si tampoco puede, no se añade.
   · A Open Food Facts se le pide lo mismo que en el de siempre (extras/foods-online, que se queda igual para la app publicada):
     los dos buscadores por orden, sus esperas y un reintento; lo buscado se recuerda 10 minutos.
   Define: OFF5_FIELDS, OFF5_SIZE, OFF5_KEEP, OFF5_ERRORS, off5Cache, off5Found, off5Query, off5Busy, off5ErrorText, off5Pause, off5Lucene, off5NewUrl, off5OldUrl, off5Fetch, off5Name, off5Item, off5Search, off5Check, off5Label, off5Kcal, off5Note, off5Results, off5Open, off5Take  · acciones/registros: 1
*/
import '../../extras/foods-online.js';
import { A, U } from '../../core/registry.js';
import { addState } from '../../core/state.js';
import { $, LANG } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { sheet } from '../../core/ui.js';
import { html, raw } from '../../core/html.js';
import { isOffline } from '../../core/platform.js';
import { addSheet, nutriScore, nutriScoreBadge } from '../add.js';
import { BATCH_MAX, lookupFoods } from './api.js';
import { sessionOk } from './request.js';
import { foodLabel, offCode, screenText, usableName } from './catalog.js';
import { openLibFood } from './detail.js';
import { libHooks } from './reuse.js';
import { openSheet } from './sheet.js';
import { kcalNow } from './state.js';
/** Lo que se pide de cada producto, cuántos por búsqueda y cuánto se recuerda lo buscado (ms): como en extras/foods-online. */
const OFF5_FIELDS = 'code,product_name,product_name_es' + (LANG == 'en' ? ',product_name_en' : '') + ',brands,nutriments,nutriscore_grade';
const OFF5_SIZE = 24;
const OFF5_KEEP = 6e5;
/** Los fallos de Open Food Facts, con los textos de siempre. */
const OFF5_ERRORS = {
  offline: 'No hay conexión a internet. Los alimentos de la lista y los ya escaneados siguen funcionando.',
  busy: 'Open Food Facts está saturado ahora mismo. Prueba de nuevo en un minuto.',
  slow: 'Open Food Facts tarda demasiado en responder. Prueba de nuevo en un momento.',
  net: 'No se ha podido consultar Open Food Facts. Comprueba la conexión e inténtalo de nuevo.',
};
/** Lo buscado: texto → { t, r }. @type {Map<string, { t: number, r: { list: any[], dropped: number } }>} */
const off5Cache = new Map();
/** Lo que se enseña de la última búsqueda (con lo que es en la Librería). @type {any[]} */
let off5Found = [];
/* el texto de la última búsqueda (solo se pinta su respuesta) y el de la que está en marcha */
let off5Query = '';
let off5Busy = '';
/** @param {any} e */
const off5ErrorText = e => tr(/** @type {any} */ (OFF5_ERRORS)[e] || OFF5_ERRORS.net);
/** @param {number} ms */
const off5Pause = ms => new Promise(ok => setTimeout(ok, ms));
/** El texto sin los signos que en el buscador nuevo son órdenes (Lucene). @param {string} q */
const off5Lucene = q => q.toLowerCase().replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, ' ').replace(/\s+/g, ' ').trim();
/** @param {string} q */
const off5NewUrl = q => 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(off5Lucene(q)) + (LANG == 'en' ? '&langs=en,es' : '&langs=es,en') + '&page_size=' + OFF5_SIZE + '&fields=' + OFF5_FIELDS;
/** @param {string} q */
const off5OldUrl = q => 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=' + OFF5_SIZE + '&sort_by=unique_scans_n&fields=' + OFF5_FIELDS;
/** El JSON de `url` (como el de siempre: { _nf: 1 } si es un 404); si falla, lanza 'offline', 'busy', 'slow' o 'net'.
    @param {string} url @param {number} ms */
const off5Fetch = async (url, ms) => {
  if (isOffline())
    throw 'offline';
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { Accept: 'application/json' } });
    if (r.status == 429 || r.status == 503)
      throw 'busy';
    if (r.status == 404)
      return { _nf: 1 };
    if (!r.ok)
      throw 'net';
    return await r.json();
  }
  catch (e) {
    if (typeof e == 'string')
      throw e;
    throw e && /** @type {any} */ (e).name == 'AbortError' ? 'slow' : isOffline() ? 'offline' : 'net';
  }
  finally {
    clearTimeout(t);
  }
};
/** El nombre de un producto: un texto o, en el buscador nuevo, a veces un objeto por idiomas. @param {any} v */
const off5Name = v => typeof v == 'string' ? v : v && typeof v == 'object' ? String((LANG == 'en' ? v.en || v.main || v.es : v.es || v.main || v.en) || Object.values(v).find(x => typeof x == 'string') || '') : '';
/** Un producto de Open Food Facts con sus valores por 100 g comprobados como en el de siempre, su código tal cual y su nombre y su
    marca limpios: { code, name, brand, b, ns }, o null si no vale (sin nombre, sin calorías o con valores imposibles). `name` queda
    vacío si no tenía más que datos de contacto; la marca, la primera que quede con algo (de las tres primeras). @param {any} p */
const off5Item = p => {
  try {
    if (!p || typeof p != 'object')
      return null;
    const raw0 = (LANG == 'en' ? off5Name(p.product_name_en) || off5Name(p.product_name) || off5Name(p.product_name_es) : off5Name(p.product_name_es) || off5Name(p.product_name)).trim();
    if (!raw0)
      return null;
    const m = p.nutriments && typeof p.nutriments == 'object' ? p.nutriments : {};
    const num = (/** @type {string} */ k) => {
      const v = parseFloat(m[k]);
      return isFinite(v) ? v : null;
    };
    let kc = num('energy-kcal_100g');
    if (kc == null) {
      const kj = num('energy_100g');
      if (kj != null)
        kc = kj / 4.184;
    }
    if (kc == null)
      return null;
    const c = num('carbohydrates_100g') || 0;
    const pr = num('proteins_100g') || 0;
    const f = num('fat_100g') || 0;
    const fi = num('fiber_100g') || 0;
    let sa = num('salt_100g');
    if (sa == null) {
      const so = num('sodium_100g');
      sa = so != null ? so * 2.5 : 0;
    }
    if (kc < 0 || kc > 950 || c < 0 || pr < 0 || f < 0 || c > 100 || pr > 100 || f > 100 || c + pr + f > 105)
      return null;
    const brands = (Array.isArray(p.brands) ? p.brands : String(p.brands || '').split(',')).map(x => String(x || '').trim()).filter(Boolean);
    let brand = '';
    for (const b of brands.slice(0, 3)) {
      brand = screenText(b, 24).t;
      if (brand)
        break;
    }
    const name = screenText(raw0, 60).t;
    const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
    return { code: offCode(p.code || p._id), name: usableName(name) ? name : '', brand, b: [Math.round(kc), r1(c), r1(pr), r1(f), r1(Math.max(0, fi)), Math.round(Math.max(0, sa) * 100) / 100],
      ns: nutriScore(String(p.nutriscore_grade || '').toLowerCase()) };
  }
  catch (e) {
    return null;
  }
};
/** Busca q en Open Food Facts: { list, dropped } (sin repetir el mismo código, o el mismo nombre si no lo tiene), o lanza uno de
    OFF5_ERRORS. onRetry avisa de que va a reintentarlo. @param {string} q @param {() => void} onRetry */
const off5Search = async (q, onRetry) => {
  const key = q.toLowerCase();
  const kept = off5Cache.get(key);
  if (kept && Date.now() - kept.t < OFF5_KEEP)
    return kept.r;
  /** @type {any} */
  let got = null;
  let error = '';
  const tryOne = async (/** @type {string} */ url, /** @type {number} */ ms) => {
    try {
      const j = await off5Fetch(url, ms);
      const arr = j && Array.isArray(j.hits) ? j.hits : j && Array.isArray(j.products) ? j.products : [];
      const items = arr.map(off5Item).filter(Boolean);
      const seen = new Set();
      const list = items.filter((/** @type {any} */ x) => {
        const k = x.code || 'n:' + x.name + '|' + x.brand;
        if (seen.has(k))
          return false;
        seen.add(k);
        return true;
      });
      if (!got || list.length)
        got = { list, dropped: arr.length - items.length };
    }
    catch (e) {
      error = /** @type {any} */ (e);
    }
  };
  await tryOne(off5NewUrl(q), 7000);
  if ((!got || !got.list.length) && error != 'offline')
    await tryOne(off5OldUrl(q), 8000);
  if (!got && error != 'offline') {
    onRetry();
    await off5Pause(1500);
    await tryOne(off5NewUrl(q), 7000);
  }
  if (!got)
    throw error || 'net';
  if (off5Cache.size >= 30)
    off5Cache.delete(/** @type {string} */ (off5Cache.keys().next().value));
  off5Cache.set(key, { t: Date.now(), r: got });
  return got;
};
/** Lo que es en la Librería cada resultado (una sola llamada con todos los códigos): { rows, hidden, unchecked, session }. Los
    bloqueados no van en rows (hidden: cuántos); los que están en la Librería llevan `lib` (su fila: nombre, marca, kcal…), una sola
    vez aunque Open Food Facts traiga dos códigos del mismo producto. Si no se puede mirar, unchecked (y session, si es porque la
    sesión ha caducado). @param {any[]} list */
const off5Check = async (list) => {
  const codes = [...new Set(list.map(x => x.code).filter(Boolean))].slice(0, BATCH_MAX);
  const plain = { rows: list.map(x => ({ ...x, lib: null })), hidden: 0, unchecked: false, session: false };
  if (!codes.length)
    return plain;
  if (!sessionOk())
    return { ...plain, unchecked: true, session: true };
  /** @type {Map<string, any>} */
  let m;
  try {
    m = await lookupFoods(codes);
  }
  catch (e) {
    return { ...plain, unchecked: true, session: e == 'session' };
  }
  const rows = [];
  const libs = new Set();
  let hidden = 0;
  for (const x of list) {
    const v = x.code ? m.get(x.code) : null;
    if (v && v.status == 'hold') {
      hidden++;
      continue;
    }
    const lib = v && (v.status == 'pass' || v.status == 'review') ? v : null;
    if (lib && libs.has(lib.canonical))
      continue;
    if (lib)
      libs.add(lib.canonical);
    rows.push({ ...x, lib });
  }
  return { rows, hidden, unchecked: false, session: false };
};
/** El nombre que se enseña: el de la Librería (con su marca, si la tiene) o el de Open Food Facts limpio. @param {any} x */
const off5Label = x => x.lib ? foodLabel(x.lib, LANG == 'en' ? 'en' : 'es') : x.name ? x.name + (x.brand ? ' (' + x.brand + ')' : '') : tr('Producto sin un nombre que se pueda usar');
/** Sus kcal: si está en la Librería, las que salen allí (./state, kcalNow). @param {any} x */
const off5Kcal = x => {
  const k = x.lib ? kcalNow({ code: x.code, kcal: x.lib.kcal }) : null;
  return k == null ? x.b[0] : Math.round(k);
};
/** @param {string} t */
const off5Note = t => html`<p class="muted m-10-2">${t}</p>`;
/** La lista: cada resultado (los de la Librería, con su etiqueta), cuántos no se enseñan y si no se ha podido comprobar.
    @param {string} q @param {{ list: any[], dropped: number }} r @param {{ rows: any[], hidden: number, unchecked: boolean, session: boolean }} c */
const off5Results = (q, r, c) => html`
  ${c.rows.length ? html`
    <small class="muted d-block m-6-2">Valores por 100 g · datos de Open Food Facts (ODbL)</small>
    ${c.rows.map((x, i) => html`
      <div class="item cols-1fr-auto" data-a="n5OffPick" data-i="${i}" role="button" tabindex="0">
        <span>
          ${off5Label(x)}
          ${x.lib ? html` <i class="n5-tag n5-off-tag">Librería</i>` : ''}
          ${raw(nutriScoreBadge(x.lib ? x.lib.ns : x.ns))}
        </span>
        <small>${raw(String(off5Kcal(x)))} kcal</small>
      </div>`)}
  ` : off5Note(r.dropped ? say `Hay ${r.dropped}${r.dropped == 1 ? ' producto' : ' productos'} para «${q}», pero sin datos nutricionales. Prueba con otra palabra o crea el alimento en «Nuevo».` : say `No hay resultados para «${q}». Prueba con otra palabra o crea el alimento en «Nuevo».`)}
  ${c.hidden ? off5Note(c.hidden == 1 ? tr('Un resultado no se enseña: está bloqueado en la Librería.') : say `${c.hidden} resultados no se enseñan: están bloqueados en la Librería.`) : ''}
  ${c.session ? html`
    ${raw(off5Note(tr('Tu sesión ha caducado: estos productos no se han podido comprobar en la Librería, y sin comprobarlos no se añaden. Vuelve a entrar.')))}
    <button data-a="reloginShow" class="w-full">Volver a entrar</button>
  ` : c.unchecked ? off5Note(tr('No se ha podido comprobar en la Librería: al añadir uno, se comprobará.')) : ''}`;
/** Abre la hoja de V5 en la Librería, con la ficha de ese código (tal cual llegó, por lookup_food_v1, que resuelve sus variantes),
    para la comida `meal`. @param {string} code @param {number} meal */
const off5Open = (code, meal) => {
  openSheet('lib', meal);
  openLibFood(code);
};
libHooks.open = off5Open;
libHooks.manual = meal => openSheet('new', meal);
/* — manejadores (registros A / C / U) — */
/** Pone la acción `name` (la de siempre, del buscador de Open Food Facts, queda sustituida en la versión de pruebas).
    @param {string} name @param {(...a: any[]) => any} f */
const off5Take = (name, f) => {
  A[name] = f;
};
off5Take('searchFoodOnline', async () => {
  const inp = /** @type {HTMLInputElement | null} */ ($('#f2q') || document.querySelector('input[data-u="foodSearch"]'));
  const q = ((inp && inp.value) || '').trim();
  const e = $('#rs');
  if (!e)
    return;
  if (q.length < 2) {
    toast(tr('Escribe al menos 2 letras'));
    return;
  }
  if (off5Busy == q)
    return;
  off5Busy = q;
  off5Query = q;
  e.innerHTML = off5Note(tr('Buscando en Open Food Facts…'));
  const show = (/** @type {string} */ h) => {
    const e2 = $('#rs');
    if (e2 && off5Query == q)
      e2.innerHTML = h;
  };
  try {
    const r = await off5Search(q, () => show(off5Note(tr('Open Food Facts tarda en responder. Probando otra vez…'))));
    const c = await off5Check(r.list);
    if (off5Query != q)
      return;
    off5Found = c.rows;
    show(off5Results(q, r, c));
  }
  catch (x) {
    show(html`${raw(off5Note(off5ErrorText(x)))}<button data-a="searchFoodOnline" class="w-full">Reintentar</button>`);
  }
  finally {
    if (off5Busy == q)
      off5Busy = '';
  }
});
A.n5OffPick = i => {
  const x = off5Found[+i];
  if (!x || !addState)
    return;
  const meal = addState.m;
  if (x.lib)
    return off5Open(x.code, meal);
  if (!x.name) {
    toast(tr('Este producto no tiene un nombre que se pueda usar: créalo a mano en «Nuevo».'));
    return openSheet('new', meal);
  }
  /* off: viene de Open Food Facts; al añadirlo pasa a «Mis alimentos» (nutrition/add) después de mirarlo otra vez (reuse.js) */
  addState.pick = { n: off5Label(x), b: x.b.slice(), ns: x.ns, ean: x.code, off: 1 };
  sheet(addSheet());
  U.foodGrams(100);
};
