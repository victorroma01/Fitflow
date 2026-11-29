/* ═══ cloud/firestore ═══
   Firestore por su API REST, con el token de la sesión (las reglas, firestore.rules, deciden qué puede leer y escribir cada
   cuenta). Solo lo que usa la app: leer un documento, leer varios, listar una colección, buscar en una por un campo, escribir
   varios a la vez (commit, todo o nada, con condición de versión) y borrar. Los valores van con su tipo de Firestore (stringValue, integerValue…).
   Define: DB_PATH, docName, fsUrl, encValue, encFields, decValue, decFields, fsDoc, fsCall, getDoc, batchGet, listDocs, queryDocs, commitWrites, deleteDoc, setWrite, delWrite
*/
import { FIREBASE, FIRESTORE_URL } from './config.js';
import { fetchJson, netError } from './net.js';
import { idToken } from './auth.js';
import { appCheckToken } from './appcheck.js';
const DB_PATH = 'projects/' + FIREBASE.projectId + '/databases/(default)/documents';
/** Nombre completo de un documento: docName('users/abc') → 'projects/…/documents/users/abc'. @param {string} path */
const docName = path => DB_PATH + '/' + path;
/** @param {string} p @param {string} [q] */
const fsUrl = (p, q) => FIRESTORE_URL + p + (q ? '?' + q : '');
/** Valor de JS → valor de Firestore (los enteros como integerValue: las reglas los comprueban como int).
    @param {any} v @returns {any} */
const encValue = v => v === null || v === undefined ? { nullValue: null } : typeof v == 'string' ? { stringValue: v } : typeof v == 'boolean' ? { booleanValue: v } : typeof v == 'number' ? Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(encValue) } } : { mapValue: { fields: encFields(v) } };
/** @param {Record<string, any>} o */
const encFields = o => {
  /** @type {Record<string, any>} */
  const f = {};
  for (const k of Object.keys(o))
    if (o[k] !== undefined)
      f[k] = encValue(o[k]);
  return f;
};
/** @param {any} v @returns {any} */
const decValue = v => !v || typeof v != 'object' ? undefined : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? +v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? Date.parse(v.timestampValue) : 'mapValue' in v ? decFields(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(decValue) : undefined;
/** @param {any} f
    @returns {Record<string, any>} */
const decFields = f => {
  /** @type {Record<string, any>} */
  const o = {};
  for (const k of Object.keys(f || {}))
    o[k] = decValue(f[k]);
  return o;
};
/** Documento de la API → { data, ut: updateTime (la versión, para escribir con condición) }.
    @param {any} d
    @returns {RemoteDoc} */
const fsDoc = d => ({ data: decFields(d.fields), ut: d.updateTime });
/** con el token de la sesión (y el de App Check, si está activado); si Firestore lo da por caducado (401), se renueva una vez
    y se repite. @param {string} url @param {import('./net.js').NetOptions} [o] */
const fsCall = async (url, o = {}) => {
  try {
    return await fetchJson(url, { ...o, token: await idToken(), appCheck: await appCheckToken() });
  }
  catch (e) {
    if (e.status != 401)
      throw e;
    return fetchJson(url, { ...o, token: await idToken(true), appCheck: await appCheckToken() });
  }
};
/** Documento `path` o null si no existe.
    @param {string} path
    @returns {Promise<RemoteDoc | null>} */
export const getDoc = async (path) => {
  try {
    return fsDoc(await fsCall(fsUrl(docName(path))));
  }
  catch (e) {
    if (e.code == 'NOT_FOUND')
      return null;
    throw e;
  }
};
/** Varios documentos de una vez: { path: documento o null }.
    @param {string[]} paths */
export const batchGet = async (paths) => {
  /** @type {Record<string, RemoteDoc | null>} */
  const out = {};
  if (!paths.length)
    return out;
  const r = await fsCall(fsUrl(DB_PATH + ':batchGet'), { method: 'POST', body: { documents: paths.map(docName) } });
  for (const x of Array.isArray(r) ? r : []) {
    const name = x.found ? x.found.name : x.missing;
    if (typeof name == 'string' && name.startsWith(DB_PATH + '/'))
      out[name.slice(DB_PATH.length + 1)] = x.found ? fsDoc(x.found) : null;
  }
  return out;
};
/** Documentos de la colección `path` (todas las páginas): [{ id, data, ut }]. @param {string} path */
export const listDocs = async (path) => {
  const out = [];
  let tok = '';
  for (let i = 0; i < 20; i++) {
    const r = await fsCall(fsUrl(docName(path), 'pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : '')));
    for (const d of r.documents || [])
      out.push({ id: d.name.split('/').pop(), ...fsDoc(d) });
    tok = r.nextPageToken;
    if (!tok)
      break;
  }
  return out;
};
/** Documentos de la colección de primer nivel `coll` cuyo campo `field` vale `value` (hasta 500): [{ id, data, ut }]. Las
    reglas solo dejan a cada cuenta pedir así lo suyo (sus avisos: reports, con uid).
    @param {string} coll
    @param {string} field
    @param {any} value */
export const queryDocs = async (coll, field, value) => {
  const r = await fsCall(fsUrl(DB_PATH + ':runQuery'), { method: 'POST', body: { structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: encValue(value) } }, limit: 500 } } });
  const rows = Array.isArray(r) ? r : [];
  /* la respuesta llega por partes, y un fallo puede venir dentro de una de ellas: no es «no hay ninguno» */
  const bad = rows.find(x => x && x.error);
  if (bad)
    throw netError(String(bad.error.status || 'QUERY'), +bad.error.code || 0);
  return rows.filter(x => x && x.document).map(x => ({ id: x.document.name.split('/').pop(), ...fsDoc(x.document) }));
};
/** Escribe varios documentos a la vez: o todos o ninguno. Si una condición no se cumple, lanza un error de cloud/net
  (FAILED_PRECONDITION, ALREADY_EXISTS o NOT_FOUND). Devuelve la versión (updateTime) de cada escritura, en orden.
  @param {any[]} writes
  @returns {Promise<string[]>} */
export const commitWrites = async (writes) => {
  const r = await fsCall(fsUrl(DB_PATH + ':commit'), { method: 'POST', body: { writes } });
  return (r.writeResults || []).map((/** @type {any} */ w) => w.updateTime || '');
};
/** @param {string} path */
export const deleteDoc = path => fsCall(fsUrl(docName(path)), { method: 'DELETE' });
/** Escritura de commitWrites que deja el documento `path` con `data`. `pre`: condición ({ updateTime } o { exists }).
  `fields`: solo esos campos (los demás del documento se conservan).
  @param {string} path
  @param {Record<string, any>} data
  @param {any} [pre]
  @param {string[]} [fields] */
export const setWrite = (path, data, pre, fields) => {
  /** @type {any} */
  const w = { update: { name: docName(path), fields: encFields(data) } };
  if (pre)
    w.currentDocument = pre;
  if (fields)
    w.updateMask = { fieldPaths: fields };
  return w;
};
/** Escritura de commitWrites que borra el documento `path`.
    @param {string} path
    @returns {any} */
export const delWrite = path => ({ delete: docName(path) });
