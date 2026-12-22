/* ═══ nutrition/v5/cache ═══
   Nutrición V5 (solo en la versión de pruebas). Lo que la Librería recuerda mientras la página está abierta, para no pedírselo
   otra vez a Supabase, y la versión del catálogo con la que llegó. Solo en memoria: nada en el móvil ni en el service worker, que
   no toca otros orígenes. No llama a nadie: lo usan request.js (la versión y vaciarla al cambiar de cuenta) y api.js (lo demás).
   · Tres cajas: las listas (LISTS: búsquedas y páginas de una categoría, 30 minutos), las fichas (RECORDS: 24 horas, solo para
     consultar: antes de anotar se vuelve a pedir, detail.js) y lo comprobado por lotes (checkGet y checkPut: 10 minutos). Con un
     tope de cosas en cada una, fuera las menos usadas primero, y otro de ~5 MB para las listas y las fichas juntas.
   · La versión del catálogo (catalog_rev, desde el 07-12-2026): nunca baja en la página. Cada cosa guardada lleva la versión con
     la que llegó y no se usa si ya se ha visto una más nueva; al llegar una más nueva, lo guardado se olvida.
   Define: CACHE_CHARS, newBox, LISTS, RECORDS, CHECK_TTL, CHECK_KEEP, checks, chars, catalogSeen, catalogListeners, catalogVersion, clearCaches, noteCatalog, dropOldest, dropExpired, cacheGet, cachePut, checkGet, checkPut
*/
import { catalogRev } from './catalog.js';
/** El tope de las listas y las fichas juntas, en caracteres de su JSON (~5 MB). */
const CACHE_CHARS = 25e5;
/** Una caja: cuánto vale lo que guarda (ttl, ms), cuántas cosas como mucho (max) y lo guardado, por su clave: lo que se dio (v),
    cuándo (t), su tamaño (sz) y la versión del catálogo con la que llegó (r: 0 si aún no se conocía ninguna).
    @typedef {{ ttl: number, max: number, map: Map<string, { v: any, t: number, sz: number, r: number }> }} CacheBox */
/** @param {number} ttl @param {number} max @returns {CacheBox} */
const newBox = (ttl, max) => ({ ttl, max, map: new Map() });
/** Las listas: búsquedas y páginas de una categoría. */
export const LISTS = newBox(18e5, 150);
/** Las fichas. */
export const RECORDS = newBox(864e5, 300);
/** Lo comprobado por lotes para enseñarlo (lookupFoods, el buscador de Open Food Facts), por código. Antes de anotar se comprueba
    otra vez, sin caché. */
const CHECK_TTL = 6e5;
const CHECK_KEEP = 500;
/** @type {Map<string, { v: any, t: number, r: number }>} */
const checks = new Map();
/* lo que ocupan las listas y las fichas (caracteres de su JSON) */
let chars = 0;
/** La versión del catálogo que han traído las respuestas de esta página (catalog_rev; 0 si aún ninguna). */
let catalogSeen = 0;
/** A quién se avisa cuando llega una versión del catálogo (recent.js: los elegidos hace poco), con ella y la de antes.
    @type {((rev: number, before: number) => void)[]} */
export const catalogListeners = [];
/** La versión del catálogo que han traído las respuestas de esta página (0 si aún ninguna). */
export const catalogVersion = () => catalogSeen;
/** Olvida todo lo guardado (al cambiar de cuenta o de versión del catálogo; la versión, no). */
export const clearCaches = () => {
  LISTS.map.clear();
  RECORDS.map.clear();
  checks.clear();
  chars = 0;
};
/** Apunta la versión del catálogo que trae una respuesta. Una más vieja que la ya vista no cambia nada (request.js no deja pasar
    esa respuesta). Si sube, las listas, las fichas y lo comprobado de antes pueden tener nombres, marcas o estados viejos, y se
    olvidan; con la primera de la página, lo guardado hasta entonces se apunta con ella (se acaba de pedir). Se avisa cada vez que
    sube (catalogListeners), para que lo guardado en la cuenta se ponga al día una vez por versión. @param {any} j */
export const noteCatalog = j => {
  const rev = catalogRev(j);
  if (!rev || rev <= catalogSeen)
    return;
  const before = catalogSeen;
  catalogSeen = rev;
  if (before)
    clearCaches();
  else
    for (const map of /** @type {Map<string, { r: number }>[]} */ ([LISTS.map, RECORDS.map, checks]))
      for (const e of map.values())
        if (!e.r)
          e.r = rev;
  for (const f of catalogListeners)
    try {
      f(rev, before);
    }
    catch (e) {
      /* quien escucha se ocupa de sus fallos: uno no puede dejar a los demás sin avisar ni parar la respuesta que llega */
    }
};
/** Fuera lo menos usado de una caja. @param {CacheBox} box */
const dropOldest = box => {
  const k = box.map.keys().next().value;
  if (k === undefined)
    return;
  chars -= /** @type {any} */ (box.map.get(k)).sz;
  box.map.delete(k);
};
/* fuera lo caducado de las dos cajas */
const dropExpired = () => {
  const now = Date.now();
  for (const box of [LISTS, RECORDS])
    for (const [k, e] of [...box.map])
      if (now - e.t > box.ttl) {
        chars -= e.sz;
        box.map.delete(k);
      }
};
/** Lo guardado en `box` con esa clave, si no ha caducado (o aunque lo haya, con `stale`) y es de la última versión del catálogo que
    se ha visto (nunca algo de una anterior); pasa a ser lo último usado. null si no hay nada que valga.
    @param {CacheBox} box @param {string} key @param {boolean} [stale] */
export const cacheGet = (box, key, stale) => {
  const e = box.map.get(key);
  if (!e || e.r < catalogSeen || !stale && Date.now() - e.t > box.ttl)
    return null;
  box.map.delete(key);
  box.map.set(key, e);
  return e;
};
/** Guarda en `box` lo que llegó con la versión `r` del catálogo; si ya se ha visto una más nueva, no (es de antes).
    @param {CacheBox} box @param {string} key @param {any} v @param {number} r */
export const cachePut = (box, key, v, r) => {
  if (r < catalogSeen)
    return;
  const sz = JSON.stringify(v).length;
  const old = box.map.get(key);
  if (old) {
    chars -= old.sz;
    box.map.delete(key);
  }
  box.map.set(key, { v, t: Date.now(), sz, r });
  chars += sz;
  dropExpired();
  while (box.map.size > box.max)
    dropOldest(box);
  while (chars > CACHE_CHARS && LISTS.map.size + RECORDS.map.size > 1)
    dropOldest(LISTS.map.size >= RECORDS.map.size ? LISTS : RECORDS);
};
/** Lo comprobado de ese código hace menos de CHECK_TTL y con la última versión del catálogo, o null. @param {string} code */
export const checkGet = code => {
  const e = checks.get(code);
  return e && Date.now() - e.t < CHECK_TTL && e.r >= catalogSeen ? e.v : null;
};
/** Guarda lo comprobado de un código, que llegó con la versión `r` del catálogo (si ya se ha visto una más nueva, solo olvida lo de
    antes). @param {string} code @param {any} v @param {number} r */
export const checkPut = (code, v, r) => {
  checks.delete(code);
  if (r >= catalogSeen)
    checks.set(code, { v, t: Date.now(), r });
  while (checks.size > CHECK_KEEP)
    checks.delete(/** @type {string} */ (checks.keys().next().value));
};
